import * as crypto from 'node:crypto';
import * as fs from 'node:fs';
import * as https from 'node:https';
import * as path from 'node:path';
import { MsEdgeTTS, OUTPUT_FORMAT } from 'msedge-tts';

export const KAFKA_FISH_REFERENCE_ID = '4c0be7e14fa24928b4f2541ca49b57d0';
export const DEFAULT_EDGE_VOICE = 'zh-CN-XiaoxiaoNeural';

export type DesktopTtsProvider = 'edge-neural' | 'fish-audio';
export type FishAudioModel = 's3-pro-free' | 's3-pro';

export interface DesktopTtsRequest {
  text: string;
  provider?: DesktopTtsProvider;
  edgeVoice?: string;
  rate?: number;
  fishApiKey?: string;
  fishReferenceId?: string;
  fishModel?: FishAudioModel;
}

export interface DesktopTtsResponse {
  dataUrl: string;
  providerUsed: DesktopTtsProvider;
  voiceUsed: string;
  cached: boolean;
  fallbackNotice?: string;
}

const MAX_CACHE_FILES = 200;

function ensureCacheDir(cacheDir: string): void {
  if (!fs.existsSync(cacheDir)) {
    fs.mkdirSync(cacheDir, { recursive: true });
  }
}

function pruneCacheIfNeeded(cacheDir: string): void {
  try {
    const entries = fs
      .readdirSync(cacheDir)
      .filter((name) => name.endsWith('.mp3'))
      .map((name) => {
        const full = path.join(cacheDir, name);
        const stat = fs.statSync(full);
        return { full, mtimeMs: stat.mtimeMs };
      });
    if (entries.length <= MAX_CACHE_FILES) return;
    entries.sort((a, b) => a.mtimeMs - b.mtimeMs);
    const toDelete = entries.slice(0, entries.length - MAX_CACHE_FILES);
    for (const item of toDelete) {
      fs.unlinkSync(item.full);
    }
  } catch {
    // Best-effort cache pruning
  }
}

function makeCacheKey(parts: string[]): string {
  return crypto.createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 32);
}

function readCachedMp3(cacheDir: string, key: string): Buffer | null {
  try {
    const filePath = path.join(cacheDir, `${key}.mp3`);
    if (fs.existsSync(filePath)) {
      const buf = fs.readFileSync(filePath);
      if (buf.length > 256) {
        return buf;
      }
    }
  } catch {
    // Ignore cache read error
  }
  return null;
}

function writeCachedMp3(cacheDir: string, key: string, buf: Buffer): void {
  try {
    ensureCacheDir(cacheDir);
    const filePath = path.join(cacheDir, `${key}.mp3`);
    fs.writeFileSync(filePath, buf);
    pruneCacheIfNeeded(cacheDir);
  } catch {
    // Ignore cache write error
  }
}

function escapeXml(raw: string): string {
  return raw
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export async function synthesizeEdgeNeural(
  text: string,
  voiceName = DEFAULT_EDGE_VOICE,
  rate = 1.0
): Promise<Buffer> {
  const cleanVoice = voiceName.trim() || DEFAULT_EDGE_VOICE;
  const clampedRate = Math.max(0.5, Math.min(1.5, Number.isFinite(rate) ? rate : 1.0));
  const ratePct = Math.round((clampedRate - 1.0) * 100);
  const rateStr = `${ratePct >= 0 ? '+' : ''}${ratePct}%`;

  const tts = new MsEdgeTTS();
  try {
    await tts.setMetadata(cleanVoice, OUTPUT_FORMAT.AUDIO_24KHZ_48KBITRATE_MONO_MP3);
    const { audioStream } = tts.toStream(escapeXml(text), { rate: rateStr });
    const buffer = await new Promise<Buffer>((resolve, reject) => {
      const chunks: Buffer[] = [];
      const timer = setTimeout(() => reject(new Error('Microsoft Edge Neural TTS quá thời gian chờ.')), 15_000);
      audioStream.on('data', (chunk: Buffer) => {
        chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
      });
      audioStream.on('end', () => {
        clearTimeout(timer);
        resolve(Buffer.concat(chunks));
      });
      audioStream.on('error', (err: Error) => {
        clearTimeout(timer);
        reject(err);
      });
    });

    if (buffer.length < 256) {
      throw new Error('Edge Neural TTS trả về dữ liệu âm thanh trống.');
    }
    return buffer;
  } finally {
    try {
      tts.close();
    } catch {
      // Ignore close errors
    }
  }
}

export function synthesizeFishAudio(
  text: string,
  apiKey: string,
  referenceId = KAFKA_FISH_REFERENCE_ID,
  model: FishAudioModel = 's3-pro-free'
): Promise<Buffer> {
  const cleanKey = apiKey.trim();
  if (!cleanKey) {
    return Promise.reject(new Error('Chưa nhập Fish Audio API Key.'));
  }

  const cleanRef = referenceId.trim() || KAFKA_FISH_REFERENCE_ID;
  const payload = JSON.stringify({
    text,
    reference_id: cleanRef,
    format: 'mp3',
  });

  return new Promise<Buffer>((resolve, reject) => {
    const req = https.request(
      'https://api.fish.audio/v1/tts',
      {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${cleanKey}`,
          'Content-Type': 'application/json',
          'Content-Length': Buffer.byteLength(payload),
          model,
        },
        timeout: 20_000,
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on('data', (chunk: Buffer) => {
          chunks.push(Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk));
        });
        res.on('end', () => {
          const buf = Buffer.concat(chunks);
          const status = res.statusCode ?? 0;
          if (status >= 400) {
            const detail = buf.toString('utf8').slice(0, 160);
            if (status === 401 || status === 403) {
              reject(new Error('Fish Audio API Key không hợp lệ hoặc bị từ chối (HTTP 401/403).'));
              return;
            }
            if (status === 402 || status === 429) {
              reject(new Error('Fish Audio đang chạm hạn mức miễn phí hoặc hết số dư (HTTP 402/429).'));
              return;
            }
            reject(new Error(`Fish Audio lỗi HTTP ${status}${detail ? `: ${detail}` : ''}`));
            return;
          }
          if (buf.length < 256) {
            reject(new Error('Fish Audio trả về dữ liệu âm thanh trống.'));
            return;
          }
          resolve(buf);
        });
      }
    );

    req.on('error', (err) => reject(err));
    req.on('timeout', () => req.destroy(new Error('Fish Audio quá thời gian chờ.')));
    req.write(payload);
    req.end();
  });
}

export async function synthesizeDesktopTts(
  request: DesktopTtsRequest,
  cacheDir: string
): Promise<DesktopTtsResponse> {
  const cleanText = request.text.trim();
  if (!cleanText) {
    throw new Error('Nội dung đọc TTS đang trống.');
  }

  const requestedProvider: DesktopTtsProvider = request.provider ?? 'edge-neural';
  const edgeVoice = request.edgeVoice?.trim() || DEFAULT_EDGE_VOICE;
  const rate = typeof request.rate === 'number' && Number.isFinite(request.rate) ? request.rate : 1.0;

  // 1. Thử Fish Audio trước nếu người dùng chọn Fish Audio và đã nhập Fish API Key
  let fallbackNotice: string | undefined;
  if (requestedProvider === 'fish-audio') {
    const fishKey = request.fishApiKey?.trim() || '';
    const fishRef = request.fishReferenceId?.trim() || KAFKA_FISH_REFERENCE_ID;
    const fishModel: FishAudioModel = request.fishModel === 's3-pro' ? 's3-pro' : 's3-pro-free';

    if (fishKey) {
      const fishCacheKey = makeCacheKey(['fish', fishModel, fishRef, cleanText]);
      const cachedFish = readCachedMp3(cacheDir, fishCacheKey);
      if (cachedFish) {
        return {
          dataUrl: `data:audio/mpeg;base64,${cachedFish.toString('base64')}`,
          providerUsed: 'fish-audio',
          voiceUsed: fishRef === KAFKA_FISH_REFERENCE_ID ? 'Kafka (Fish Audio)' : `Fish Audio (${fishRef.slice(0, 8)}…)`,
          cached: true,
        };
      }

      try {
        const fishBuf = await synthesizeFishAudio(cleanText, fishKey, fishRef, fishModel);
        writeCachedMp3(cacheDir, fishCacheKey, fishBuf);
        return {
          dataUrl: `data:audio/mpeg;base64,${fishBuf.toString('base64')}`,
          providerUsed: 'fish-audio',
          voiceUsed: fishRef === KAFKA_FISH_REFERENCE_ID ? 'Kafka (Fish Audio)' : `Fish Audio (${fishRef.slice(0, 8)}…)`,
          cached: false,
        };
      } catch (err) {
        const reason = err instanceof Error ? err.message : 'Lỗi kết nối Fish Audio';
        fallbackNotice = `${reason} Đã tự động chuyển sang giọng Microsoft Edge Neural tiếng Trung.`;
      }
    } else {
      fallbackNotice =
        'Chưa nhập Fish Audio API Key trong Cài đặt nên đang tạm phát bằng giọng Microsoft Edge Neural tiếng Trung.';
    }
  }

  // 2. Microsoft Edge Neural TTS (Miễn phí, không cần API Key, hỗ trợ tốc độ trực tiếp)
  const edgeCacheKey = makeCacheKey(['edge', edgeVoice, rate.toFixed(2), cleanText]);
  const cachedEdge = readCachedMp3(cacheDir, edgeCacheKey);
  if (cachedEdge) {
    return {
      dataUrl: `data:audio/mpeg;base64,${cachedEdge.toString('base64')}`,
      providerUsed: 'edge-neural',
      voiceUsed: edgeVoice,
      cached: true,
      fallbackNotice,
    };
  }

  const edgeBuf = await synthesizeEdgeNeural(cleanText, edgeVoice, rate);
  writeCachedMp3(cacheDir, edgeCacheKey, edgeBuf);

  return {
    dataUrl: `data:audio/mpeg;base64,${edgeBuf.toString('base64')}`,
    providerUsed: 'edge-neural',
    voiceUsed: edgeVoice,
    cached: false,
    fallbackNotice,
  };
}

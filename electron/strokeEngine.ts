import * as fs from 'node:fs';
import * as path from 'node:path';
import * as zlib from 'node:zlib';

export interface HanziStrokeData {
  strokes: string[];
  medians: number[][][];
  radStrokes?: number[];
}

export class HanziStrokeEngine {
  private map = new Map<string, HanziStrokeData>();
  private loaded = false;

  loadFromGzipFile(gzipPath: string): number {
    if (!fs.existsSync(gzipPath)) {
      return 0;
    }
    const compressed = fs.readFileSync(gzipPath);
    const raw = zlib.gunzipSync(compressed).toString('utf8');
    const parsed = JSON.parse(raw) as Record<string, HanziStrokeData>;

    this.map.clear();
    for (const [char, data] of Object.entries(parsed)) {
      if (data && Array.isArray(data.strokes) && Array.isArray(data.medians)) {
        this.map.set(char, data);
      }
    }
    this.loaded = this.map.size > 0;
    return this.map.size;
  }

  isLoaded(): boolean {
    return this.loaded;
  }

  getCharacterCount(): number {
    return this.map.size;
  }

  getStrokeData(char: string): HanziStrokeData | null {
    const clean = Array.from(char.trim())[0];
    if (!clean) return null;
    return this.map.get(clean) ?? null;
  }
}

let sharedStrokeEngine: HanziStrokeEngine | null = null;

export function resolveStrokeBundlePath(extraPaths: string[] = []): string | null {
  const candidates = [
    ...extraPaths,
    path.resolve(__dirname, '../resources/dictionaries/hanzi-strokes.json.gz'),
    path.resolve(process.cwd(), 'resources/dictionaries/hanzi-strokes.json.gz'),
  ];
  return candidates.find((p) => fs.existsSync(p)) ?? null;
}

export function getSharedStrokeEngine(extraPaths: string[] = []): HanziStrokeEngine {
  if (!sharedStrokeEngine) {
    sharedStrokeEngine = new HanziStrokeEngine();
  }
  if (!sharedStrokeEngine.isLoaded()) {
    const gzPath = resolveStrokeBundlePath(extraPaths);
    if (gzPath) {
      sharedStrokeEngine.loadFromGzipFile(gzPath);
    }
  }
  return sharedStrokeEngine;
}

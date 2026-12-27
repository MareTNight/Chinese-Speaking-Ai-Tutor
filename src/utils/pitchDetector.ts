export const MIN_SPEECH_RMS = 0.012;
export const MIN_PITCH_HZ = 75;
export const MAX_PITCH_HZ = 500;

/**
 * Tính biên độ hiệu dụng (Root Mean Square) của khung tín hiệu âm thanh [-1, 1].
 */
export function computeRms(buffer: Float32Array): number {
  if (buffer.length === 0) return 0;
  let sumSq = 0;
  for (let i = 0; i < buffer.length; i++) {
    const v = buffer[i];
    sumSq += v * v;
  }
  return Math.sqrt(sumSq / buffer.length);
}

/**
 * Tách tần số cơ bản F0 (Hz) bằng thuật toán Autocorrelation chuẩn hóa (DSP thuần TypeScript).
 * Trả về null nếu khung tín hiệu là im lặng hoặc âm vô thanh/nhiễu.
 */
export function detectPitchHz(buffer: Float32Array, sampleRate: number): number | null {
  const rms = computeRms(buffer);
  if (rms < MIN_SPEECH_RMS || sampleRate <= 0) {
    return null;
  }

  const size = buffer.length;
  const minLag = Math.max(1, Math.floor(sampleRate / MAX_PITCH_HZ));
  const maxLag = Math.min(Math.floor(size / 2), Math.floor(sampleRate / MIN_PITCH_HZ));
  if (maxLag <= minLag) {
    return null;
  }

  const correlations = new Float32Array(maxLag + 1);
  let globalMax = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    let cross = 0;
    let energyA = 0;
    let energyB = 0;
    const limit = size - lag;
    for (let i = 0; i < limit; i++) {
      const a = buffer[i];
      const b = buffer[i + lag];
      cross += a * b;
      energyA += a * a;
      energyB += b * b;
    }
    const denom = Math.sqrt(energyA * energyB);
    const correlation = denom > 1e-8 ? cross / denom : 0;
    correlations[lag] = correlation;
    if (correlation > globalMax) {
      globalMax = correlation;
    }
  }

  // Yêu cầu độ tương quan chu kỳ đủ cao để lọc bỏ nhiễu gió/phụ âm vô thanh
  if (globalMax < 0.55) {
    return null;
  }

  // Chọn đỉnh cục bộ ĐẦU TIÊN đạt >= 90% đỉnh toàn cục để tránh lỗi chia đôi quãng tám (octave error)
  const peakThreshold = Math.max(0.55, globalMax * 0.9);
  let bestLag = -1;
  let inPeak = false;
  let peakVal = 0;

  for (let lag = minLag; lag <= maxLag; lag++) {
    const val = correlations[lag];
    if (val >= peakThreshold) {
      if (!inPeak || val > peakVal) {
        inPeak = true;
        peakVal = val;
        bestLag = lag;
      }
    } else if (inPeak) {
      break;
    }
  }

  if (bestLag === -1) {
    return null;
  }

  const freq = sampleRate / bestLag;
  if (freq < MIN_PITCH_HZ || freq > MAX_PITCH_HZ) {
    return null;
  }
  return freq;
}

/**
 * Quy đổi tần số Hz sang thang chuẩn hóa [0, 1] theo bán âm (log2)
 * trong dải giọng nói phổ thông (85Hz - 380Hz) để vẽ đường cong thanh điệu trực quan.
 */
export function normalizePitchToUnit(freqHz: number | null): number | null {
  if (freqHz === null || !Number.isFinite(freqHz) || freqHz <= 0) {
    return null;
  }
  const minLog = Math.log2(85);
  const maxLog = Math.log2(380);
  const normalized = (Math.log2(freqHz) - minLog) / (maxLog - minLog);
  return Math.max(0.05, Math.min(0.98, normalized));
}

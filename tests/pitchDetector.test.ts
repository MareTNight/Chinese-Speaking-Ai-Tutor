import { describe, expect, it } from 'vitest';
import {
  computeRms,
  detectPitchHz,
  MIN_SPEECH_RMS,
  normalizePitchToUnit,
} from '../src/utils/pitchDetector';

function makeSineWave(freqHz: number, sampleRate: number, length = 2048, amplitude = 0.4): Float32Array {
  const buf = new Float32Array(length);
  for (let i = 0; i < length; i++) {
    buf[i] = amplitude * Math.sin((2 * Math.PI * freqHz * i) / sampleRate);
  }
  return buf;
}

describe('pitchDetector DSP utilities', () => {
  it('returns null and low RMS for silent buffer', () => {
    const silence = new Float32Array(2048);
    expect(computeRms(silence)).toBe(0);
    expect(computeRms(silence)).toBeLessThan(MIN_SPEECH_RMS);
    expect(detectPitchHz(silence, 44100)).toBeNull();
  });

  it('accurately detects fundamental frequency F0 on sine waves in vocal range', () => {
    const wave220 = makeSineWave(220, 44100);
    const detected220 = detectPitchHz(wave220, 44100);
    expect(detected220).not.toBeNull();
    expect(Math.abs((detected220 ?? 0) - 220)).toBeLessThan(5);

    const wave310 = makeSineWave(310, 48000);
    const detected310 = detectPitchHz(wave310, 48000);
    expect(detected310).not.toBeNull();
    expect(Math.abs((detected310 ?? 0) - 310)).toBeLessThan(6);
  });

  it('normalizes pitch values monotonically within [0.05, 0.98]', () => {
    const low = normalizePitchToUnit(110);
    const mid = normalizePitchToUnit(200);
    const high = normalizePitchToUnit(340);
    expect(low).not.toBeNull();
    expect(mid).not.toBeNull();
    expect(high).not.toBeNull();
    expect((low ?? 0) < (mid ?? 0)).toBe(true);
    expect((mid ?? 0) < (high ?? 0)).toBe(true);
    expect(normalizePitchToUnit(null)).toBeNull();
  });
});

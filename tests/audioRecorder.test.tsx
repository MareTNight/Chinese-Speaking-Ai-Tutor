import { act, cleanup, fireEvent, render, renderHook, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { AudioRecorderPanel } from '../src/components/AudioRecorderPanel';
import {
  AUDIO_MIME_CANDIDATES,
  detectSupportedAudioMimeType,
  MAX_RECORDING_SECONDS,
  MIN_RECORDING_RMS,
  MIN_RUNNING_ANALYSER_FRAMES,
  useAudioRecorder,
  type RecordingResult,
} from '../src/hooks/useAudioRecorder';
import { normalizeGeminiAudioMimeType } from '../src/services/geminiAudio';
import * as platformRuntime from '../src/services/platformRuntime';

interface MockTrack {
  stop: ReturnType<typeof vi.fn>;
  onended: (() => void) | null;
}

function createMockStream(): { stream: MediaStream; track: MockTrack } {
  const track: MockTrack = {
    stop: vi.fn(),
    onended: null,
  };
  const stream = {
    getTracks: () => [track],
    getAudioTracks: () => [track],
  } as unknown as MediaStream;
  return { stream, track };
}

class MockMediaRecorder {
  static supportedMimes = new Set<string>(['audio/webm;codecs=opus', 'audio/webm']);
  static throwOnBitrate = false;
  static instances: MockMediaRecorder[] = [];

  static isTypeSupported(type: string): boolean {
    return MockMediaRecorder.supportedMimes.has(type);
  }

  state: 'inactive' | 'recording' | 'paused' = 'inactive';
  mimeType: string;
  ondataavailable: ((ev: { data: Blob }) => void) | null = null;
  onstop: (() => void) | null = null;
  onerror: ((ev: Event) => void) | null = null;
  emitChunkOnStop = true;
  chunkBytes = new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]);

  constructor(_stream: MediaStream, options?: MediaRecorderOptions) {
    if (MockMediaRecorder.throwOnBitrate && options?.audioBitsPerSecond) {
      throw new DOMException('Unsupported bitrate', 'NotSupportedError');
    }
    this.mimeType = options?.mimeType || 'audio/webm';
    MockMediaRecorder.instances.push(this);
  }

  start(_timeslice?: number) {
    this.state = 'recording';
  }

  stop() {
    if (this.state === 'inactive') return;
    this.state = 'inactive';
    if (this.emitChunkOnStop) {
      this.ondataavailable?.({ data: new Blob([this.chunkBytes], { type: this.mimeType }) });
    }
    this.onstop?.();
  }

  triggerError() {
    this.state = 'inactive';
    this.onerror?.(new Event('error'));
  }
}

interface MockAudioContextConfig {
  state: AudioContextState;
  amplitude: number;
  resumeTransitionsToRunning: boolean;
}

describe('useAudioRecorder comprehensive audio & edge-case suite', () => {
  let audioConfig: MockAudioContextConfig;
  let rafQueue: FrameRequestCallback[];
  let nowMs: number;
  let nextBlobUrlId: number;
  let createObjectURLSpy: ReturnType<typeof vi.fn>;
  let revokeObjectURLSpy: ReturnType<typeof vi.fn>;
  let getUserMediaMock: ReturnType<typeof vi.fn>;
  let ensureMicSpy: ReturnType<typeof vi.spyOn>;
  let closeAudioContextSpies: ReturnType<typeof vi.fn>[];
  let resumeAudioContextSpies: ReturnType<typeof vi.fn>[];

  const pumpAnalyserFrames = (count: number) => {
    for (let i = 0; i < count; i++) {
      const cb = rafQueue.shift();
      if (cb) {
        cb(nowMs);
      }
    }
  };

  beforeEach(() => {
    MockMediaRecorder.supportedMimes = new Set(['audio/webm;codecs=opus', 'audio/webm']);
    MockMediaRecorder.throwOnBitrate = false;
    MockMediaRecorder.instances = [];

    audioConfig = {
      state: 'running',
      amplitude: 0.08,
      resumeTransitionsToRunning: true,
    };
    rafQueue = [];
    nowMs = 1000;
    nextBlobUrlId = 1;
    closeAudioContextSpies = [];
    resumeAudioContextSpies = [];

    vi.spyOn(performance, 'now').mockImplementation(() => nowMs);

    vi.stubGlobal('MediaRecorder', MockMediaRecorder);
    vi.stubGlobal(
      'requestAnimationFrame',
      vi.fn((cb: FrameRequestCallback) => {
        rafQueue.push(cb);
        return rafQueue.length;
      })
    );
    vi.stubGlobal('cancelAnimationFrame', vi.fn());

    class MockAudioContext {
      state: AudioContextState = audioConfig.state;
      sampleRate = 48000;
      resume = vi.fn(async () => {
        if (audioConfig.resumeTransitionsToRunning) {
          this.state = 'running';
        }
      });
      close = vi.fn(async () => {
        this.state = 'closed';
      });
      createMediaStreamSource = vi.fn(() => ({ connect: vi.fn() }));
      createAnalyser = vi.fn(() => ({
        fftSize: 2048,
        smoothingTimeConstant: 0.72,
        frequencyBinCount: 1024,
        getByteFrequencyData: (arr: Uint8Array) => {
          arr.fill(audioConfig.amplitude > 0 ? 120 : 0);
        },
        getFloatTimeDomainData: (arr: Float32Array) => {
          const amp = this.state === 'running' ? audioConfig.amplitude : 0;
          for (let i = 0; i < arr.length; i++) {
            arr[i] = amp * Math.sin((2 * Math.PI * 220 * i) / 48000);
          }
        },
      }));

      constructor() {
        closeAudioContextSpies.push(this.close);
        resumeAudioContextSpies.push(this.resume);
      }
    }

    vi.stubGlobal('AudioContext', MockAudioContext);

    createObjectURLSpy = vi.fn(() => `blob:mock-audio-${nextBlobUrlId++}`);
    revokeObjectURLSpy = vi.fn();
    URL.createObjectURL = createObjectURLSpy as unknown as typeof URL.createObjectURL;
    URL.revokeObjectURL = revokeObjectURLSpy as unknown as typeof URL.revokeObjectURL;

    getUserMediaMock = vi.fn(async () => createMockStream().stream);
    Object.defineProperty(navigator, 'mediaDevices', {
      configurable: true,
      value: { getUserMedia: getUserMediaMock },
    });

    ensureMicSpy = vi
      .spyOn(platformRuntime, 'ensureMicrophonePermission')
      .mockResolvedValue(true);
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
    vi.useRealTimers();
  });

  it('detects audio MIME types in priority order and normalizes cleanly for Gemini API', () => {
    expect(AUDIO_MIME_CANDIDATES).toContain('audio/ogg;codecs=opus');

    const safariCtor = {
      isTypeSupported: (mime: string) => mime === 'audio/mp4',
    } as unknown as typeof MediaRecorder;
    expect(detectSupportedAudioMimeType(safariCtor)).toBe('audio/mp4');

    const firefoxCtor = {
      isTypeSupported: (mime: string) => mime === 'audio/ogg;codecs=opus',
    } as unknown as typeof MediaRecorder;
    expect(detectSupportedAudioMimeType(firefoxCtor)).toBe('audio/ogg;codecs=opus');

    expect(normalizeGeminiAudioMimeType('audio/webm;codecs=opus')).toBe('audio/webm');
    expect(normalizeGeminiAudioMimeType('audio/mp4')).toBe('audio/m4a');
    expect(normalizeGeminiAudioMimeType('audio/ogg;codecs=opus')).toBe('audio/ogg');
  });

  it('records valid speech >= 0.8s, emits blob & audioUrl, and releases mic + AudioContext', async () => {
    const mockStreamObj = createMockStream();
    getUserMediaMock.mockResolvedValueOnce(mockStreamObj.stream);
    const onComplete = vi.fn();
    const onBeforeStart = vi.fn();

    const { result } = renderHook(() =>
      useAudioRecorder({ onBeforeStart, onRecordingComplete: onComplete })
    );

    await act(async () => {
      await result.current.startRecording();
    });

    expect(onBeforeStart).toHaveBeenCalledTimes(1);
    expect(result.current.isRecording).toBe(true);

    act(() => {
      pumpAnalyserFrames(MIN_RUNNING_ANALYSER_FRAMES + 2);
      nowMs += 1500;
      result.current.stopRecording();
    });

    expect(result.current.isRecording).toBe(false);
    expect(result.current.error).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
    const payload = onComplete.mock.calls[0][0] as RecordingResult;
    expect(payload.durationSec).toBe(1.5);
    expect(payload.mimeType).toBe('audio/webm;codecs=opus');
    expect(payload.blob.size).toBeGreaterThan(0);
    expect(payload.audioUrl).toBe('blob:mock-audio-1');
    expect(mockStreamObj.track.stop).toHaveBeenCalledTimes(1);
    expect(closeAudioContextSpies[0]).toHaveBeenCalledTimes(1);
  });

  it('does NOT falsely reject speech as silence when Android/Safari AudioContext stays suspended', async () => {
    audioConfig = {
      state: 'suspended',
      amplitude: 0,
      resumeTransitionsToRunning: false,
    };
    const onComplete = vi.fn();

    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    // AudioContext.resume() was attempted synchronously
    expect(resumeAudioContextSpies[0]).toHaveBeenCalled();

    act(() => {
      pumpAnalyserFrames(10);
      nowMs += 1800;
      result.current.stopRecording();
    });

    // Because AudioContext stayed suspended, runningAnalyserFrames == 0 -> do NOT falsely reject!
    expect(result.current.error).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('rejects truly silent/muted mic when AudioContext is running and sampled >= 5 silent frames', async () => {
    audioConfig = {
      state: 'running',
      amplitude: 0,
      resumeTransitionsToRunning: true,
    };
    const onComplete = vi.fn();

    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    act(() => {
      pumpAnalyserFrames(MIN_RUNNING_ANALYSER_FRAMES + 1);
      nowMs += 2000;
      result.current.stopRecording();
    });

    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.error).toContain('Không nghe thấy giọng nói');
  });

  it('accepts soft-spoken speech above MIN_RECORDING_RMS (0.0045) without false silence error', async () => {
    // Sine wave amplitude 0.01 -> RMS = 0.01 / sqrt(2) ~= 0.00707 > 0.0045
    audioConfig = {
      state: 'running',
      amplitude: MIN_RECORDING_RMS * 2.2,
      resumeTransitionsToRunning: true,
    };
    const onComplete = vi.fn();

    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    act(() => {
      pumpAnalyserFrames(8);
      nowMs += 1200;
      result.current.stopRecording();
    });

    expect(result.current.error).toBeNull();
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('blocks recordings shorter than 0.8s with clear Vietnamese duration warning', async () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    act(() => {
      pumpAnalyserFrames(6);
      nowMs += 400; // 0.4s < 0.8s
      result.current.stopRecording();
    });

    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.error).toContain('0.4s < 0.8s');
  });

  it('cancels recording cleanly via cancelRecording and Escape key without submitting to AI', async () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    act(() => {
      nowMs += 1500;
      fireEvent.keyDown(window, { key: 'Escape', code: 'Escape' });
    });

    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.isRecording).toBe(false);
    expect(result.current.error).toBeNull();
    expect(result.current.cancelNotice).toContain('Đã hủy bản ghi âm');
  });

  it('auto-stops recording cleanly at MAX_RECORDING_SECONDS (30s)', async () => {
    vi.useFakeTimers({ toFake: ['setInterval', 'clearInterval', 'setTimeout', 'clearTimeout'] });
    const onComplete = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    act(() => {
      pumpAnalyserFrames(6);
      nowMs += MAX_RECORDING_SECONDS * 1000 + 100;
      vi.advanceTimersByTime(100);
    });

    expect(result.current.isRecording).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
    expect(onComplete.mock.calls[0][0].durationSec).toBeGreaterThanOrEqual(MAX_RECORDING_SECONDS);
  });

  it('supports Spacebar Push-to-Talk, ignores typing in inputs, and stops on window blur', async () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() =>
      useAudioRecorder({ spacebarEnabled: true, onRecordingComplete: onComplete })
    );

    // Spacebar inside <input> must NOT start recording
    const inputEl = document.createElement('input');
    document.body.appendChild(inputEl);
    await act(async () => {
      fireEvent.keyDown(inputEl, { code: 'Space', key: ' ' });
    });
    expect(result.current.isRecording).toBe(false);
    document.body.removeChild(inputEl);

    // Spacebar on window starts Push-to-Talk, window blur stops it safely
    await act(async () => {
      fireEvent.keyDown(window, { code: 'Space', key: ' ' });
      await Promise.resolve();
      await Promise.resolve();
    });
    await waitFor(() => expect(result.current.isRecording).toBe(true));
    expect(result.current.isSpaceHeld).toBe(true);

    act(() => {
      pumpAnalyserFrames(6);
      nowMs += 1300;
      fireEvent.blur(window);
    });

    expect(result.current.isRecording).toBe(false);
    expect(result.current.isSpaceHeld).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('prevents microphone stream leak when unmounting while getUserMedia is still pending', async () => {
    let resolveMedia!: (stream: MediaStream) => void;
    const pendingPromise = new Promise<MediaStream>((resolve) => {
      resolveMedia = resolve;
    });
    getUserMediaMock.mockReturnValueOnce(pendingPromise);

    const onComplete = vi.fn();
    const { result, unmount } = renderHook(() =>
      useAudioRecorder({ onRecordingComplete: onComplete })
    );

    await act(async () => {
      void result.current.startRecording();
      // Let ensureMicrophonePermission() resolve so getUserMedia is actively in-flight
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(getUserMediaMock).toHaveBeenCalledTimes(1);

    // Unmount BEFORE getUserMedia finishes
    unmount();

    const mockStreamObj = createMockStream();
    await act(async () => {
      resolveMedia(mockStreamObj.stream);
      await pendingPromise;
      await Promise.resolve();
    });

    // Stream track MUST be immediately stopped so mic never leaks open
    expect(mockStreamObj.track.stop).toHaveBeenCalledTimes(1);
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('skips getUserMedia completely if unmounted while native permission prompt is pending', async () => {
    let resolvePerm!: (granted: boolean) => void;
    ensureMicSpy.mockReturnValueOnce(
      new Promise<boolean>((resolve) => {
        resolvePerm = resolve;
      })
    );

    const onComplete = vi.fn();
    const { result, unmount } = renderHook(() =>
      useAudioRecorder({ onRecordingComplete: onComplete })
    );

    act(() => {
      void result.current.startRecording();
    });

    unmount();

    await act(async () => {
      resolvePerm(true);
      await Promise.resolve();
      await Promise.resolve();
    });

    expect(getUserMediaMock).not.toHaveBeenCalled();
    expect(onComplete).not.toHaveBeenCalled();
  });

  it('falls back to { audio: true } on OverconstrainedError and falls back on audioBitsPerSecond error', async () => {
    MockMediaRecorder.throwOnBitrate = true;
    const fallbackStream = createMockStream();
    getUserMediaMock
      .mockRejectedValueOnce(new DOMException('Bad constraints', 'OverconstrainedError'))
      .mockResolvedValueOnce(fallbackStream.stream);

    const onComplete = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    expect(getUserMediaMock).toHaveBeenCalledTimes(2);
    expect(getUserMediaMock).toHaveBeenLastCalledWith({ audio: true });
    expect(result.current.isRecording).toBe(true);

    act(() => {
      pumpAnalyserFrames(6);
      nowMs += 1100;
      result.current.stopRecording();
    });

    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('surfaces localized permission and busy-microphone errors cleanly', async () => {
    // 1. Native Android permission denied
    ensureMicSpy.mockResolvedValueOnce(false);
    const onComplete = vi.fn();
    const { result } = renderHook(() =>
      useAudioRecorder({ uiLanguage: 'vi', onRecordingComplete: onComplete })
    );

    await act(async () => {
      await result.current.startRecording();
    });
    expect(getUserMediaMock).not.toHaveBeenCalled();
    expect(result.current.error).toContain('quyền sử dụng micro');

    // 2. Mic busy (NotReadableError)
    getUserMediaMock.mockRejectedValueOnce(new DOMException('Device in use', 'NotReadableError'));
    await act(async () => {
      await result.current.startRecording();
    });
    expect(result.current.error).toContain('ứng dụng khác sử dụng');
  });

  it('retains earlier turn blob URLs when retainPreviousAudioUrls=true and revokes all on unmount', async () => {
    const onComplete = vi.fn();
    const { result, unmount } = renderHook(() =>
      useAudioRecorder({ retainPreviousAudioUrls: true, onRecordingComplete: onComplete })
    );

    // Turn 1
    await act(async () => {
      await result.current.startRecording();
    });
    act(() => {
      pumpAnalyserFrames(6);
      nowMs += 1200;
      result.current.stopRecording();
    });

    // Turn 2
    await act(async () => {
      await result.current.startRecording();
    });
    act(() => {
      pumpAnalyserFrames(6);
      nowMs += 1200;
      result.current.stopRecording();
    });

    // Turn 1 URL MUST NOT have been revoked during Turn 2!
    expect(revokeObjectURLSpy).not.toHaveBeenCalled();
    expect(onComplete).toHaveBeenNthCalledWith(
      1,
      expect.objectContaining({ audioUrl: 'blob:mock-audio-1' })
    );
    expect(onComplete).toHaveBeenNthCalledWith(
      2,
      expect.objectContaining({ audioUrl: 'blob:mock-audio-2' })
    );

    // Unmount cleans up BOTH retained URLs
    unmount();
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-audio-1');
    expect(revokeObjectURLSpy).toHaveBeenCalledWith('blob:mock-audio-2');
  });

  it('stops gracefully when mic hardware track ends unexpectedly (Bluetooth disconnect / phone call)', async () => {
    const mockStreamObj = createMockStream();
    getUserMediaMock.mockResolvedValueOnce(mockStreamObj.stream);
    const onComplete = vi.fn();

    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    await act(async () => {
      await result.current.startRecording();
    });

    act(() => {
      pumpAnalyserFrames(6);
      nowMs += 1500;
      mockStreamObj.track.onended?.();
    });

    expect(result.current.isRecording).toBe(false);
    expect(onComplete).toHaveBeenCalledTimes(1);
  });

  it('handles empty audio chunks and MediaRecorder runtime errors safely', async () => {
    const onComplete = vi.fn();
    const { result } = renderHook(() => useAudioRecorder({ onRecordingComplete: onComplete }));

    // 1. No audio chunks received
    await act(async () => {
      await result.current.startRecording();
    });
    const rec1 = MockMediaRecorder.instances[MockMediaRecorder.instances.length - 1];
    rec1.emitChunkOnStop = false;
    act(() => {
      pumpAnalyserFrames(6);
      nowMs += 1200;
      result.current.stopRecording();
    });
    expect(onComplete).not.toHaveBeenCalled();
    expect(result.current.error).toContain('Không thu được dữ liệu âm thanh');

    // 2. Runtime MediaRecorder error resets cleanly and allows next take
    await act(async () => {
      await result.current.startRecording();
    });
    const rec2 = MockMediaRecorder.instances[MockMediaRecorder.instances.length - 1];
    act(() => {
      rec2.triggerError();
    });
    expect(result.current.isRecording).toBe(false);
    expect(result.current.error).toContain('lỗi trong quá trình ghi âm');

    // Ensure a subsequent recording works immediately after error recovery
    await act(async () => {
      await result.current.startRecording();
    });
    expect(result.current.isRecording).toBe(true);
  });

  it('renders AudioRecorderPanel controls, cancel button while recording, and error alert cleanly', () => {
    const onToggle = vi.fn();
    const onCancel = vi.fn();
    const onOpenSettings = vi.fn();

    render(
      <AudioRecorderPanel
        isRecording={true}
        isSpaceHeld={false}
        isAnalyzing={false}
        durationSec={2.4}
        audioLevels={Array.from({ length: 28 }, () => 0.5)}
        detectedMimeType="audio/webm;codecs=opus"
        error="Micro đang bận"
        hasApiKey={true}
        uiLanguage="vi"
        onCancelRecording={onCancel}
        onToggleRecording={onToggle}
        onOpenSettings={onOpenSettings}
      />
    );

    expect(screen.getByRole('alert').textContent).toContain('Micro đang bận');
    fireEvent.click(screen.getByRole('button', { name: /Dừng ghi âm và chấm điểm/i }));
    expect(onToggle).toHaveBeenCalledTimes(1);
    fireEvent.click(screen.getByRole('button', { name: /Hủy bản ghi âm hiện tại/i }));
    expect(onCancel).toHaveBeenCalledTimes(1);
  });
});

import { useCallback, useEffect, useRef, useState } from 'react';
import { getT } from '../i18n/translations';
import { ensureMicrophonePermission } from '../services/platformRuntime';
import type { UiLanguage } from '../types/tutor';
import {
  computeRms,
  detectPitchHz,
  normalizePitchToUnit,
} from '../utils/pitchDetector';

export const MIN_RECORDING_SECONDS = 0.8;
export const MAX_RECORDING_SECONDS = 30;
/** Ngưỡng RMS tối thiểu để lọc micro bị tắt tiếng hoàn toàn, vẫn cho phép giọng đọc nhỏ/xa mic */
export const MIN_RECORDING_RMS = 0.0045;
export const MIN_RUNNING_ANALYSER_FRAMES = 5;
export const WAVEFORM_BAR_COUNT = 28;
export const PITCH_HISTORY_POINTS = 72;
const MAX_RETAINED_AUDIO_URLS = 24;

export const AUDIO_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
  'audio/ogg;codecs=opus',
] as const;

export interface RecordingResult {
  blob: Blob;
  mimeType: string;
  durationSec: number;
  audioUrl: string;
}

export interface UseAudioRecorderOptions {
  disabled?: boolean;
  spacebarEnabled?: boolean;
  uiLanguage?: UiLanguage;
  /** Giữ lại các blob URL của các lượt nói trước (cho Roleplay / Chat AI) để nghe lại từng lượt */
  retainPreviousAudioUrls?: boolean;
  onBeforeStart?: () => void;
  onRecordingComplete: (result: RecordingResult) => void;
}

export function detectSupportedAudioMimeType(
  mediaRecorderCtor?: typeof MediaRecorder
): string {
  const ctor =
    mediaRecorderCtor ??
    (typeof window !== 'undefined' ? window.MediaRecorder : undefined);
  if (!ctor || typeof ctor.isTypeSupported !== 'function') {
    return '';
  }
  for (const candidate of AUDIO_MIME_CANDIDATES) {
    if (ctor.isTypeSupported(candidate)) {
      return candidate;
    }
  }
  return '';
}

function isEditableElement(target: EventTarget | null): boolean {
  if (!(target instanceof HTMLElement)) {
    return false;
  }
  const tag = target.tagName.toLowerCase();
  return (
    tag === 'input' ||
    tag === 'textarea' ||
    tag === 'select' ||
    target.isContentEditable
  );
}

const IDLE_LEVELS = Array.from({ length: WAVEFORM_BAR_COUNT }, () => 0.08);

export function useAudioRecorder({
  disabled = false,
  spacebarEnabled = true,
  uiLanguage = 'vi',
  retainPreviousAudioUrls = false,
  onBeforeStart,
  onRecordingComplete,
}: UseAudioRecorderOptions) {
  const tRec = getT(uiLanguage).recorder;
  const tRecRef = useRef(tRec);
  tRecRef.current = tRec;
  const onBeforeStartRef = useRef(onBeforeStart);
  onBeforeStartRef.current = onBeforeStart;
  const retainPreviousRef = useRef(retainPreviousAudioUrls);
  retainPreviousRef.current = retainPreviousAudioUrls;

  const [isRecording, setIsRecording] = useState(false);
  const [isSpaceHeld, setIsSpaceHeld] = useState(false);
  const [durationSec, setDurationSec] = useState(0);
  const [audioLevels, setAudioLevels] = useState<number[]>(IDLE_LEVELS);
  const [pitchHistory, setPitchHistory] = useState<(number | null)[]>([]);
  const [detectedMimeType, setDetectedMimeType] = useState<string>(() =>
    detectSupportedAudioMimeType()
  );
  const [lastAudioUrl, setLastAudioUrl] = useState<string | null>(null);
  const [cancelNotice, setCancelNotice] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const isMountedRef = useRef<boolean>(true);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const audioContextRef = useRef<AudioContext | null>(null);
  const analyserRef = useRef<AnalyserNode | null>(null);
  const chunksRef = useRef<BlobPart[]>([]);
  const startTimeRef = useRef<number>(0);
  const timerIntervalRef = useRef<number | null>(null);
  const rafIdRef = useRef<number | null>(null);
  const isStartingRef = useRef<boolean>(false);
  const spaceHoldActiveRef = useRef<boolean>(false);
  const stopRequestedBeforeStartRef = useRef<boolean>(false);
  const isCancelledRef = useRef<boolean>(false);
  const cancelNoticeTimerRef = useRef<number | null>(null);
  const peakRmsRef = useRef<number>(0);
  const runningAnalyserFramesRef = useRef<number>(0);
  const pitchFrameCounterRef = useRef<number>(0);
  const retainedAudioUrlsRef = useRef<string[]>([]);
  const onCompleteRef = useRef(onRecordingComplete);

  useEffect(() => {
    onCompleteRef.current = onRecordingComplete;
  }, [onRecordingComplete]);

  const cleanupHardware = useCallback(() => {
    if (timerIntervalRef.current !== null) {
      window.clearInterval(timerIntervalRef.current);
      timerIntervalRef.current = null;
    }
    if (rafIdRef.current !== null) {
      window.cancelAnimationFrame?.(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        track.onended = null;
        track.stop();
      });
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {
        // Ignore close errors if already closed
      });
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    if (isMountedRef.current) {
      setAudioLevels(IDLE_LEVELS);
    }
  }, []);

  const stopRecording = useCallback(() => {
    if (isStartingRef.current) {
      stopRequestedBeforeStartRef.current = true;
      return;
    }
    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    }
  }, []);

  const cancelRecording = useCallback(() => {
    isCancelledRef.current = true;
    spaceHoldActiveRef.current = false;
    setIsSpaceHeld(false);
    setError(null);

    if (isStartingRef.current) {
      stopRequestedBeforeStartRef.current = true;
    }

    const recorder = mediaRecorderRef.current;
    if (recorder && recorder.state !== 'inactive') {
      recorder.stop();
    } else {
      cleanupHardware();
      setIsRecording(false);
      setDurationSec(0);
      setPitchHistory([]);
    }

    if (cancelNoticeTimerRef.current !== null) {
      window.clearTimeout(cancelNoticeTimerRef.current);
    }
    setCancelNotice(tRecRef.current.cancelledNotice);
    cancelNoticeTimerRef.current = window.setTimeout(() => {
      if (isMountedRef.current) {
        setCancelNotice(null);
      }
      cancelNoticeTimerRef.current = null;
    }, 2400);
  }, [cleanupHardware]);

  const startRecording = useCallback(async () => {
    if (disabled || isStartingRef.current || mediaRecorderRef.current?.state === 'recording') {
      return;
    }
    if (
      typeof navigator === 'undefined' ||
      !navigator.mediaDevices ||
      typeof navigator.mediaDevices.getUserMedia !== 'function'
    ) {
      setError(tRecRef.current.errNoMediaDevices);
      return;
    }
    if (typeof window === 'undefined' || typeof window.MediaRecorder === 'undefined') {
      setError(tRecRef.current.errNoMediaRecorder);
      return;
    }

    onBeforeStartRef.current?.();
    setError(null);
    setCancelNotice(null);
    setPitchHistory([]);
    peakRmsRef.current = 0;
    runningAnalyserFramesRef.current = 0;
    pitchFrameCounterRef.current = 0;
    isCancelledRef.current = false;
    isStartingRef.current = true;
    stopRequestedBeforeStartRef.current = false;

    // Tạo và đánh thức AudioContext ngay trong luồng user-gesture đồng bộ
    // để tránh bị Android WebView / Safari khóa ở trạng thái 'suspended' sau các lệnh await.
    let prewarmedCtx: AudioContext | null = null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (AudioCtx) {
      try {
        prewarmedCtx = new AudioCtx();
        if (prewarmedCtx.state === 'suspended' && typeof prewarmedCtx.resume === 'function') {
          void prewarmedCtx.resume().catch(() => {
            // Sẽ kiểm tra lại state thực tế trước khi bật lọc im lặng
          });
        }
      } catch {
        prewarmedCtx = null;
      }
    }

    const closePrewarmedCtx = () => {
      if (prewarmedCtx && prewarmedCtx !== audioContextRef.current) {
        prewarmedCtx.close().catch(() => {});
        prewarmedCtx = null;
      }
    };

    try {
      const granted = await ensureMicrophonePermission();
      if (!isMountedRef.current || stopRequestedBeforeStartRef.current) {
        closePrewarmedCtx();
        stopRequestedBeforeStartRef.current = false;
        isCancelledRef.current = false;
        return;
      }
      if (!granted) {
        closePrewarmedCtx();
        setError(tRecRef.current.errPermission);
        return;
      }

      let stream: MediaStream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          audio: {
            echoCancellation: true,
            noiseSuppression: true,
            autoGainControl: true,
            channelCount: { ideal: 1 },
            sampleRate: { ideal: 48000 },
          },
        });
      } catch (constraintErr) {
        const name = constraintErr instanceof DOMException ? constraintErr.name : '';
        if (name === 'OverconstrainedError') {
          stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        } else {
          throw constraintErr;
        }
      }

      if (!isMountedRef.current || stopRequestedBeforeStartRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        closePrewarmedCtx();
        stopRequestedBeforeStartRef.current = false;
        isCancelledRef.current = false;
        return;
      }

      streamRef.current = stream;

      const supportedMime = detectSupportedAudioMimeType();
      setDetectedMimeType(supportedMime);

      // 64 kbps mono Opus đạt độ nét full-band 20 kHz cho giọng nói (giữ rõ âm bật hơi/xát)
      // đồng thời giảm 50% dung lượng base64 tải lên Gemini để phản hồi nhanh hơn
      const recorderOptions: MediaRecorderOptions = supportedMime
        ? { mimeType: supportedMime, audioBitsPerSecond: 64000 }
        : { audioBitsPerSecond: 64000 };
      let recorder: MediaRecorder;
      try {
        recorder = new MediaRecorder(stream, recorderOptions);
      } catch {
        recorder = new MediaRecorder(
          stream,
          supportedMime ? { mimeType: supportedMime } : undefined
        );
      }
      mediaRecorderRef.current = recorder;
      chunksRef.current = [];

      // Nếu phần cứng micro ngắt đột ngột (ngắt tai nghe Bluetooth / có cuộc gọi tới), dừng gọn
      stream.getAudioTracks().forEach((track) => {
        track.onended = () => {
          if (mediaRecorderRef.current === recorder && recorder.state === 'recording') {
            recorder.stop();
          }
        };
      });

      // Thiết lập Web Audio API AnalyserNode cho sóng âm + tách cao độ thanh điệu F0
      if (prewarmedCtx) {
        try {
          if (prewarmedCtx.state === 'suspended' && typeof prewarmedCtx.resume === 'function') {
            void prewarmedCtx.resume().catch(() => {});
          }
          const source = prewarmedCtx.createMediaStreamSource(stream);
          const analyser = prewarmedCtx.createAnalyser();
          analyser.fftSize = 2048;
          analyser.smoothingTimeConstant = 0.72;
          source.connect(analyser);
          audioContextRef.current = prewarmedCtx;
          analyserRef.current = analyser;

          const freqData = new Uint8Array(analyser.frequencyBinCount);
          const timeData = new Float32Array(analyser.fftSize);

          const updateVisualizers = () => {
            if (!analyserRef.current || !audioContextRef.current) return;

            const isCtxRunning =
              audioContextRef.current.state === 'running' ||
              audioContextRef.current.state === undefined;

            analyserRef.current.getByteFrequencyData(freqData);
            analyserRef.current.getFloatTimeDomainData(timeData);

            // Chỉ đo RMS lọc im lặng khi AudioContext thực sự đang ở trạng thái 'running'
            // (tránh báo nhầm im lặng khi mobile WebView treo AudioContext ở 'suspended')
            if (isCtxRunning) {
              runningAnalyserFramesRef.current += 1;
              const rms = computeRms(timeData);
              if (rms > peakRmsRef.current) {
                peakRmsRef.current = rms;
              }
            }

            // Cập nhật sóng âm tần số
            const usableBins = Math.max(1, Math.floor(freqData.length * 0.25));
            const step = usableBins / WAVEFORM_BAR_COUNT;
            const nextLevels: number[] = [];
            for (let i = 0; i < WAVEFORM_BAR_COUNT; i++) {
              const start = Math.floor(i * step);
              const end = Math.max(start + 1, Math.floor((i + 1) * step));
              let sum = 0;
              for (let j = start; j < end && j < freqData.length; j++) {
                sum += freqData[j];
              }
              const avg = sum / Math.max(1, end - start) / 255;
              nextLevels.push(Math.max(0.08, Math.min(1, avg * 1.45)));
            }
            setAudioLevels(nextLevels);

            // Lấy mẫu cao độ F0 mỗi 2 khung (~30Hz) để vẽ đường cong thanh điệu mượt
            pitchFrameCounterRef.current += 1;
            if (isCtxRunning && pitchFrameCounterRef.current % 2 === 0) {
              const hz = detectPitchHz(timeData, audioContextRef.current.sampleRate);
              const unitPitch = normalizePitchToUnit(hz);
              setPitchHistory((prev) => {
                const next = [...prev, unitPitch];
                return next.length > PITCH_HISTORY_POINTS
                  ? next.slice(next.length - PITCH_HISTORY_POINTS)
                  : next;
              });
            }

            rafIdRef.current = window.requestAnimationFrame(updateVisualizers);
          };
          rafIdRef.current = window.requestAnimationFrame(updateVisualizers);
        } catch {
          closePrewarmedCtx();
        }
      }

      recorder.ondataavailable = (event) => {
        if (event.data && event.data.size > 0) {
          chunksRef.current.push(event.data);
        }
      };

      recorder.onstop = () => {
        const wasCancelled = isCancelledRef.current;
        isCancelledRef.current = false;
        const elapsedSec = (performance.now() - startTimeRef.current) / 1000;
        const rawMime = recorder.mimeType || supportedMime || 'audio/webm';
        const recordedChunks = chunksRef.current;
        const measuredPeakRms = peakRmsRef.current;
        const sampledRunningFrames = runningAnalyserFramesRef.current;
        chunksRef.current = [];
        mediaRecorderRef.current = null;

        cleanupHardware();
        if (!isMountedRef.current) {
          return;
        }
        setIsRecording(false);
        setIsSpaceHeld(false);
        spaceHoldActiveRef.current = false;
        setDurationSec(0);

        if (wasCancelled) {
          setPitchHistory([]);
          return;
        }

        if (elapsedSec < MIN_RECORDING_SECONDS) {
          setError(tRecRef.current.errTooShort(elapsedSec.toFixed(1), MIN_RECORDING_SECONDS));
          return;
        }

        // Chỉ chặn im lặng khi Analyser thực sự đã thu được >= 5 khung ở trạng thái running
        if (
          sampledRunningFrames >= MIN_RUNNING_ANALYSER_FRAMES &&
          measuredPeakRms < MIN_RECORDING_RMS
        ) {
          setError(tRecRef.current.errSilence);
          return;
        }

        if (recordedChunks.length === 0) {
          setError(tRecRef.current.errNoChunks);
          return;
        }

        const blob = new Blob(recordedChunks, { type: rawMime });
        if (blob.size === 0) {
          setError(tRecRef.current.errEmptyBlob);
          return;
        }

        const audioUrl = URL.createObjectURL(blob);
        if (!retainPreviousRef.current) {
          retainedAudioUrlsRef.current.forEach((oldUrl) => URL.revokeObjectURL(oldUrl));
          retainedAudioUrlsRef.current = [audioUrl];
        } else {
          retainedAudioUrlsRef.current.push(audioUrl);
          while (retainedAudioUrlsRef.current.length > MAX_RETAINED_AUDIO_URLS) {
            const evicted = retainedAudioUrlsRef.current.shift();
            if (evicted) URL.revokeObjectURL(evicted);
          }
        }
        setLastAudioUrl(audioUrl);

        onCompleteRef.current({
          blob,
          mimeType: rawMime,
          durationSec: Number(elapsedSec.toFixed(2)),
          audioUrl,
        });
      };

      recorder.onerror = () => {
        mediaRecorderRef.current = null;
        spaceHoldActiveRef.current = false;
        cleanupHardware();
        if (isMountedRef.current) {
          setIsRecording(false);
          setIsSpaceHeld(false);
          setDurationSec(0);
          setError(tRecRef.current.errGeneric);
        }
      };

      startTimeRef.current = performance.now();
      setDurationSec(0);
      setIsRecording(true);
      recorder.start(100);

      timerIntervalRef.current = window.setInterval(() => {
        const elapsed = (performance.now() - startTimeRef.current) / 1000;
        if (elapsed >= MAX_RECORDING_SECONDS) {
          setDurationSec(MAX_RECORDING_SECONDS);
          if (mediaRecorderRef.current && mediaRecorderRef.current.state === 'recording') {
            mediaRecorderRef.current.stop();
          }
        } else {
          setDurationSec(elapsed);
        }
      }, 50);
    } catch (err) {
      closePrewarmedCtx();
      mediaRecorderRef.current = null;
      spaceHoldActiveRef.current = false;
      cleanupHardware();
      if (!isMountedRef.current) return;
      setIsRecording(false);
      setIsSpaceHeld(false);
      setDurationSec(0);
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setError(tRecRef.current.errPermission);
      } else if (errName === 'NotFoundError') {
        setError(tRecRef.current.errNoMic);
      } else if (errName === 'NotReadableError' || errName === 'AbortError') {
        setError(tRecRef.current.errMicBusy);
      } else {
        setError(tRecRef.current.errStartFailed);
      }
    } finally {
      isStartingRef.current = false;
    }
  }, [cleanupHardware, disabled]);

  const toggleRecording = useCallback(() => {
    if (isRecording || isStartingRef.current) {
      stopRecording();
    } else {
      void startRecording();
    }
  }, [isRecording, startRecording, stopRecording]);

  // Hỗ trợ nhấn giữ phím Space để ghi âm (Push-to-Talk)
  useEffect(() => {
    if (!spacebarEnabled || disabled) {
      return;
    }

    const handleKeyDown = (event: KeyboardEvent) => {
      // Nhấn Esc khi đang ghi âm (hoặc đang khởi động micro) để hủy bỏ ngay lập tức
      if (
        event.key === 'Escape' &&
        (isStartingRef.current || mediaRecorderRef.current?.state === 'recording')
      ) {
        event.preventDefault();
        cancelRecording();
        return;
      }

      if (event.code !== 'Space' || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableElement(event.target)) return;

      event.preventDefault();
      if (
        !spaceHoldActiveRef.current &&
        !isStartingRef.current &&
        mediaRecorderRef.current?.state !== 'recording'
      ) {
        spaceHoldActiveRef.current = true;
        setIsSpaceHeld(true);
        void startRecording();
      }
    };

    const handleKeyUp = (event: KeyboardEvent) => {
      if (event.code !== 'Space') return;
      if (!spaceHoldActiveRef.current) return;

      event.preventDefault();
      spaceHoldActiveRef.current = false;
      setIsSpaceHeld(false);
      stopRecording();
    };

    const handleWindowBlur = () => {
      if (spaceHoldActiveRef.current) {
        spaceHoldActiveRef.current = false;
        setIsSpaceHeld(false);
        stopRecording();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    window.addEventListener('blur', handleWindowBlur);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      window.removeEventListener('blur', handleWindowBlur);
    };
  }, [cancelRecording, disabled, spacebarEnabled, startRecording, stopRecording]);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
      stopRequestedBeforeStartRef.current = true;
      if (cancelNoticeTimerRef.current !== null) {
        window.clearTimeout(cancelNoticeTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      }
      cleanupHardware();
      retainedAudioUrlsRef.current.forEach((url) => URL.revokeObjectURL(url));
      retainedAudioUrlsRef.current = [];
    };
  }, [cleanupHardware]);

  const clearError = useCallback(() => setError(null), []);

  return {
    isRecording,
    isSpaceHeld,
    durationSec,
    audioLevels,
    pitchHistory,
    detectedMimeType,
    lastAudioUrl,
    cancelNotice,
    error,
    clearError,
    startRecording,
    stopRecording,
    cancelRecording,
    toggleRecording,
  };
}

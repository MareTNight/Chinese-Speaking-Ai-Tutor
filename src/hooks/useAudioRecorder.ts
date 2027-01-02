import { useCallback, useEffect, useRef, useState } from 'react';
import { getT } from '../i18n/translations';
import { ensureMicrophonePermission } from '../services/platformRuntime';
import type { UiLanguage } from '../types/tutor';
import {
  computeRms,
  detectPitchHz,
  MIN_SPEECH_RMS,
  normalizePitchToUnit,
} from '../utils/pitchDetector';

export const MIN_RECORDING_SECONDS = 0.8;
export const MAX_RECORDING_SECONDS = 30;
export const WAVEFORM_BAR_COUNT = 28;
export const PITCH_HISTORY_POINTS = 72;

export const AUDIO_MIME_CANDIDATES = [
  'audio/webm;codecs=opus',
  'audio/webm',
  'audio/mp4',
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
  onBeforeStart,
  onRecordingComplete,
}: UseAudioRecorderOptions) {
  const tRec = getT(uiLanguage).recorder;
  const tRecRef = useRef(tRec);
  tRecRef.current = tRec;
  const onBeforeStartRef = useRef(onBeforeStart);
  onBeforeStartRef.current = onBeforeStart;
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
  const hasAnalyserRef = useRef<boolean>(false);
  const pitchFrameCounterRef = useRef<number>(0);
  const lastAudioUrlRef = useRef<string | null>(null);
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
      window.cancelAnimationFrame(rafIdRef.current);
      rafIdRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (audioContextRef.current) {
      audioContextRef.current.close().catch(() => {
        // Ignore close errors if already closed
      });
      audioContextRef.current = null;
    }
    analyserRef.current = null;
    setAudioLevels(IDLE_LEVELS);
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
      setCancelNotice(null);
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
    hasAnalyserRef.current = false;
    pitchFrameCounterRef.current = 0;
    isCancelledRef.current = false;
    isStartingRef.current = true;
    stopRequestedBeforeStartRef.current = false;

    try {
      const granted = await ensureMicrophonePermission();
      if (!granted) {
        setError(tRecRef.current.errPermission);
        isStartingRef.current = false;
        return;
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        audio: {
          echoCancellation: true,
          noiseSuppression: true,
          autoGainControl: true,
          channelCount: { ideal: 1 },
          sampleRate: { ideal: 48000 },
        },
      });

      if (stopRequestedBeforeStartRef.current) {
        stream.getTracks().forEach((track) => track.stop());
        isStartingRef.current = false;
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

      // Thiết lập Web Audio API AnalyserNode cho sóng âm + tách cao độ thanh điệu F0
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        const ctx = new AudioCtx();
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 2048;
        analyser.smoothingTimeConstant = 0.72;
        source.connect(analyser);
        audioContextRef.current = ctx;
        analyserRef.current = analyser;
        hasAnalyserRef.current = true;

        const freqData = new Uint8Array(analyser.frequencyBinCount);
        const timeData = new Float32Array(analyser.fftSize);

        const updateVisualizers = () => {
          if (!analyserRef.current || !audioContextRef.current) return;

          analyserRef.current.getByteFrequencyData(freqData);
          analyserRef.current.getFloatTimeDomainData(timeData);

          // Theo dõi năng lượng RMS để chặn bản thu hoàn toàn im lặng
          const rms = computeRms(timeData);
          if (rms > peakRmsRef.current) {
            peakRmsRef.current = rms;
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
          if (pitchFrameCounterRef.current % 2 === 0) {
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
        const usedAnalyser = hasAnalyserRef.current;
        chunksRef.current = [];
        mediaRecorderRef.current = null;

        cleanupHardware();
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

        if (usedAnalyser && measuredPeakRms < MIN_SPEECH_RMS) {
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

        if (lastAudioUrlRef.current) {
          URL.revokeObjectURL(lastAudioUrlRef.current);
        }
        const audioUrl = URL.createObjectURL(blob);
        lastAudioUrlRef.current = audioUrl;
        setLastAudioUrl(audioUrl);

        onCompleteRef.current({
          blob,
          mimeType: rawMime,
          durationSec: Number(elapsedSec.toFixed(2)),
          audioUrl,
        });
      };

      recorder.onerror = () => {
        cleanupHardware();
        setIsRecording(false);
        setDurationSec(0);
        setError(tRecRef.current.errGeneric);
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
      cleanupHardware();
      setIsRecording(false);
      setDurationSec(0);
      const errName = err instanceof DOMException ? err.name : '';
      if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
        setError(tRecRef.current.errPermission);
      } else if (errName === 'NotFoundError') {
        setError(tRecRef.current.errNoMic);
      } else {
        setError(tRecRef.current.errStartFailed);
      }
    } finally {
      isStartingRef.current = false;
    }
  }, [cleanupHardware, disabled]);

  const toggleRecording = useCallback(() => {
    if (isRecording) {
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
      // Nhấn Esc khi đang ghi âm để hủy bỏ ngay lập tức
      if (event.key === 'Escape' && mediaRecorderRef.current?.state === 'recording') {
        event.preventDefault();
        cancelRecording();
        return;
      }

      if (event.code !== 'Space' || event.repeat) return;
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (isEditableElement(event.target)) return;

      event.preventDefault();
      if (!spaceHoldActiveRef.current && mediaRecorderRef.current?.state !== 'recording') {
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
    return () => {
      if (cancelNoticeTimerRef.current !== null) {
        window.clearTimeout(cancelNoticeTimerRef.current);
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
        mediaRecorderRef.current.onstop = null;
        mediaRecorderRef.current.stop();
      }
      cleanupHardware();
      if (lastAudioUrlRef.current) {
        URL.revokeObjectURL(lastAudioUrlRef.current);
      }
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

import { useCallback, useEffect, useRef, useState } from 'react';
import { getT } from '../i18n/translations';
import { hasNativeNeuralTts, synthesizeNativeTts } from '../services/platformRuntime';
import type {
  EdgeChineseVoice,
  FishAudioModel,
  TtsProvider,
  TtsRate,
  TutorSettings,
} from '../types/tutor';

export interface SpeakVoiceOverride {
  provider?: TtsProvider;
  edgeVoice?: EdgeChineseVoice;
  fishApiKey?: string;
  fishModel?: FishAudioModel;
  fishReferenceId?: string;
  forcePlay?: boolean;
}

function findBestZhCnVoice(voices: SpeechSynthesisVoice[]): SpeechSynthesisVoice | null {
  if (voices.length === 0) return null;

  const exactZhCn = voices.find(
    (v) => v.lang.toLowerCase() === 'zh-cn' || v.lang.toLowerCase() === 'zh_cn'
  );
  if (exactZhCn) return exactZhCn;

  const zhCnVariant = voices.find(
    (v) =>
      v.lang.toLowerCase().startsWith('zh-cn') ||
      v.lang.toLowerCase().startsWith('zh_cn') ||
      v.lang.toLowerCase().includes('cmn-hans')
  );
  if (zhCnVariant) return zhCnVariant;

  const anyZh = voices.find((v) => v.lang.toLowerCase().startsWith('zh'));
  return anyZh ?? null;
}

export function useChineseTTS(settings: TutorSettings) {
  const tTts = getT(settings.uiLanguage).tts;
  const hasDesktopNeuralTts = hasNativeNeuralTts();

  const isWebSpeechSupported =
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof SpeechSynthesisUtterance !== 'undefined';

  const isSupported = hasDesktopNeuralTts || isWebSpeechSupported;

  const [voicesLoaded, setVoicesLoaded] = useState(false);
  const [zhCnVoice, setZhCnVoice] = useState<SpeechSynthesisVoice | null>(null);
  const [hasExactZhCn, setHasExactZhCn] = useState(hasDesktopNeuralTts);
  const [isLoadingAudio, setIsLoadingAudio] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [activeText, setActiveText] = useState<string | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [runtimeNotice, setRuntimeNotice] = useState<string | null>(null);
  const [rate, setRate] = useState<TtsRate>(settings.ttsRate);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const requestIdRef = useRef(0);
  const progressRafRef = useRef<number | null>(null);

  useEffect(() => {
    setRate(settings.ttsRate);
  }, [settings.ttsRate]);

  useEffect(() => {
    if (hasDesktopNeuralTts) {
      setHasExactZhCn(true);
      setVoicesLoaded(true);
      return;
    }
    if (!isWebSpeechSupported) return;

    const refreshVoices = () => {
      const available = window.speechSynthesis.getVoices();
      if (available.length > 0) {
        setVoicesLoaded(true);
      }
      const best = findBestZhCnVoice(available);
      setZhCnVoice(best);
      setHasExactZhCn(
        Boolean(
          best &&
            (best.lang.toLowerCase().startsWith('zh-cn') ||
              best.lang.toLowerCase().startsWith('zh_cn') ||
              best.lang.toLowerCase().includes('cmn-hans'))
        )
      );
    };

    refreshVoices();
    window.speechSynthesis.addEventListener('voiceschanged', refreshVoices);
    const timer = window.setTimeout(() => setVoicesLoaded(true), 600);

    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', refreshVoices);
      window.clearTimeout(timer);
      window.speechSynthesis.cancel();
    };
  }, [hasDesktopNeuralTts, isWebSpeechSupported]);

  const clearProgressTimer = useCallback(() => {
    if (progressRafRef.current !== null) {
      window.cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = null;
    }
  }, []);

  const stop = useCallback(() => {
    requestIdRef.current += 1;
    clearProgressTimer();
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
      audioRef.current = null;
    }
    if (isWebSpeechSupported) {
      window.speechSynthesis.cancel();
    }
    setIsLoadingAudio(false);
    setIsSpeaking(false);
    setActiveText(null);
    setPlaybackProgress(0);
  }, [clearProgressTimer, isWebSpeechSupported]);

  useEffect(() => {
    return () => {
      stop();
    };
  }, [stop]);

  const speakWithWebSpeech = useCallback(
    (cleanText: string, effectiveRate: TtsRate) => {
      if (!isWebSpeechSupported) {
        setRuntimeNotice(tTts.browserUnsupported);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(cleanText);
      utterance.lang = zhCnVoice?.lang || 'zh-CN';
      if (zhCnVoice) {
        utterance.voice = zhCnVoice;
      }
      utterance.rate = effectiveRate;
      utterance.pitch = 1.0;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setActiveText(cleanText);
        setPlaybackProgress(0.15);
      };
      utterance.onboundary = (event) => {
        if (cleanText.length > 0 && typeof event.charIndex === 'number') {
          setPlaybackProgress(Math.min(1, (event.charIndex + 1) / cleanText.length));
        }
      };
      utterance.onend = () => {
        setIsSpeaking(false);
        setActiveText(null);
        setPlaybackProgress(0);
      };
      utterance.onerror = () => {
        setIsSpeaking(false);
        setActiveText(null);
        setPlaybackProgress(0);
      };

      setIsSpeaking(true);
      setActiveText(cleanText);
      window.speechSynthesis.speak(utterance);
    },
    [isWebSpeechSupported, tTts.browserUnsupported, zhCnVoice]
  );

  const speak = useCallback(
    async (text: string, customRate?: TtsRate, override?: SpeakVoiceOverride) => {
      const cleanText = text.trim();
      if (!isSupported || !cleanText) return;

      if (!override?.forcePlay && isSpeaking && activeText === cleanText) {
        if (!customRate || customRate === rate) {
          stop();
          return;
        }
      }

      stop();
      setRuntimeNotice(null);
      const effectiveRate = customRate ?? rate;
      const myReqId = ++requestIdRef.current;

      // Ưu tiên động cơ Neural TTS (Edge Neural miễn phí / Fish Audio Kafka) khi chạy trên Desktop App hoặc Android App
      if (hasDesktopNeuralTts) {
        setIsLoadingAudio(true);
        setActiveText(cleanText);
        try {
          const provider = override?.provider ?? settings.ttsProvider;
          const response = await synthesizeNativeTts({
            text: cleanText,
            provider,
            edgeVoice: override?.edgeVoice ?? settings.edgeVoice,
            rate: effectiveRate,
            fishApiKey: override?.fishApiKey ?? settings.fishApiKey,
            fishReferenceId: override?.fishReferenceId ?? settings.fishReferenceId,
            fishModel: override?.fishModel ?? settings.fishModel,
          });

          if (myReqId !== requestIdRef.current) {
            return;
          }

          if (response.fallbackNotice) {
            setRuntimeNotice(response.fallbackNotice);
          }

          const audio = new Audio(response.dataUrl);
          // Edge Neural đã xử lý rate trực tiếp trong SSML; Fish Audio điều chỉnh tốc độ bằng playbackRate
          if (response.providerUsed === 'fish-audio') {
            audio.playbackRate = effectiveRate;
          }
          audioRef.current = audio;

          const trackProgress = () => {
            if (!audioRef.current || myReqId !== requestIdRef.current) return;
            if (audioRef.current.duration > 0 && Number.isFinite(audioRef.current.duration)) {
              setPlaybackProgress(
                Math.min(1, audioRef.current.currentTime / audioRef.current.duration)
              );
            }
            if (!audioRef.current.paused && !audioRef.current.ended) {
              progressRafRef.current = window.requestAnimationFrame(trackProgress);
            }
          };

          audio.onplay = () => {
            if (myReqId !== requestIdRef.current) return;
            setIsLoadingAudio(false);
            setIsSpeaking(true);
            setActiveText(cleanText);
            progressRafRef.current = window.requestAnimationFrame(trackProgress);
          };

          audio.onended = () => {
            if (myReqId !== requestIdRef.current) return;
            clearProgressTimer();
            audioRef.current = null;
            setIsLoadingAudio(false);
            setIsSpeaking(false);
            setActiveText(null);
            setPlaybackProgress(0);
          };

          audio.onerror = () => {
            if (myReqId !== requestIdRef.current) return;
            clearProgressTimer();
            audioRef.current = null;
            setIsLoadingAudio(false);
            setIsSpeaking(false);
            setActiveText(null);
            setPlaybackProgress(0);
            setRuntimeNotice(tTts.audioPlayFailed);
          };

          await audio.play();
          return;
        } catch (err) {
          if (myReqId !== requestIdRef.current) return;
          setIsLoadingAudio(false);
          const msg = err instanceof Error ? err.message : 'TTS network error';
          setRuntimeNotice(tTts.neuralErrorFallback(msg));
          if (isWebSpeechSupported && zhCnVoice) {
            speakWithWebSpeech(cleanText, effectiveRate);
          } else {
            setActiveText(null);
          }
          return;
        }
      }

      speakWithWebSpeech(cleanText, effectiveRate);
    },
    [
      activeText,
      clearProgressTimer,
      hasDesktopNeuralTts,
      isSpeaking,
      isSupported,
      isWebSpeechSupported,
      rate,
      settings.edgeVoice,
      settings.fishApiKey,
      settings.fishModel,
      settings.fishReferenceId,
      settings.ttsProvider,
      speakWithWebSpeech,
      stop,
      tTts,
      zhCnVoice,
    ]
  );

  const webSpeechWarning =
    !hasDesktopNeuralTts && !isWebSpeechSupported
      ? tTts.browserUnsupported
      : !hasDesktopNeuralTts && voicesLoaded && !hasExactZhCn
        ? zhCnVoice
          ? tTts.noZhCnAlt(zhCnVoice.lang)
          : tTts.noZhCnMissing
        : null;

  return {
    isSupported,
    hasDesktopNeuralTts,
    hasZhCnVoice: hasExactZhCn,
    voiceWarning: runtimeNotice || webSpeechWarning,
    isLoadingAudio,
    isSpeaking,
    activeText,
    playbackProgress,
    rate,
    setRate,
    speak,
    stop,
  };
}

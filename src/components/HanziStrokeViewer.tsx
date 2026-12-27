import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import HanziWriter from 'hanzi-writer';
import {
  CheckCircle2,
  Eye,
  EyeOff,
  Grid2x2,
  Loader2,
  PenTool,
  Play,
  Repeat,
  RotateCcw,
  Square,
} from 'lucide-react';
import { getT } from '../i18n/translations';
import type { HanziStrokeData, UiLanguage } from '../types/tutor';

const CJK_CHAR_RE = /[\u3400-\u9fff\uf900-\ufaff]/;
const STROKE_DATA_CACHE = new Map<string, HanziStrokeData | null>();

export async function loadHanziStrokeData(char: string): Promise<HanziStrokeData | null> {
  const clean = Array.from(char.trim())[0];
  if (!clean) return null;

  if (STROKE_DATA_CACHE.has(clean)) {
    return STROKE_DATA_CACHE.get(clean) ?? null;
  }

  // 1. Offline 100% từ bundle Electron (~9.574 chữ Hán, <1ms)
  if (typeof window !== 'undefined' && window.desktopRuntime?.getStrokeData) {
    try {
      const offlineData = await window.desktopRuntime.getStrokeData(clean);
      if (offlineData && Array.isArray(offlineData.strokes) && offlineData.strokes.length > 0) {
        STROKE_DATA_CACHE.set(clean, offlineData);
        return offlineData;
      }
    } catch {
      // Fall through to CDN fallback
    }
  }

  // 2. Fallback CDN khi chạy bản web dev trên trình duyệt thường
  try {
    const res = await fetch(
      `https://cdn.jsdelivr.net/npm/hanzi-writer-data@2.0/${encodeURIComponent(clean)}.json`
    );
    if (res.ok) {
      const data = (await res.json()) as HanziStrokeData;
      if (data && Array.isArray(data.strokes) && data.strokes.length > 0) {
        STROKE_DATA_CACHE.set(clean, data);
        return data;
      }
    }
  } catch {
    // Ignore offline browser error
  }

  STROKE_DATA_CACHE.set(clean, null);
  return null;
}

interface HanziStrokeViewerProps {
  word: string;
  uiLanguage?: UiLanguage;
  compact?: boolean;
}

export function HanziStrokeViewer({
  word,
  uiLanguage = 'vi',
  compact = false,
}: HanziStrokeViewerProps) {
  const ts = getT(uiLanguage).stroke;
  const hanziChars = useMemo(
    () => Array.from(word).filter((ch) => CJK_CHAR_RE.test(ch)),
    [word]
  );

  const [selectedCharIdx, setSelectedCharIdx] = useState(0);
  const [subTab, setSubTab] = useState<'animate' | 'steps' | 'quiz'>('animate');
  const [strokeData, setStrokeData] = useState<HanziStrokeData | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [isLooping, setIsLooping] = useState(false);
  const [showOutline, setShowOutline] = useState(true);
  const [slowSpeed, setSlowSpeed] = useState(false);

  // Quiz state
  const [quizCompletedStrokes, setQuizCompletedStrokes] = useState(0);
  const [quizMistakes, setQuizMistakes] = useState(0);
  const [quizDone, setQuizDone] = useState(false);

  const writerHostRef = useRef<HTMLDivElement | null>(null);
  const writerRef = useRef<HanziWriter | null>(null);

  const activeChar = hanziChars[selectedCharIdx] ?? hanziChars[0] ?? '';
  const canvasSize = compact ? 156 : 210;

  useEffect(() => {
    setSelectedCharIdx(0);
    setSubTab('animate');
    setIsLooping(false);
  }, [word]);

  useEffect(() => {
    let cancelled = false;
    if (!activeChar) {
      setStrokeData(null);
      return;
    }

    setIsLoading(true);
    setQuizCompletedStrokes(0);
    setQuizMistakes(0);
    setQuizDone(false);
    setIsLooping(false);

    void loadHanziStrokeData(activeChar).then((data) => {
      if (cancelled) return;
      setStrokeData(data);
      setIsLoading(false);
    });

    return () => {
      cancelled = true;
    };
  }, [activeChar]);

  const startQuizOnWriter = useCallback((writer: HanziWriter) => {
    setQuizCompletedStrokes(0);
    setQuizMistakes(0);
    setQuizDone(false);
    writer.quiz({
      showHintAfterMisses: 2,
      highlightOnComplete: true,
      onCorrectStroke: (data) => {
        setQuizCompletedStrokes(data.strokeNum + 1);
      },
      onMistake: (data) => {
        setQuizMistakes(data.totalMistakes);
      },
      onComplete: (summary) => {
        setQuizMistakes(summary.totalMistakes);
        setQuizDone(true);
      },
    });
  }, []);

  // Mount & update HanziWriter instance for Animate & Quiz tabs
  useEffect(() => {
    if (subTab === 'steps' || !activeChar || !strokeData || !writerHostRef.current) {
      writerRef.current = null;
      return;
    }

    const host = writerHostRef.current;
    host.innerHTML = '';

    const isDark =
      typeof document !== 'undefined' && document.documentElement.classList.contains('dark');

    const writer = HanziWriter.create(host, activeChar, {
      width: canvasSize,
      height: canvasSize,
      padding: 12,
      showOutline,
      showCharacter: subTab === 'animate',
      strokeAnimationSpeed: slowSpeed ? 0.65 : 1.2,
      delayBetweenStrokes: slowSpeed ? 340 : 180,
      delayBetweenLoops: 1200,
      strokeColor: isDark ? '#F1F5F9' : '#1E242B',
      radicalColor: isDark ? '#34D399' : '#0F766E',
      outlineColor: isDark ? '#334155' : '#D6D3D1',
      drawingColor: '#C83E37',
      drawingWidth: 18,
      highlightColor: '#F59E0B',
      charDataLoader: (_char, onComplete) => {
        onComplete(strokeData);
      },
    });

    writerRef.current = writer;

    if (subTab === 'animate') {
      if (isLooping) {
        writer.loopCharacterAnimation();
      } else {
        void writer.animateCharacter();
      }
    } else if (subTab === 'quiz') {
      startQuizOnWriter(writer);
    }

    return () => {
      writerRef.current = null;
      host.innerHTML = '';
    };
  }, [activeChar, canvasSize, isLooping, showOutline, slowSpeed, startQuizOnWriter, strokeData, subTab]);

  if (hanziChars.length === 0) {
    return null;
  }

  const totalStrokes = strokeData?.strokes.length ?? 0;
  const hasRadical = Boolean(strokeData?.radStrokes && strokeData.radStrokes.length > 0);

  return (
    <div className="space-y-3 rounded-xl border border-stone-200 bg-white p-3 dark:border-stone-700 dark:bg-stone-900">
      {/* Character Selector (for multi-char compounds like 咖啡, 牛肉面) + Stroke count */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1">
          {hanziChars.map((ch, idx) => (
            <button
              key={`${ch}-${idx}`}
              type="button"
              onClick={() => setSelectedCharIdx(idx)}
              className={`flex h-8 w-8 items-center justify-center rounded-lg border font-hanzi text-base font-bold transition ${
                idx === selectedCharIdx
                  ? 'border-[#C83E37] bg-[#C83E37] text-white shadow-2xs'
                  : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
              }`}
            >
              {ch}
            </button>
          ))}
        </div>

        {totalStrokes > 0 && (
          <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-bold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
            {ts.strokeCount(totalStrokes)}
          </span>
        )}
      </div>

      {/* 3-in-1 Sub-mode Tabs */}
      <div className="grid grid-cols-3 gap-1 rounded-xl bg-stone-100 p-1 text-[11px] font-semibold dark:bg-stone-800">
        <button
          type="button"
          onClick={() => {
            setIsLooping(false);
            setSubTab('animate');
          }}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            subTab === 'animate'
              ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
              : 'text-stone-600 dark:text-stone-300'
          }`}
        >
          <Play className="h-3 w-3" />
          <span>{ts.tabAnimate}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsLooping(false);
            setSubTab('steps');
          }}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            subTab === 'steps'
              ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
              : 'text-stone-600 dark:text-stone-300'
          }`}
        >
          <Grid2x2 className="h-3 w-3" />
          <span>{ts.tabSteps}</span>
        </button>

        <button
          type="button"
          onClick={() => {
            setIsLooping(false);
            setSubTab('quiz');
          }}
          className={`inline-flex items-center justify-center gap-1 rounded-lg py-1.5 transition ${
            subTab === 'quiz'
              ? 'bg-white text-emerald-700 shadow-2xs dark:bg-stone-700 dark:text-emerald-300'
              : 'text-stone-600 dark:text-stone-300'
          }`}
        >
          <PenTool className="h-3 w-3" />
          <span>{ts.tabQuiz}</span>
        </button>
      </div>

      {isLoading ? (
        <div className="flex h-40 items-center justify-center gap-2 text-xs text-stone-500">
          <Loader2 className="h-4 w-4 animate-spin text-[#C83E37]" />
          <span>{ts.loading}</span>
        </div>
      ) : !strokeData ? (
        <div className="rounded-xl border border-dashed border-stone-200 p-5 text-center text-xs text-stone-500 dark:border-stone-700">
          {ts.unavailable(activeChar)}
        </div>
      ) : subTab === 'steps' ? (
        /* Step-by-Step Stroke Order Breakdown (1 -> N) */
        <div className="space-y-2">
          <p className="text-[11px] text-stone-500 dark:text-stone-400">{ts.stepsHint}</p>
          <div className={`grid gap-1.5 ${compact ? 'grid-cols-4' : 'grid-cols-5 sm:grid-cols-6'}`}>
            {strokeData.strokes.map((_, stepIdx) => {
              const startPt = strokeData.medians[stepIdx]?.[0];
              return (
                <div
                  key={stepIdx}
                  className="relative flex flex-col items-center rounded-lg border border-stone-200/80 bg-[#FAF8F5] p-1 dark:border-stone-700 dark:bg-stone-800/70"
                >
                  <span className="absolute left-1 top-0.5 text-[9px] font-bold text-stone-400">
                    {stepIdx + 1}
                  </span>
                  <svg viewBox="0 0 1024 1024" className="h-12 w-12">
                    {/* Crosshair guide */}
                    <line
                      x1="0"
                      y1="512"
                      x2="1024"
                      y2="512"
                      stroke="currentColor"
                      className="text-stone-200 dark:text-stone-700"
                      strokeWidth="18"
                      strokeDasharray="36 36"
                    />
                    <line
                      x1="512"
                      y1="0"
                      x2="512"
                      y2="1024"
                      stroke="currentColor"
                      className="text-stone-200 dark:text-stone-700"
                      strokeWidth="18"
                      strokeDasharray="36 36"
                    />
                    <g transform="scale(1, -1) translate(0, -900)">
                      {/* Ghost remaining strokes */}
                      {strokeData.strokes.map((pathD, i) =>
                        i > stepIdx ? (
                          <path
                            key={`g-${i}`}
                            d={pathD}
                            className="fill-stone-200 dark:fill-stone-700"
                          />
                        ) : null
                      )}
                      {/* Completed previous strokes */}
                      {strokeData.strokes.map((pathD, i) =>
                        i < stepIdx ? (
                          <path
                            key={`p-${i}`}
                            d={pathD}
                            className="fill-stone-700 dark:fill-stone-300"
                          />
                        ) : null
                      )}
                      {/* Current highlighted stroke */}
                      <path
                        d={strokeData.strokes[stepIdx]}
                        className="fill-[#C83E37] dark:fill-rose-400"
                      />
                      {/* Brush start dot */}
                      {startPt && (
                        <circle
                          cx={startPt[0]}
                          cy={startPt[1]}
                          r="42"
                          className="fill-emerald-500 stroke-white"
                          strokeWidth="14"
                        />
                      )}
                    </g>
                  </svg>
                </div>
              );
            })}
          </div>
        </div>
      ) : (
        /* Animate & Interactive Practice Quiz Canvas */
        <div className="flex flex-col items-center gap-2.5">
          {/* Mi-zi-ge (米字格) Calligraphy Grid Container */}
          <div
            style={{ width: `${canvasSize}px`, height: `${canvasSize}px` }}
            className="relative overflow-hidden rounded-xl border-2 border-[#C83E37]/30 bg-[#FAF8F5] shadow-inner dark:border-rose-500/35 dark:bg-stone-950"
          >
            {/* Background Mi-zi-ge lines */}
            <svg
              viewBox="0 0 100 100"
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 h-full w-full text-[#C83E37]/20 dark:text-rose-400/20"
            >
              <line x1="0" y1="50" x2="100" y2="50" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.7" />
              <line x1="50" y1="0" x2="50" y2="100" stroke="currentColor" strokeDasharray="3 3" strokeWidth="0.7" />
              <line x1="0" y1="0" x2="100" y2="100" stroke="currentColor" strokeDasharray="2 4" strokeWidth="0.5" />
              <line x1="100" y1="0" x2="0" y2="100" stroke="currentColor" strokeDasharray="2 4" strokeWidth="0.5" />
            </svg>
            <div ref={writerHostRef} className="relative z-10 h-full w-full cursor-crosshair" />
          </div>

          {subTab === 'animate' ? (
            <>
              <div className="flex flex-wrap items-center justify-center gap-1.5 text-[11px]">
                <button
                  type="button"
                  onClick={() => {
                    setIsLooping(false);
                    void writerRef.current?.animateCharacter();
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-[#C83E37] px-2.5 py-1 font-semibold text-white hover:bg-[#b0342e]"
                >
                  <Play className="h-3 w-3" />
                  <span>{ts.play}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setIsLooping((prev) => !prev)}
                  className={`inline-flex items-center gap-1 rounded-lg border px-2.5 py-1 font-semibold transition ${
                    isLooping
                      ? 'border-emerald-600 bg-emerald-600 text-white'
                      : 'border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                  }`}
                >
                  {isLooping ? <Square className="h-3 w-3 fill-current" /> : <Repeat className="h-3 w-3" />}
                  <span>{isLooping ? ts.stopLoop : ts.loop}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setSlowSpeed((prev) => !prev)}
                  className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 font-semibold text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                >
                  {slowSpeed ? ts.speedSlow : ts.speedNormal}
                </button>

                <button
                  type="button"
                  onClick={() => setShowOutline((prev) => !prev)}
                  className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 font-semibold text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
                >
                  {showOutline ? <Eye className="h-3 w-3" /> : <EyeOff className="h-3 w-3" />}
                  <span>{showOutline ? ts.outlineOn : ts.outlineOff}</span>
                </button>
              </div>
              {hasRadical && (
                <p className="text-[10px] font-medium text-emerald-700 dark:text-emerald-400">
                  ● {ts.radicalLegend}
                </p>
              )}
            </>
          ) : (
            /* Practice Quiz Controls */
            <div className="w-full space-y-2 text-center">
              <div className="flex items-center justify-between gap-2 text-[11px] font-semibold text-stone-600 dark:text-stone-300">
                <span>{ts.quizProgress(quizCompletedStrokes, totalStrokes)}</span>
                <span className={quizMistakes > 0 ? 'text-rose-600 dark:text-rose-400' : ''}>
                  {ts.quizMistakes(quizMistakes)}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    if (writerRef.current) {
                      startQuizOnWriter(writerRef.current);
                    }
                  }}
                  className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-stone-50 px-2 py-0.5 text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                >
                  <RotateCcw className="h-3 w-3" />
                  <span>{ts.quizReset}</span>
                </button>
              </div>

              {quizDone ? (
                <div className="flex items-center justify-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-xs font-semibold text-emerald-800 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300">
                  <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  <span>{ts.quizCompleted(quizMistakes)}</span>
                </div>
              ) : (
                <p className="text-[11px] text-stone-500 dark:text-stone-400">{ts.quizHint}</p>
              )}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

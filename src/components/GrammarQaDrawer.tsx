import { useEffect, useState, type FormEvent } from 'react';
import {
  AlertTriangle,
  BookOpen,
  Loader2,
  Mic,
  Send,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import { getT } from '../i18n/translations';
import { askGrammarTutor } from '../services/geminiGenerators';
import type { GrammarQaResponse, TtsRate, TutorSettings } from '../types/tutor';

interface GrammarQaDrawerProps {
  isOpen: boolean;
  settings: TutorSettings;
  ttsRate: TtsRate;
  onSpeakText: (text: string, rate?: TtsRate) => void;
  onPracticeInShadowing: (hanzi: string, pinyin?: string, vi?: string) => void;
  onOpenSettings: () => void;
  onClose: () => void;
}

export function GrammarQaDrawer({
  isOpen,
  settings,
  ttsRate,
  onSpeakText,
  onPracticeInShadowing,
  onOpenSettings,
  onClose,
}: GrammarQaDrawerProps) {
  const uiLanguage = settings.uiLanguage;
  const tg = getT(uiLanguage).grammarQa;

  const [question, setQuestion] = useState('');
  const [history, setHistory] = useState<{ q: string; a: GrammarQaResponse }[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const submitQuestion = async (rawQ: string) => {
    const cleanQ = rawQ.trim();
    if (!cleanQ) return;
    setError(null);

    if (!settings.apiKey.trim()) {
      setError(tg.needKey);
      onOpenSettings();
      return;
    }

    setIsLoading(true);
    try {
      const answer = await askGrammarTutor({
        apiKey: settings.apiKey,
        model: settings.model,
        question: cleanQ,
        uiLanguage,
      });
      setHistory((prev) => [{ q: cleanQ, a: answer }, ...prev]);
      setQuestion('');
    } catch (err) {
      setError(err instanceof Error ? err.message : tg.error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    void submitQuestion(question);
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={tg.dialogAria}
      className="fixed inset-0 z-50 flex justify-end bg-stone-950/50 backdrop-blur-xs"
      onClick={onClose}
    >
      <div
        className="flex h-full w-full max-w-lg flex-col border-l border-stone-200 bg-white pt-safe pb-safe shadow-2xl dark:border-stone-800 dark:bg-[#161B24]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 border-b border-stone-100 px-5 py-4 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-600/10 text-emerald-700 dark:text-emerald-400">
              <BookOpen className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-base font-bold text-stone-900 dark:text-stone-100">
                {tg.title}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">{tg.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={tg.closeAria}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Input Form */}
        <form onSubmit={handleSubmit} className="border-b border-stone-100 p-4 dark:border-stone-800">
          <div className="flex gap-2">
            <input
              type="text"
              value={question}
              onChange={(e) => setQuestion(e.target.value)}
              placeholder={tg.inputPlaceholder}
              className="min-w-0 flex-1 rounded-xl border border-stone-300 bg-stone-50 px-3.5 py-2.5 text-sm text-stone-900 outline-none focus:border-emerald-600 focus:bg-white dark:border-stone-700 dark:bg-stone-900 dark:text-stone-100"
            />
            <button
              type="submit"
              disabled={isLoading || !question.trim()}
              className="inline-flex items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              {isLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" />
              )}
            </button>
          </div>

          <div className="mt-2.5 flex flex-wrap gap-1.5">
            {tg.sampleQuestions.map((sample, idx) => (
              <button
                key={idx}
                type="button"
                disabled={isLoading}
                onClick={() => void submitQuestion(sample)}
                className="rounded-lg border border-stone-200 bg-stone-50 px-2 py-1 text-left text-[11px] font-medium text-stone-600 hover:border-emerald-400 hover:bg-emerald-50 hover:text-emerald-800 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300"
              >
                {sample}
              </button>
            ))}
          </div>

          {error && <p className="mt-2 text-xs text-rose-600 dark:text-rose-400">{error}</p>}
        </form>

        {/* Answer Feed */}
        <div className="flex-1 space-y-4 overflow-y-auto bg-[#FAF8F5] p-4 dark:bg-[#0E1117]">
          {history.length === 0 ? (
            <div className="flex h-full flex-col items-center justify-center text-center">
              <Sparkles className="h-10 w-10 text-emerald-600/70" />
              <p className="mt-3 text-sm font-bold text-stone-800 dark:text-stone-200">
                {tg.emptyTitle}
              </p>
              <p className="mt-1 max-w-xs text-xs text-stone-500 dark:text-stone-400">
                {tg.emptyDesc}
              </p>
            </div>
          ) : (
            history.map((item, idx) => (
              <article
                key={idx}
                className="space-y-3 rounded-2xl border border-stone-200 bg-white p-4 shadow-xs animate-fade-in dark:border-stone-800 dark:bg-[#161B24]"
              >
                <p className="text-xs font-semibold text-stone-400">
                  {tg.youAsked} {item.q}
                </p>
                <h3 className="text-base font-bold text-emerald-800 dark:text-emerald-300">
                  {item.a.titleVi}
                </h3>
                {item.a.formula && (
                  <div className="rounded-lg bg-emerald-50 px-3 py-2 font-hanzi text-sm font-bold text-emerald-900 dark:bg-emerald-950/50 dark:text-emerald-200">
                    {tg.formulaLabel} {item.a.formula}
                  </div>
                )}
                <p className="text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                  {item.a.summaryVi}
                </p>

                {item.a.commonMistakeVi && (
                  <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/35 dark:text-amber-200">
                    <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
                    <span>
                      <strong>{tg.commonMistakeLabel}</strong> {item.a.commonMistakeVi}
                    </span>
                  </div>
                )}

                <div className="space-y-2">
                  {item.a.examples.map((ex, eIdx) => (
                    <div
                      key={eIdx}
                      className="flex items-start justify-between gap-2 rounded-xl border border-stone-200/80 bg-[#FAF8F5] p-3 dark:border-stone-800 dark:bg-stone-800/50"
                    >
                      <div>
                        <p className="font-hanzi text-base font-semibold text-stone-900 dark:text-stone-100">
                          {ex.zh}
                        </p>
                        <p className="text-xs text-stone-500 dark:text-stone-400">{ex.pinyin}</p>
                        <p className="text-xs text-stone-700 dark:text-stone-300">{ex.vi}</p>
                      </div>
                      <div className="flex shrink-0 gap-1">
                        <button
                          type="button"
                          onClick={() => onSpeakText(ex.zh, ttsRate)}
                          title={tg.listenExampleTitle}
                          className="rounded-lg border border-stone-200 bg-white p-1.5 text-emerald-700 hover:bg-emerald-50 dark:border-stone-700 dark:bg-stone-900 dark:text-emerald-400"
                        >
                          <Volume2 className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            onPracticeInShadowing(ex.zh, ex.pinyin, ex.vi);
                            onClose();
                          }}
                          title={tg.shadowExampleTitle}
                          className="rounded-lg border border-stone-200 bg-white p-1.5 text-[#C83E37] hover:bg-rose-50 dark:border-stone-700 dark:bg-stone-900 dark:text-rose-400"
                        >
                          <Mic className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </article>
            ))
          )}
        </div>
      </div>
    </div>
  );
}

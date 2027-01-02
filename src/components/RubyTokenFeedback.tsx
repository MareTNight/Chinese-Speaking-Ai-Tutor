import { useEffect, useState } from 'react';
import { AlertTriangle, CheckCircle2, Volume2, X } from 'lucide-react';
import { getT } from '../i18n/translations';
import type { PronunciationToken, TtsRate, UiLanguage } from '../types/tutor';
import { isToneSandhiApplied } from '../utils/pinyinAnalyzer';

interface RubyTokenFeedbackProps {
  tokens: PronunciationToken[];
  uiLanguage?: UiLanguage;
  onSpeakChar?: (hanzi: string, rate?: TtsRate) => void;
}

export function RubyTokenFeedback({
  tokens,
  uiLanguage = 'vi',
  onSpeakChar,
}: RubyTokenFeedbackProps) {
  const [selectedIndex, setSelectedIndex] = useState<number | null>(null);
  const t = getT(uiLanguage);
  const te = t.evaluation;

  useEffect(() => {
    const firstErrorIndex = tokens.findIndex((tok) => !tok.is_correct);
    setSelectedIndex(firstErrorIndex >= 0 ? firstErrorIndex : null);
  }, [tokens]);

  if (tokens.length === 0) {
    return <p className="text-sm italic text-stone-500">{te.rubyEmpty}</p>;
  }

  const errorCount = tokens.filter((tok) => !tok.is_correct).length;
  const selectedToken = selectedIndex !== null ? tokens[selectedIndex] : null;
  const selectedIsSandhi =
    selectedIndex !== null &&
    selectedToken !== null &&
    selectedToken.is_correct &&
    isToneSandhiApplied(tokens, selectedIndex, selectedToken.heard_pinyin);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400">
          {te.rubyTitle}
        </p>
        <div className="flex items-center gap-2 text-xs">
          {errorCount === 0 ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 font-medium text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
              <CheckCircle2 className="h-3.5 w-3.5" />
              {te.rubyAllGood(tokens.length)}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-2.5 py-0.5 font-medium text-[#C83E37] dark:bg-rose-950/50 dark:text-rose-300">
              <AlertTriangle className="h-3.5 w-3.5" />
              {te.rubyErrors(errorCount, tokens.length)}
            </span>
          )}
        </div>
      </div>

      {/* Ruby Token Strip */}
      <div className="flex flex-wrap items-end gap-x-1.5 gap-y-3 rounded-xl border border-stone-200/80 bg-[#FAF8F5] px-3 py-4 sm:gap-x-2 sm:gap-y-4 sm:px-4 sm:py-5 dark:border-stone-800 dark:bg-stone-900/70">
        {tokens.map((token, idx) => {
          const isError = !token.is_correct;
          const isSelected = selectedIndex === idx;

          return (
            <button
              key={`${token.hanzi}-${idx}`}
              type="button"
              onClick={() => setSelectedIndex(isSelected ? null : idx)}
              aria-expanded={isSelected}
              className={`group relative min-h-[48px] min-w-[42px] rounded-xl px-2 py-1.5 transition-all focus:outline-none focus:ring-2 active:scale-95 ${
                isError
                  ? isSelected
                    ? 'bg-rose-100 text-[#B42318] ring-2 ring-[#C83E37] shadow-xs dark:bg-rose-950/75 dark:text-rose-200 dark:ring-rose-500'
                    : 'bg-rose-50/90 text-[#C83E37] hover:bg-rose-100 focus:ring-[#C83E37]/40 dark:bg-rose-950/45 dark:text-rose-300'
                  : isSelected
                    ? 'bg-emerald-50 text-emerald-800 ring-2 ring-emerald-500/40 dark:bg-emerald-950/50 dark:text-emerald-200'
                    : 'text-stone-800 hover:bg-stone-200/60 focus:ring-stone-300 dark:text-stone-100 dark:hover:bg-stone-800'
              }`}
            >
              <ruby className="chinese-ruby block text-center">
                <span
                  className={`font-hanzi text-2xl font-semibold leading-snug sm:text-3xl ${
                    isError
                      ? 'underline decoration-[#C83E37]/70 decoration-wavy underline-offset-4 dark:decoration-rose-400'
                      : ''
                  }`}
                >
                  {token.hanzi}
                </span>
                <rt
                  className={`mb-0.5 ${
                    isError
                      ? 'font-semibold text-[#C83E37] dark:text-rose-300'
                      : 'text-stone-500 dark:text-stone-400'
                  }`}
                >
                  {token.expected_pinyin}
                </rt>
              </ruby>
              {isError && (
                <span
                  aria-hidden="true"
                  className="mx-auto mt-1 block h-1.5 w-1.5 rounded-full bg-[#C83E37] dark:bg-rose-400"
                />
              )}
            </button>
          );
        })}
      </div>

      {/* Interactive Tooltip / Detail Card */}
      {selectedToken && (
        <div
          role="region"
          aria-label={te.rubyDetailAria}
          className={`rounded-xl border p-4 transition-all animate-fade-in ${
            selectedToken.is_correct
              ? 'border-emerald-200 bg-emerald-50/60 dark:border-emerald-800/50 dark:bg-emerald-950/30'
              : 'border-rose-200 bg-rose-50/70 dark:border-rose-800/50 dark:bg-rose-950/30'
          }`}
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-center gap-3">
              <div
                className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-xl font-hanzi text-2xl font-bold ${
                  selectedToken.is_correct
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                    : 'bg-rose-100 text-[#C83E37] dark:bg-rose-900/60 dark:text-rose-200'
                }`}
              >
                {selectedToken.hanzi}
              </div>

              <div className="space-y-1">
                <div className="flex flex-wrap items-center gap-2">
                  <span
                    className={`rounded-md px-2 py-0.5 text-xs font-semibold ${
                      selectedToken.is_correct
                        ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/70 dark:text-emerald-200'
                        : 'bg-[#C83E37] text-white'
                    }`}
                  >
                    {t.errorTypes[selectedToken.error_type]}
                  </span>
                  {selectedIsSandhi && (
                    <span className="rounded-md bg-teal-100 px-2 py-0.5 text-xs font-semibold text-teal-800 dark:bg-teal-900/60 dark:text-teal-200">
                      {te.validSandhiBadge}
                    </span>
                  )}
                  {onSpeakChar && (
                    <button
                      type="button"
                      onClick={() => onSpeakChar(selectedToken.hanzi, 0.7)}
                      className="inline-flex items-center gap-1 rounded-md border border-stone-200 bg-white px-2 py-0.5 text-xs font-medium text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-900 dark:text-stone-200"
                    >
                      <Volume2 className="h-3.5 w-3.5 text-[#C83E37] dark:text-rose-400" />
                      <span>{te.listenSyllable}</span>
                    </button>
                  )}
                </div>

                <p className="text-sm text-stone-800 dark:text-stone-200">
                  <span className="font-medium text-stone-500 dark:text-stone-400">
                    {te.youSaid}{' '}
                  </span>
                  <span
                    className={`font-semibold ${
                      selectedToken.is_correct
                        ? 'text-emerald-700 dark:text-emerald-300'
                        : 'text-[#C83E37] dark:text-rose-300'
                    }`}
                  >
                    {selectedToken.heard_pinyin || te.unclear}
                  </span>
                  <span className="mx-2 text-stone-400">→</span>
                  <span className="font-medium text-stone-500 dark:text-stone-400">
                    {te.standard}{' '}
                  </span>
                  <span className="font-semibold text-emerald-700 dark:text-emerald-300">
                    {selectedToken.expected_pinyin}
                  </span>
                </p>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setSelectedIndex(null)}
              aria-label={te.closeDetailAria}
              className="rounded-lg p-1 text-stone-400 hover:bg-white/70 hover:text-stone-700 dark:hover:bg-stone-800 dark:hover:text-stone-200"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          {selectedToken.tip_vi && (
            <div className="mt-3 rounded-lg bg-white/90 px-3.5 py-2.5 text-sm leading-relaxed text-stone-700 shadow-2xs dark:bg-stone-900/80 dark:text-stone-200">
              <span className="font-semibold text-stone-900 dark:text-stone-100">
                {te.mouthTipLabel}{' '}
              </span>
              {selectedToken.tip_vi}
            </div>
          )}
        </div>
      )}
    </div>
  );
}

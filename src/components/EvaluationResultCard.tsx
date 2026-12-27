import { CheckCircle2, MessageCircleHeart, Sparkles, Volume2 } from 'lucide-react';
import { getT } from '../i18n/translations';
import type { TtsRate, TutorEvaluationResult, UiLanguage } from '../types/tutor';
import { AudioCompareBar } from './AudioCompareBar';
import { RubyTokenFeedback } from './RubyTokenFeedback';

interface EvaluationResultCardProps {
  result: TutorEvaluationResult;
  referenceText: string;
  userAudioUrl: string | null;
  ttsRate: TtsRate;
  uiLanguage?: UiLanguage;
  isTtsLoading?: boolean;
  isTtsSpeaking: boolean;
  ttsActiveText: string | null;
  ttsVoiceWarning: string | null;
  onChangeTtsRate: (rate: TtsRate) => void;
  onSpeakText: (text: string, rate?: TtsRate) => void;
  onStopTts: () => void;
  isSavedToNotebook: boolean;
  onSaveToNotebook: () => void;
  hideAiReply?: boolean;
}

export function EvaluationResultCard({
  result,
  referenceText,
  userAudioUrl,
  ttsRate,
  uiLanguage = 'vi',
  isTtsLoading = false,
  isTtsSpeaking,
  ttsActiveText,
  ttsVoiceWarning,
  onChangeTtsRate,
  onSpeakText,
  onStopTts,
  isSavedToNotebook,
  onSaveToNotebook,
  hideAiReply = false,
}: EvaluationResultCardProps) {
  const te = getT(uiLanguage).evaluation;

  const badge =
    result.overall_score >= 85
      ? {
          label: te.scoreGreat,
          ringClass: 'border-emerald-500',
          textClass: 'text-emerald-700 dark:text-emerald-300',
          bgClass: 'bg-emerald-50 dark:bg-emerald-950/45',
        }
      : result.overall_score >= 65
        ? {
            label: te.scoreGood,
            ringClass: 'border-amber-500',
            textClass: 'text-amber-700 dark:text-amber-300',
            bgClass: 'bg-amber-50 dark:bg-amber-950/45',
          }
        : {
            label: te.scorePractice,
            ringClass: 'border-[#C83E37] dark:border-rose-500',
            textClass: 'text-[#C83E37] dark:text-rose-300',
            bgClass: 'bg-rose-50 dark:bg-rose-950/45',
          };

  const hasPronunciationErrors = result.tokens.some((token) => !token.is_correct);
  const { grammar_feedback: grammar, ai_reply: reply } = result;
  const normalizeZhCompare = (text: string) =>
    text.replace(/[\s，。？！、,.?!;；:：""''「」『』()（）]/g, '').trim();
  const hasDistinctNative =
    Boolean(grammar.native_zh.trim()) &&
    normalizeZhCompare(grammar.native_zh) !== normalizeZhCompare(grammar.corrected_zh);
  const showCorrectedCard = Boolean(grammar.corrected_zh.trim()) && (grammar.has_error || !hasDistinctNative);
  const effectiveReference =
    referenceText.trim() ||
    grammar.corrected_zh ||
    result.tokens.map((t) => t.hanzi).join('');

  return (
    <section className="space-y-5 rounded-2xl border border-stone-200 bg-white p-5 shadow-xs animate-fade-in sm:p-6 dark:border-stone-800 dark:bg-[#161B24]">
      {/* Header & Overall Score */}
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-stone-100 pb-4 dark:border-stone-800">
        <div className="flex items-center gap-4">
          <div
            className={`flex h-16 w-16 shrink-0 flex-col items-center justify-center rounded-2xl border-2 ${badge.ringClass} ${badge.bgClass}`}
          >
            <span className={`text-2xl font-bold leading-none ${badge.textClass}`}>
              {result.overall_score}
            </span>
            <span className="mt-0.5 text-[10px] font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
              / 100
            </span>
          </div>
          <div>
            <span
              className={`inline-block rounded-full px-2.5 py-0.5 text-xs font-semibold ${badge.bgClass} ${badge.textClass}`}
            >
              {badge.label}
            </span>
            <h3 className="mt-1 text-base font-bold text-stone-900 dark:text-stone-100">
              {te.resultTitle}
            </h3>
          </div>
        </div>
      </div>

      {/* Ruby Token Breakdown */}
      <RubyTokenFeedback
        tokens={result.tokens}
        uiLanguage={uiLanguage}
        onSpeakChar={onSpeakText}
      />

      {/* Audio Comparison & Save to Review Notebook */}
      <AudioCompareBar
        userAudioUrl={userAudioUrl}
        referenceText={effectiveReference}
        ttsRate={ttsRate}
        uiLanguage={uiLanguage}
        isTtsLoading={isTtsLoading}
        isTtsSpeaking={isTtsSpeaking}
        ttsActiveText={ttsActiveText}
        ttsVoiceWarning={ttsVoiceWarning}
        onChangeTtsRate={onChangeTtsRate}
        onSpeakReference={onSpeakText}
        onStopTts={onStopTts}
        hasPronunciationErrors={hasPronunciationErrors}
        isSavedToNotebook={isSavedToNotebook}
        onSaveToNotebook={onSaveToNotebook}
      />

      {/* Grammar & Native Expression Card */}
      {(grammar.has_error || grammar.native_zh || grammar.explanation_vi) && (
        <div
          className={`rounded-xl border p-4 ${
            grammar.has_error
              ? 'border-amber-200 bg-amber-50/50 dark:border-amber-800/50 dark:bg-amber-950/25'
              : 'border-stone-200 bg-stone-50/60 dark:border-stone-800 dark:bg-stone-800/40'
          }`}
        >
          <div className="mb-2.5 flex items-center gap-2">
            {grammar.has_error ? (
              <Sparkles className="h-4 w-4 text-amber-600 dark:text-amber-400" />
            ) : (
              <CheckCircle2 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
            )}
            <h4 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {grammar.has_error ? te.grammarErrorTitle : te.grammarOkTitle}
            </h4>
          </div>

          <div className="space-y-3 text-sm">
            {showCorrectedCard && (
              <div className="rounded-lg bg-white p-3 shadow-2xs dark:bg-stone-900/90">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span
                      className={`text-xs font-semibold uppercase tracking-wide ${
                        hasDistinctNative
                          ? 'text-amber-700 dark:text-amber-300'
                          : 'text-emerald-700 dark:text-emerald-300'
                      }`}
                    >
                      {hasDistinctNative ? te.correctedLabel : te.combinedAccurateLabel}
                    </span>
                    <p className="mt-0.5 font-hanzi text-lg font-medium text-stone-900 dark:text-stone-100">
                      {grammar.corrected_zh}
                    </p>
                    {grammar.corrected_pinyin && (
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {grammar.corrected_pinyin}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakText(grammar.corrected_zh, ttsRate)}
                    aria-label={te.listenCorrectedAria}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {hasDistinctNative && (
              <div className="rounded-lg bg-white p-3 shadow-2xs dark:bg-stone-900/90">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-xs font-semibold uppercase tracking-wide text-emerald-700 dark:text-emerald-300">
                      {te.nativeLabel}
                    </span>
                    <p className="mt-0.5 font-hanzi text-lg font-medium text-stone-900 dark:text-stone-100">
                      {grammar.native_zh}
                    </p>
                    {grammar.native_pinyin && (
                      <p className="text-xs text-stone-500 dark:text-stone-400">
                        {grammar.native_pinyin}
                      </p>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => onSpeakText(grammar.native_zh, ttsRate)}
                    aria-label={te.listenNativeAria}
                    className="rounded-lg border border-stone-200 p-1.5 text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:text-stone-300"
                  >
                    <Volume2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {grammar.explanation_vi && (
              <p className="leading-relaxed text-stone-700 dark:text-stone-300">
                {grammar.explanation_vi}
              </p>
            )}
          </div>
        </div>
      )}

      {/* AI Tutor Reply */}
      {!hideAiReply && (reply.zh || reply.vi) && (
        <div className="rounded-xl border border-[#C83E37]/20 bg-[#C83E37]/[0.04] p-4 dark:border-rose-800/40 dark:bg-rose-950/25">
          <div className="flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-[#C83E37] dark:text-rose-300">
                <MessageCircleHeart className="h-4 w-4" />
                <span>{te.aiReplyTitle}</span>
              </div>
              {reply.zh && (
                <p className="font-hanzi text-lg font-semibold text-stone-900 dark:text-stone-100">
                  {reply.zh}
                </p>
              )}
              {reply.pinyin && (
                <p className="text-sm text-stone-500 dark:text-stone-400">{reply.pinyin}</p>
              )}
              {reply.vi && (
                <p className="text-sm text-stone-700 dark:text-stone-300">{reply.vi}</p>
              )}
            </div>

            {reply.zh && (
              <button
                type="button"
                onClick={() => onSpeakText(reply.zh, ttsRate)}
                aria-label={te.listenAiReplyAria}
                className="shrink-0 rounded-lg border border-[#C83E37]/20 bg-white p-2 text-[#C83E37] transition hover:bg-[#C83E37]/10 dark:border-rose-800/50 dark:bg-stone-900 dark:text-rose-300"
              >
                <Volume2 className="h-4 w-4" />
              </button>
            )}
          </div>
        </div>
      )}
    </section>
  );
}

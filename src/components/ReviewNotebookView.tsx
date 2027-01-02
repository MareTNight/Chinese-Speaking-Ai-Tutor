import { useEffect, useMemo, useState } from 'react';
import { BookMarked, BookOpen, Mic, PenTool, Trash2, Volume2, X } from 'lucide-react';
import { getT } from '../i18n/translations';
import type {
  ReviewNoteItem,
  SavedVocabItem,
  SrsMasteryLevel,
  TokenErrorType,
  TtsRate,
  UiLanguage,
} from '../types/tutor';
import { getToneColorClass } from '../utils/cedictFallback';
import { HanziStrokeViewer } from './HanziStrokeViewer';

interface ReviewNotebookViewProps {
  notes: ReviewNoteItem[];
  savedVocab: SavedVocabItem[];
  uiLanguage?: UiLanguage;
  ttsRate: TtsRate;
  onChangeTtsRate: (rate: TtsRate) => void;
  onSpeakText: (text: string, rate?: TtsRate) => void;
  onPracticeInShadowing: (hanzi: string, pinyin?: string, vi?: string) => void;
  onRemoveNote: (id: string) => void;
  onClearAll: () => void;
  onRemoveVocab: (id: string) => void;
}

export function ReviewNotebookView({
  notes,
  savedVocab,
  uiLanguage = 'vi',
  ttsRate,
  onChangeTtsRate,
  onSpeakText,
  onPracticeInShadowing,
  onRemoveNote,
  onClearAll,
  onRemoveVocab,
}: ReviewNotebookViewProps) {
  const [subTab, setSubTab] = useState<'sentences' | 'vocab'>('sentences');
  const [errorFilter, setErrorFilter] = useState<TokenErrorType | 'all'>('all');
  const [strokeModalWord, setStrokeModalWord] = useState<string | null>(null);

  useEffect(() => {
    if (!strokeModalWord) return;
    const handleEsc = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setStrokeModalWord(null);
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [strokeModalWord]);

  const t = getT(uiLanguage);
  const tn = t.notebook;

  const masteryBadge: Record<SrsMasteryLevel, { label: string; cls: string }> = {
    new: {
      label: tn.masteryNew,
      cls: 'bg-rose-50 text-[#C83E37] dark:bg-rose-950/60 dark:text-rose-300',
    },
    learning: {
      label: tn.masteryLearning,
      cls: 'bg-amber-50 text-amber-700 dark:bg-amber-950/60 dark:text-amber-300',
    },
    mastered: {
      label: tn.masteryMastered,
      cls: 'bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300',
    },
  };

  const errorFilters: { id: TokenErrorType | 'all'; label: string }[] = [
    { id: 'all', label: tn.filterAll },
    { id: 'tone', label: tn.filterTone },
    { id: 'initial', label: tn.filterInitial },
    { id: 'final', label: tn.filterFinal },
    { id: 'missing', label: tn.filterMissing },
  ];

  const filteredNotes = useMemo(() => {
    if (errorFilter === 'all') return notes;
    return notes.filter((n) => n.errorTokens.some((tok) => tok.error_type === errorFilter));
  }, [errorFilter, notes]);

  return (
    <section className="space-y-4">
      {/* Top Bar with Smart SRS + Vocab Switcher */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-stone-200 bg-white px-5 py-4 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
        <div className="flex flex-wrap items-center gap-3">
          <div className="inline-flex rounded-xl border border-stone-200 bg-stone-50 p-1 text-xs dark:border-stone-700 dark:bg-stone-800">
            <button
              type="button"
              onClick={() => setSubTab('sentences')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                subTab === 'sentences'
                  ? 'bg-[#C83E37] text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
              }`}
            >
              <BookMarked className="h-3.5 w-3.5" />
              <span>{tn.tabSentences(notes.length)}</span>
            </button>
            <button
              type="button"
              onClick={() => setSubTab('vocab')}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 font-semibold transition ${
                subTab === 'vocab'
                  ? 'bg-emerald-600 text-white shadow-xs'
                  : 'text-stone-600 hover:text-stone-900 dark:text-stone-300'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>{tn.tabVocab(savedVocab.length)}</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <div className="inline-flex items-center rounded-lg border border-stone-200 bg-stone-50 p-0.5 text-xs dark:border-stone-700 dark:bg-stone-800">
            {([0.7, 1.0] as TtsRate[]).map((speed) => (
              <button
                key={speed}
                type="button"
                onClick={() => onChangeTtsRate(speed)}
                className={`rounded-md px-2 py-1 font-semibold transition ${
                  ttsRate === speed
                    ? 'bg-emerald-100 text-emerald-800 dark:bg-emerald-900/60 dark:text-emerald-200'
                    : 'text-stone-500 hover:bg-white dark:text-stone-400'
                }`}
              >
                {speed.toFixed(1)}x
              </button>
            ))}
          </div>

          {subTab === 'sentences' && notes.length > 0 && (
            <button
              type="button"
              onClick={onClearAll}
              className="inline-flex items-center gap-1 rounded-lg border border-rose-200 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:bg-rose-100 dark:border-rose-800/60 dark:bg-rose-950/40 dark:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>{tn.clearAll}</span>
            </button>
          )}
        </div>
      </div>

      {subTab === 'sentences' ? (
        notes.length === 0 ? (
          <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center dark:border-stone-700 dark:bg-[#161B24]">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C83E37]/10 text-[#C83E37] dark:bg-rose-500/20 dark:text-rose-300">
              <BookMarked className="h-7 w-7" />
            </div>
            <h2 className="mt-4 text-lg font-bold text-stone-900 dark:text-stone-100">
              {tn.emptySentencesTitle}
            </h2>
            <p className="mt-1.5 max-w-md text-sm text-stone-500 dark:text-stone-400">
              {tn.emptySentencesDesc}
            </p>
          </div>
        ) : (
          <>
            {/* Error Type Filters */}
            <div className="flex flex-wrap items-center gap-1.5">
              {errorFilters.map((f) => (
                <button
                  key={f.id}
                  type="button"
                  onClick={() => setErrorFilter(f.id)}
                  className={`rounded-lg border px-3 py-1 text-xs font-semibold transition ${
                    errorFilter === f.id
                      ? 'border-[#C83E37] bg-[#C83E37] text-white'
                      : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-50 dark:border-stone-800 dark:bg-[#161B24] dark:text-stone-300'
                  }`}
                >
                  {f.label}
                </button>
              ))}
            </div>

            {filteredNotes.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center text-sm text-stone-500 dark:border-stone-700 dark:bg-[#161B24] dark:text-stone-400">
                {tn.noFilterMatches}
              </div>
            ) : (
              <div className="grid gap-4 md:grid-cols-2">
                {filteredNotes.map((note) => {
                  const mastery = masteryBadge[note.masteryLevel ?? 'new'];
                  const reviewCount = note.reviewCount ?? 0;

                  return (
                    <article
                      key={note.id}
                      className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-5 shadow-xs dark:border-stone-800 dark:bg-[#161B24]"
                    >
                      <div>
                        <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span
                              className={`rounded-full px-2.5 py-0.5 font-semibold ${mastery.cls}`}
                            >
                              {mastery.label}
                            </span>
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 font-medium text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                              {tn.reviewedCount(reviewCount)}
                            </span>
                            <span className="rounded-full bg-stone-100 px-2 py-0.5 font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
                              {note.overallScore}/100
                            </span>
                          </div>
                          <span className="text-[11px] text-stone-400">
                            {note.sourceMode === 'shadowing'
                              ? tn.sourceShadowing
                              : note.sourceMode === 'companion'
                                ? tn.sourceCompanion
                                : note.sourceMode === 'listening'
                                  ? tn.sourceListening
                                  : tn.sourceRoleplay}
                          </span>
                        </div>

                        <p className="mt-3 font-hanzi text-xl font-bold text-stone-900 dark:text-stone-100">
                          {note.hanzi}
                        </p>
                        {note.pinyin && (
                          <p className="mt-0.5 text-sm font-medium text-stone-500 dark:text-stone-400">
                            {note.pinyin}
                          </p>
                        )}
                        {note.vi && (
                          <p className="mt-1 text-xs text-stone-600 dark:text-stone-300">
                            {note.vi}
                          </p>
                        )}

                        {note.errorTokens.length > 0 && (
                          <div className="mt-3 space-y-1.5 rounded-xl border border-rose-100 bg-rose-50/50 p-3 dark:border-rose-900/50 dark:bg-rose-950/30">
                            <p className="text-[11px] font-semibold uppercase tracking-wide text-[#C83E37] dark:text-rose-300">
                              {tn.errorsHeader(note.errorTokens.length)}
                            </p>
                            <ul className="space-y-1 text-xs text-stone-700 dark:text-stone-300">
                              {note.errorTokens.map((tok, i) => (
                                <li key={`${tok.hanzi}-${i}`} className="leading-relaxed">
                                  <span className="font-hanzi text-sm font-bold text-[#C83E37] dark:text-rose-300">
                                    {tok.hanzi}
                                  </span>{' '}
                                  <span className="text-stone-500 dark:text-stone-400">
                                    ({tok.heard_pinyin} →{' '}
                                    <strong className="text-emerald-700 dark:text-emerald-300">
                                      {tok.expected_pinyin}
                                    </strong>
                                    )
                                  </span>
                                  {tok.tip_vi && (
                                    <span className="block text-stone-600 dark:text-stone-300">
                                      • {tok.tip_vi}
                                    </span>
                                  )}
                                </li>
                              ))}
                            </ul>
                          </div>
                        )}
                      </div>

                      <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-3 dark:border-stone-800">
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onSpeakText(note.hanzi, ttsRate)}
                            className="inline-flex items-center gap-1.5 rounded-lg border border-stone-200 bg-stone-50 px-3 py-1.5 text-xs font-semibold text-stone-700 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                          >
                            <Volume2 className="h-3.5 w-3.5 text-emerald-700 dark:text-emerald-400" />
                            <span>
                              {t.common.listen} ({ttsRate.toFixed(1)}x)
                            </span>
                          </button>
                          <button
                            type="button"
                            onClick={() => onRemoveNote(note.id)}
                            aria-label={tn.removeNoteAria}
                            className="rounded-lg border border-stone-200 p-1.5 text-stone-400 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600 dark:border-stone-700 dark:hover:bg-rose-950/50"
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => onPracticeInShadowing(note.hanzi, note.pinyin, note.vi)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#C83E37] px-3 py-1.5 text-xs font-semibold text-white shadow-2xs transition hover:bg-[#b0342e]"
                        >
                          <Mic className="h-3.5 w-3.5" />
                          <span>{tn.practiceNow}</span>
                        </button>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </>
        )
      ) : savedVocab.length === 0 ? (
        <div className="flex min-h-[300px] flex-col items-center justify-center rounded-2xl border border-dashed border-stone-300 bg-white p-8 text-center dark:border-stone-700 dark:bg-[#161B24]">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-emerald-50 text-emerald-700 dark:bg-emerald-950/50 dark:text-emerald-300">
            <BookOpen className="h-7 w-7" />
          </div>
          <h2 className="mt-4 text-lg font-bold text-stone-900 dark:text-stone-100">
            {tn.emptyVocabTitle}
          </h2>
          <p className="mt-1.5 max-w-md text-sm text-stone-500 dark:text-stone-400">
            {tn.emptyVocabDesc}
          </p>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {savedVocab.map((item) => {
            const syllables = item.pinyinDisplay.split(/\s+/).filter(Boolean);
            return (
              <article
                key={item.id}
                className="flex flex-col justify-between rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#161B24]"
              >
                <div>
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <div className="flex items-baseline gap-2">
                        <span className="font-hanzi text-2xl font-bold text-stone-900 dark:text-stone-100">
                          {item.simplified}
                        </span>
                        {item.traditional !== item.simplified && (
                          <span className="font-hanzi text-sm text-stone-400">
                            ({item.traditional})
                          </span>
                        )}
                      </div>
                      <p className="mt-0.5 flex flex-wrap gap-1 text-sm font-semibold">
                        {syllables.map((s, idx) => (
                          <span key={idx} className={getToneColorClass(item.tones[idx] ?? 5)}>
                            {s}
                          </span>
                        ))}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onRemoveVocab(item.id)}
                      aria-label={tn.removeVocabAria}
                      className="rounded-lg p-1.5 text-stone-400 hover:bg-rose-50 hover:text-rose-600 dark:hover:bg-rose-950/50"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>

                  {item.meaningVi && (
                    <p className="mt-2 rounded-lg bg-amber-50 px-2.5 py-1.5 text-xs font-semibold text-amber-900 dark:bg-amber-950/40 dark:text-amber-200">
                      {item.meaningVi}
                    </p>
                  )}

                  <ul className="mt-2 list-inside list-disc space-y-0.5 text-xs text-stone-600 dark:text-stone-300">
                    {item.definitionsEn.slice(0, 3).map((def, i) => (
                      <li key={i}>{def}</li>
                    ))}
                  </ul>
                </div>

                <div className="mt-3 flex flex-wrap items-center justify-between gap-1.5 border-t border-stone-100 pt-2.5 dark:border-stone-800">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => onSpeakText(item.simplified, 0.7)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-emerald-700 hover:bg-emerald-50 dark:border-stone-700 dark:bg-stone-800 dark:text-emerald-400"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                      <span>0.7x</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setStrokeModalWord(item.simplified)}
                      className="inline-flex items-center gap-1 rounded-lg border border-stone-200 bg-stone-50 px-2.5 py-1 text-xs font-semibold text-stone-700 hover:border-[#C83E37]/40 hover:bg-rose-50 hover:text-[#C83E37] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200"
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      <span>{t.stroke.btnLabel}</span>
                    </button>
                  </div>
                  <button
                    type="button"
                    onClick={() =>
                      onPracticeInShadowing(
                        item.simplified,
                        item.pinyinDisplay,
                        item.meaningVi || item.definitionsEn[0]
                      )
                    }
                    className="inline-flex items-center gap-1 rounded-lg bg-[#C83E37] px-2.5 py-1 text-xs font-semibold text-white hover:bg-[#b0342e]"
                  >
                    <Mic className="h-3.5 w-3.5" />
                    <span>{tn.practiceRead}</span>
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Stroke Order & Writing Practice Modal for Saved Vocab */}
      {strokeModalWord && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
          onClick={() => setStrokeModalWord(null)}
        >
          <div
            className="max-h-[90dvh] w-full max-w-lg overflow-y-auto rounded-t-3xl border border-stone-200 bg-white p-4 pb-safe shadow-2xl animate-fade-in sm:rounded-2xl sm:p-5 dark:border-stone-700 dark:bg-[#161B24]"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="mb-3 flex items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
              <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
                {t.stroke.modalTitle(strokeModalWord)}
              </h3>
              <button
                type="button"
                onClick={() => setStrokeModalWord(null)}
                aria-label={t.common.close}
                className="rounded-lg p-1 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <HanziStrokeViewer word={strokeModalWord} uiLanguage={uiLanguage} />
          </div>
        </div>
      )}
    </section>
  );
}

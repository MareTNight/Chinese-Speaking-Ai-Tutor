import { useEffect } from 'react';
import { BarChart3, Flame, Mic, Sparkles, Target, Trash2, Trophy, X } from 'lucide-react';
import { getT } from '../i18n/translations';
import type { PracticeStats, UiLanguage } from '../types/tutor';

interface ProgressStatsModalProps {
  isOpen: boolean;
  stats: PracticeStats;
  uiLanguage?: UiLanguage;
  savedVocabCount: number;
  reviewNotesCount: number;
  onPracticeWeakness: (weaknessDescription: string) => void;
  onResetStats: () => void;
  onClose: () => void;
}

export function ProgressStatsModal({
  isOpen,
  stats,
  uiLanguage = 'vi',
  savedVocabCount,
  reviewNotesCount,
  onPracticeWeakness,
  onResetStats,
  onClose,
}: ProgressStatsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleEsc = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleEsc);
    return () => window.removeEventListener('keydown', handleEsc);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const ts = getT(uiLanguage).stats;
  const errorMeta = [
    {
      key: 'tone' as const,
      label: ts.errorMeta.tone.label,
      barClass: 'bg-[#C83E37]',
      drillFocus: ts.errorMeta.tone.drillFocus,
    },
    {
      key: 'initial' as const,
      label: ts.errorMeta.initial.label,
      barClass: 'bg-amber-500',
      drillFocus: ts.errorMeta.initial.drillFocus,
    },
    {
      key: 'final' as const,
      label: ts.errorMeta.final.label,
      barClass: 'bg-sky-500',
      drillFocus: ts.errorMeta.final.drillFocus,
    },
    {
      key: 'missing' as const,
      label: ts.errorMeta.missing.label,
      barClass: 'bg-stone-400',
      drillFocus: ts.errorMeta.missing.drillFocus,
    },
  ];

  const avgScore =
    stats.scoreCount > 0 ? Math.round(stats.scoreSum / stats.scoreCount) : null;
  const totalErrors =
    stats.errorCounts.tone +
    stats.errorCounts.initial +
    stats.errorCounts.final +
    stats.errorCounts.missing;

  const sortedErrors = [...errorMeta].sort(
    (a, b) => stats.errorCounts[b.key] - stats.errorCounts[a.key]
  );
  const topWeakness = totalErrors > 0 ? sortedErrors[0] : errorMeta[0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="stats-modal-title"
      className="fixed inset-0 z-50 flex items-end justify-center bg-stone-950/55 p-0 backdrop-blur-xs sm:items-center sm:p-4"
      onClick={onClose}
    >
      <div
        className="max-h-[90dvh] w-full max-w-xl overflow-y-auto rounded-t-3xl border border-stone-200 bg-white p-4 pb-safe shadow-2xl animate-fade-in sm:rounded-2xl sm:p-6 dark:border-stone-700 dark:bg-[#161B24]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 border-b border-stone-100 pb-4 dark:border-stone-800">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400">
              <BarChart3 className="h-5 w-5" />
            </div>
            <div>
              <h2
                id="stats-modal-title"
                className="text-lg font-bold text-stone-900 dark:text-stone-100"
              >
                {ts.title}
              </h2>
              <p className="text-xs text-stone-500 dark:text-stone-400">{ts.subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={ts.closeAria}
            className="rounded-lg p-1.5 text-stone-400 hover:bg-stone-100 dark:hover:bg-stone-800"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* 4 Summary Tiles */}
        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
          <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-3.5 text-center dark:border-amber-800/60 dark:bg-amber-950/35">
            <Flame className="mx-auto h-5 w-5 text-amber-500" />
            <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-stone-100">
              {stats.streakDays}
            </p>
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {ts.streakLabel}
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 text-center dark:border-stone-800 dark:bg-stone-800/60">
            <Mic className="mx-auto h-5 w-5 text-[#C83E37] dark:text-rose-400" />
            <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-stone-100">
              {stats.totalTurnsSpoken}
            </p>
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {ts.turnsLabel(stats.todayCount)}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-200 bg-emerald-50/70 p-3.5 text-center dark:border-emerald-800/60 dark:bg-emerald-950/35">
            <Trophy className="mx-auto h-5 w-5 text-emerald-600 dark:text-emerald-400" />
            <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-stone-100">
              {avgScore !== null ? avgScore : '—'}
            </p>
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {ts.avgScoreLabel}
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-[#FAF8F5] p-3.5 text-center dark:border-stone-800 dark:bg-stone-800/60">
            <Target className="mx-auto h-5 w-5 text-[#7C2D50] dark:text-fuchsia-400" />
            <p className="mt-1 text-2xl font-bold text-stone-900 dark:text-stone-100">
              {stats.completedMissionsCount}
            </p>
            <p className="text-[11px] font-medium text-stone-500 dark:text-stone-400">
              {ts.missionsLabel}
            </p>
          </div>
        </div>

        {/* Pronunciation Error Taxonomy */}
        <div className="mt-5 space-y-3 rounded-2xl border border-stone-200 bg-[#FAF8F5] p-4 dark:border-stone-800 dark:bg-stone-800/50">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-stone-900 dark:text-stone-100">
              {ts.taxonomyTitle}
            </h3>
            <span className="text-xs text-stone-500 dark:text-stone-400">
              {ts.errorsRecorded(totalErrors)}
            </span>
          </div>

          <div className="space-y-2.5">
            {errorMeta.map((item) => {
              const count = stats.errorCounts[item.key];
              const pct = totalErrors > 0 ? Math.round((count / totalErrors) * 100) : 0;
              return (
                <div key={item.key} className="space-y-1">
                  <div className="flex items-center justify-between gap-2 text-xs">
                    <span className="min-w-0 font-medium text-stone-700 dark:text-stone-300">
                      {item.label}
                    </span>
                    <span className="shrink-0 whitespace-nowrap font-mono font-semibold text-stone-600 dark:text-stone-400">
                      {count} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-stone-200 dark:bg-stone-700">
                    <div
                      className={`h-full rounded-full transition-all ${item.barClass}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => {
              onPracticeWeakness(topWeakness.drillFocus);
              onClose();
            }}
            className="mt-2 flex w-full items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-[#D9483F] to-[#B5322C] px-4 py-2.5 text-xs font-bold text-white shadow-xs transition hover:brightness-105"
          >
            <Sparkles className="h-4 w-4" />
            <span>
              {ts.drillCtaPrefix} {topWeakness.label.split('(')[0].trim()}
            </span>
          </button>
        </div>

        <div className="mt-4 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-4 text-xs text-stone-500 dark:border-stone-800 dark:text-stone-400">
          <span>{ts.footerSummary(reviewNotesCount, savedVocabCount)}</span>
          <button
            type="button"
            onClick={onResetStats}
            className="inline-flex items-center gap-1 text-stone-400 hover:text-rose-600 dark:hover:text-rose-400"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span>{ts.resetStats}</span>
          </button>
        </div>
      </div>
    </div>
  );
}

import { useState } from 'react';
import {
  BookOpenCheck,
  CheckCircle2,
  Circle,
  Mic,
  Target,
  Trophy,
  Volume2,
} from 'lucide-react';
import { getT } from '../i18n/translations';
import type { RoleplayScenario, TtsRate, UiLanguage } from '../types/tutor';

interface BunpoContextCardProps {
  scenario: RoleplayScenario;
  completedMissionIndices: number[];
  ttsRate: TtsRate;
  uiLanguage?: UiLanguage;
  onSpeakText: (text: string, rate?: TtsRate) => void;
  onPracticeInShadowing: (hanzi: string, pinyin?: string, vi?: string) => void;
}

export function BunpoContextCard({
  scenario,
  completedMissionIndices,
  ttsRate,
  uiLanguage = 'vi',
  onSpeakText,
  onPracticeInShadowing,
}: BunpoContextCardProps) {
  const [activeTab, setActiveTab] = useState<'missions' | 'bunpo'>('missions');
  const tr = getT(uiLanguage).roleplay;

  const totalMissions = scenario.missions.length;
  const doneCount = scenario.missions.filter((_, idx) =>
    completedMissionIndices.includes(idx)
  ).length;
  const allCompleted = totalMissions > 0 && doneCount >= totalMissions;

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-4 shadow-xs dark:border-stone-800 dark:bg-[#161B24]">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-stone-100 pb-3 dark:border-stone-800">
        <div className="inline-flex rounded-xl bg-stone-100 p-1 text-xs dark:bg-stone-800">
          <button
            type="button"
            onClick={() => setActiveTab('missions')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition ${
              activeTab === 'missions'
                ? 'bg-white text-[#C83E37] shadow-2xs dark:bg-stone-700 dark:text-rose-300'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <Target className="h-3.5 w-3.5" />
            <span>{tr.missionsTab(doneCount, totalMissions)}</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab('bunpo')}
            className={`inline-flex items-center gap-1.5 rounded-lg px-2.5 py-1 font-semibold transition ${
              activeTab === 'bunpo'
                ? 'bg-white text-emerald-700 shadow-2xs dark:bg-stone-700 dark:text-emerald-300'
                : 'text-stone-600 dark:text-stone-300'
            }`}
          >
            <BookOpenCheck className="h-3.5 w-3.5" />
            <span>{tr.bunpoTab}</span>
          </button>
        </div>

        <span className="rounded-full bg-stone-100 px-2.5 py-0.5 text-[11px] font-semibold text-stone-600 dark:bg-stone-800 dark:text-stone-300">
          {scenario.level}
        </span>
      </div>

      {activeTab === 'missions' ? (
        <div className="mt-3.5 space-y-3">
          <p className="rounded-xl bg-[#FAF8F5] px-3.5 py-2.5 text-xs leading-relaxed text-stone-700 dark:bg-stone-800/60 dark:text-stone-300">
            <strong>{tr.contextLabel}</strong> {scenario.sceneDescriptionVi}{' '}
            <span className="text-stone-500 dark:text-stone-400">
              {tr.yourRoleLabel(scenario.userRoleVi)}
            </span>
          </p>

          <ul className="space-y-2">
            {scenario.missions.map((mission, idx) => {
              const done = completedMissionIndices.includes(idx);
              return (
                <li
                  key={idx}
                  className={`flex items-start gap-2.5 rounded-xl border px-3 py-2.5 text-xs transition ${
                    done
                      ? 'border-emerald-200 bg-emerald-50/70 text-emerald-900 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-200'
                      : 'border-stone-200/80 bg-white text-stone-700 dark:border-stone-800 dark:bg-stone-900 dark:text-stone-300'
                  }`}
                >
                  {done ? (
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-600 dark:text-emerald-400" />
                  ) : (
                    <Circle className="mt-0.5 h-4 w-4 shrink-0 text-stone-300 dark:text-stone-600" />
                  )}
                  <span
                    className={
                      done ? 'font-semibold line-through decoration-emerald-500/60' : ''
                    }
                  >
                    {mission}
                  </span>
                </li>
              );
            })}
          </ul>

          {allCompleted && (
            <div className="flex items-center gap-2 rounded-xl border border-amber-300 bg-amber-50 px-3.5 py-2.5 text-xs font-bold text-amber-900 dark:border-amber-800/60 dark:bg-amber-950/45 dark:text-amber-200">
              <Trophy className="h-4 w-4 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{tr.allMissionsDone(totalMissions)}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="mt-3.5 space-y-4">
          {/* Core Contextual Vocabulary */}
          {scenario.keyVocab.length > 0 && (
            <div>
              <p className="mb-2 text-[11px] font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                {tr.keyVocabTitle}
              </p>
              <div className="grid gap-2 sm:grid-cols-2">
                {scenario.keyVocab.map((vocab, idx) => (
                  <div
                    key={idx}
                    className="flex items-center justify-between gap-2 rounded-xl border border-stone-200/80 bg-[#FAF8F5] px-3 py-2 dark:border-stone-800 dark:bg-stone-800/60"
                  >
                    <div className="min-w-0">
                      <p className="font-hanzi text-sm font-bold text-stone-900 dark:text-stone-100">
                        {vocab.zh}
                      </p>
                      <p className="text-[11px] text-stone-500">{vocab.pinyin}</p>
                      <p className="text-[11px] text-stone-700 dark:text-stone-300">{vocab.vi}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onSpeakText(vocab.zh, 0.7)}
                      aria-label={vocab.zh}
                      className="shrink-0 rounded-lg border border-stone-200 bg-white p-1.5 text-emerald-700 hover:bg-emerald-50 dark:border-stone-700 dark:bg-stone-900 dark:text-emerald-400"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Bunpo-Style Core Grammar Notes */}
          {scenario.grammarNotes.length > 0 && (
            <div className="space-y-2.5">
              <p className="text-[11px] font-bold uppercase tracking-wide text-stone-500 dark:text-stone-400">
                {tr.grammarNotesTitle}
              </p>
              {scenario.grammarNotes.map((note, idx) => (
                <div
                  key={idx}
                  className="space-y-2 rounded-xl border border-emerald-200/80 bg-emerald-50/40 p-3.5 dark:border-emerald-800/50 dark:bg-emerald-950/25"
                >
                  <div>
                    <p className="font-hanzi text-sm font-bold text-emerald-900 dark:text-emerald-300">
                      {note.pattern}
                    </p>
                    <p className="text-[11px] text-stone-500">{note.pinyin}</p>
                    <p className="mt-1 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                      {note.explanationVi}
                    </p>
                  </div>

                  <div className="flex items-start justify-between gap-2 rounded-lg bg-white p-2.5 shadow-2xs dark:bg-stone-900">
                    <div>
                      <p className="font-hanzi text-sm font-semibold text-stone-900 dark:text-stone-100">
                        {note.exampleZh}
                      </p>
                      <p className="text-[11px] text-stone-500">{note.examplePinyin}</p>
                      <p className="text-[11px] text-stone-700 dark:text-stone-300">
                        {note.exampleVi}
                      </p>
                    </div>
                    <div className="flex shrink-0 flex-col gap-1">
                      <button
                        type="button"
                        onClick={() => onSpeakText(note.exampleZh, ttsRate)}
                        title={tr.listenExampleTitle}
                        className="rounded-md border border-stone-200 bg-stone-50 p-1 text-emerald-700 hover:bg-emerald-50 dark:border-stone-700 dark:bg-stone-800 dark:text-emerald-400"
                      >
                        <Volume2 className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          onPracticeInShadowing(note.exampleZh, note.examplePinyin, note.exampleVi)
                        }
                        title={tr.shadowExampleTitle}
                        className="rounded-md border border-stone-200 bg-stone-50 p-1 text-[#C83E37] hover:bg-rose-50 dark:border-stone-700 dark:bg-stone-800 dark:text-rose-400"
                      >
                        <Mic className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </section>
  );
}

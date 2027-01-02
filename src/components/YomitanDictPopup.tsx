import { useEffect, useState } from 'react';
import {
  BookmarkCheck,
  BookmarkPlus,
  BookOpen,
  Loader2,
  Mic,
  PenTool,
  Sparkles,
  Volume2,
  X,
} from 'lucide-react';
import type { YomitanPopupState } from '../hooks/useYomitanLookup';
import { getT } from '../i18n/translations';
import { explainWordInVietnamese } from '../services/geminiGenerators';
import type {
  CedictEntry,
  SavedVocabItem,
  TtsRate,
  TutorSettings,
  WordViExplanation,
} from '../types/tutor';
import { getToneColorClass } from '../utils/cedictFallback';
import { HanziStrokeViewer } from './HanziStrokeViewer';

interface YomitanDictPopupProps {
  popup: YomitanPopupState | null;
  settings: TutorSettings;
  onClose: () => void;
  onSpeakText: (text: string, rate?: TtsRate) => void;
  isVocabSaved: (simplified: string) => boolean;
  onSaveVocab: (item: Omit<SavedVocabItem, 'id' | 'savedAt'>) => void;
  onPracticeShadowing: (hanzi: string, pinyin?: string, vi?: string) => void;
}

function ToneColoredPinyin({ entry }: { entry: CedictEntry }) {
  const parts = entry.pinyinDisplay.split(/\s+/).filter(Boolean);
  return (
    <span className="inline-flex flex-wrap items-center gap-1 font-semibold">
      {parts.map((syllable, idx) => (
        <span key={idx} className={getToneColorClass(entry.tones[idx] ?? 5)}>
          {syllable}
        </span>
      ))}
    </span>
  );
}

export function YomitanDictPopup({
  popup,
  settings,
  onClose,
  onSpeakText,
  isVocabSaved,
  onSaveVocab,
  onPracticeShadowing,
}: YomitanDictPopupProps) {
  const [viExplain, setViExplain] = useState<WordViExplanation | null>(null);
  const [isLoadingVi, setIsLoadingVi] = useState(false);
  const [viError, setViError] = useState<string | null>(null);
  const [strokeWord, setStrokeWord] = useState<string | null>(null);

  const t = getT(settings.uiLanguage);
  const ty = t.yomitan;
  const ts = t.stroke;
  const primaryTerm = popup?.result.matchedTerm || popup?.result.queryText.slice(0, 2) || '';

  useEffect(() => {
    setViExplain(null);
    setViError(null);
    setIsLoadingVi(false);
    setStrokeWord(null);
  }, [primaryTerm, settings.uiLanguage]);

  if (!popup) return null;

  const { result, sentenceContext, anchorX, anchorY } = popup;
  const vw = typeof window !== 'undefined' ? window.innerWidth : 1200;
  const vh = typeof window !== 'undefined' ? window.innerHeight : 800;
  const isMobileSheet = vw < 640;
  const popupWidth = Math.min(strokeWord ? 416 : 384, Math.max(280, vw - 24));
  const popupMaxHeight = strokeWord ? 540 : 450;

  const left = Math.max(12, Math.min(anchorX + 12, vw - popupWidth - 12));
  const top =
    anchorY + popupMaxHeight + 24 > vh
      ? Math.max(12, vh - popupMaxHeight - 16)
      : Math.max(12, anchorY + 18);

  const topMatch = result.matches[0];
  const topEntry = topMatch?.entries[0];

  const handleExplainAi = async () => {
    if (!primaryTerm) return;
    setViError(null);
    setIsLoadingVi(true);
    try {
      const explained = await explainWordInVietnamese({
        apiKey: settings.apiKey,
        model: settings.model,
        word: primaryTerm,
        sentenceContext,
        uiLanguage: settings.uiLanguage,
      });
      setViExplain(explained);
    } catch (err) {
      setViError(err instanceof Error ? err.message : ty.aiExplainError);
    } finally {
      setIsLoadingVi(false);
    }
  };

  const handleSaveEntry = (entry: CedictEntry) => {
    onSaveVocab({
      simplified: entry.simplified,
      traditional: entry.traditional,
      pinyinDisplay: entry.pinyinDisplay,
      tones: entry.tones,
      definitionsEn: entry.definitions,
      meaningVi: viExplain?.meaningVi,
      classifiers: entry.classifiers,
      exampleContext: sentenceContext,
    });
  };

  return (
    <>
      {isMobileSheet && (
        <div
          aria-hidden="true"
          onClick={onClose}
          className="fixed inset-0 z-40 bg-stone-950/45 backdrop-blur-[2px]"
        />
      )}
      <div
        data-yomitan-popup="true"
        role="dialog"
        aria-label={ty.dialogAria}
        style={isMobileSheet ? undefined : { left: `${left}px`, top: `${top}px`, width: `${popupWidth}px` }}
        className={
          isMobileSheet
            ? 'fixed inset-x-0 bottom-0 z-50 max-h-[82dvh] overflow-y-auto rounded-t-3xl border-t border-stone-300/90 bg-white/98 p-4 pb-safe shadow-2xl animate-fade-in dark:border-stone-700 dark:bg-[#161B24]/98'
            : 'fixed z-50 max-h-[560px] overflow-y-auto rounded-2xl border border-stone-300/90 bg-white/95 p-4 shadow-2xl backdrop-blur-md animate-fade-in dark:border-stone-700 dark:bg-[#161B24]/95'
        }
      >
        {isMobileSheet && (
          <div className="mx-auto mb-3 h-1 w-10 rounded-full bg-stone-300 dark:bg-stone-600" />
        )}
      {/* Header */}
      <div className="flex items-start justify-between gap-2 border-b border-stone-100 pb-2.5 dark:border-stone-800">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-stone-500 dark:text-stone-400">
          <BookOpen className="h-3.5 w-3.5 text-[#C83E37] dark:text-rose-400" />
          <span>Yomitan CC-CEDICT</span>
          {result.dictionaryLoaded && (
            <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300">
              {ty.offlineBadge((result.entryCount / 1000).toFixed(0))}
            </span>
          )}
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label={ty.closeAria}
          className="rounded-md p-1 text-stone-400 hover:bg-stone-100 hover:text-stone-700 dark:hover:bg-stone-800"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Matches */}
      {result.matches.length === 0 ? (
        <div className="py-4 text-center text-xs text-stone-500 dark:text-stone-400">
          {ty.noMatches} <strong className="font-hanzi text-sm">{result.queryText}</strong>.
        </div>
      ) : (
        <div className="mt-3 space-y-3">
          {result.matches.map((match, mIdx) => {
            const primary = match.entries[0];
            const saved = isVocabSaved(primary.simplified);
            return (
              <div
                key={`${match.term}-${mIdx}`}
                className={`rounded-xl border p-3 ${
                  mIdx === 0
                    ? 'border-[#C83E37]/30 bg-[#FAF8F5] dark:border-rose-500/40 dark:bg-stone-800/70'
                    : 'border-stone-200 bg-white dark:border-stone-800 dark:bg-stone-900'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex flex-wrap items-baseline gap-2">
                      <span className="font-hanzi text-2xl font-bold text-stone-900 dark:text-stone-100">
                        {primary.simplified}
                      </span>
                      {primary.traditional !== primary.simplified && (
                        <span className="font-hanzi text-sm text-stone-400">
                          ({primary.traditional})
                        </span>
                      )}
                      {mIdx === 0 && match.matchLength > 1 && (
                        <span className="rounded bg-[#C83E37]/10 px-1.5 py-0.5 text-[10px] font-semibold text-[#C83E37] dark:bg-rose-500/20 dark:text-rose-300">
                          {ty.compoundBadge}
                        </span>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      onClick={() =>
                        setStrokeWord((prev) =>
                          prev === primary.simplified ? null : primary.simplified
                        )
                      }
                      title={strokeWord === primary.simplified ? ts.btnHide : ts.btnLabel}
                      className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1.5 text-[11px] font-semibold transition ${
                        strokeWord === primary.simplified
                          ? 'border-[#C83E37] bg-[#C83E37] text-white'
                          : 'border-stone-200 bg-white text-stone-700 hover:border-[#C83E37]/40 hover:bg-rose-50 hover:text-[#C83E37] dark:border-stone-700 dark:bg-stone-800 dark:text-stone-200'
                      }`}
                    >
                      <PenTool className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">{ts.btnLabel}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onSpeakText(primary.simplified, 0.7)}
                      title={ty.listenTitle}
                      className="rounded-lg border border-stone-200 bg-white p-1.5 text-emerald-700 hover:bg-emerald-50 dark:border-stone-700 dark:bg-stone-800 dark:text-emerald-400"
                    >
                      <Volume2 className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => handleSaveEntry(primary)}
                      title={saved ? ty.savedTitle : ty.saveTitle}
                      className={`rounded-lg border p-1.5 transition ${
                        saved
                          ? 'border-emerald-300 bg-emerald-50 text-emerald-700 dark:bg-emerald-950/60 dark:text-emerald-300'
                          : 'border-stone-200 bg-white text-stone-600 hover:bg-stone-100 dark:border-stone-700 dark:bg-stone-800 dark:text-stone-300'
                      }`}
                    >
                      {saved ? (
                        <BookmarkCheck className="h-3.5 w-3.5" />
                      ) : (
                        <BookmarkPlus className="h-3.5 w-3.5" />
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        onPracticeShadowing(
                          primary.simplified,
                          primary.pinyinDisplay,
                          viExplain?.meaningVi || primary.definitions[0]
                        );
                        onClose();
                      }}
                      title={ty.shadowTitle}
                      className="rounded-lg border border-stone-200 bg-white p-1.5 text-[#C83E37] hover:bg-rose-50 dark:border-stone-700 dark:bg-stone-800 dark:text-rose-400"
                    >
                      <Mic className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </div>

                {/* All readings/definitions for this matched term */}
                <div className="mt-2 space-y-2">
                  {match.entries.map((entry, eIdx) => (
                    <div
                      key={`${entry.pinyinRaw}-${eIdx}`}
                      className={
                        eIdx > 0
                          ? 'border-t border-stone-200/70 pt-2 dark:border-stone-700/70'
                          : ''
                      }
                    >
                      <div className="flex flex-wrap items-center gap-2 text-sm">
                        <ToneColoredPinyin entry={entry} />
                        {entry.classifiers.length > 0 && (
                          <span className="rounded bg-stone-200/70 px-1.5 py-0.5 font-hanzi text-[10px] text-stone-600 dark:bg-stone-700 dark:text-stone-300">
                            {ty.classifierLabel} {entry.classifiers.join(', ')}
                          </span>
                        )}
                      </div>
                      <ol className="mt-1 list-inside list-decimal space-y-0.5 text-xs leading-relaxed text-stone-700 dark:text-stone-300">
                        {entry.definitions.slice(0, 5).map((def, dIdx) => (
                          <li key={dIdx}>{def}</li>
                        ))}
                      </ol>
                    </div>
                  ))}
                </div>

                {/* 3-in-1 Offline Hanzi Stroke Order & Writing Practice */}
                {strokeWord === primary.simplified && (
                  <div className="mt-3">
                    <HanziStrokeViewer
                      word={primary.simplified}
                      uiLanguage={settings.uiLanguage}
                      compact
                    />
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}

      {/* Optional 1-click AI Gloss (Vietnamese or English depending on UI language) */}
      {topEntry && (
        <div className="mt-3 border-t border-stone-100 pt-3 dark:border-stone-800">
          {viExplain ? (
            <div className="space-y-1.5 rounded-xl border border-amber-200 bg-amber-50/70 p-3 text-xs dark:border-amber-800/60 dark:bg-amber-950/35">
              <p className="font-bold text-amber-950 dark:text-amber-200">
                {ty.aiMeaningLabel} {viExplain.meaningVi}
              </p>
              {viExplain.nuanceVi && (
                <p className="text-amber-900/90 dark:text-amber-300/90">{viExplain.nuanceVi}</p>
              )}
              {viExplain.exampleZh && (
                <div className="mt-1 rounded-lg bg-white/80 p-2 dark:bg-stone-900/80">
                  <p className="font-hanzi text-sm font-semibold text-stone-900 dark:text-stone-100">
                    {viExplain.exampleZh}
                  </p>
                  <p className="text-[11px] text-stone-500">{viExplain.examplePinyin}</p>
                  <p className="text-[11px] text-stone-700 dark:text-stone-300">
                    {viExplain.exampleVi}
                  </p>
                </div>
              )}
            </div>
          ) : (
            <button
              type="button"
              onClick={handleExplainAi}
              disabled={isLoadingVi}
              className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-[#C83E37]/25 bg-[#C83E37]/[0.06] px-3 py-2 text-xs font-semibold text-[#C83E37] transition hover:bg-[#C83E37]/10 disabled:opacity-50 dark:border-rose-700/50 dark:bg-rose-950/35 dark:text-rose-300"
            >
              {isLoadingVi ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" />
              ) : (
                <Sparkles className="h-3.5 w-3.5" />
              )}
              <span>{ty.aiExplainBtn}</span>
            </button>
          )}
          {viError && <p className="mt-1.5 text-[11px] text-rose-600 dark:text-rose-400">{viError}</p>}
        </div>
      )}

      {/* Tone color legend & CC-CEDICT license attribution */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-stone-100 pt-2 text-[10px] text-stone-400 dark:border-stone-800">
        <div className="flex items-center gap-1.5 font-semibold">
          <span className="text-[#C83E37] dark:text-rose-400">T1</span>
          <span className="text-emerald-700 dark:text-emerald-400">T2</span>
          <span className="text-blue-700 dark:text-sky-400">T3</span>
          <span className="text-purple-700 dark:text-violet-400">T4</span>
          <span>T5</span>
        </div>
        <span>CC-CEDICT (CC BY-SA 4.0)</span>
      </div>
    </div>
    </>
  );
}

import {
  BookMarked,
  BookOpen,
  Ear,
  Flame,
  Headphones,
  KeyRound,
  MessageSquareText,
  Mic,
  Moon,
  Settings,
  Sun,
} from 'lucide-react';
import { getT } from '../i18n/translations';
import type { PracticeMode, ThemeMode, UiLanguage } from '../types/tutor';

interface HeaderProps {
  activeMode: PracticeMode;
  onModeChange: (mode: PracticeMode) => void;
  notebookCount: number;
  streakDays: number;
  hasApiKey: boolean;
  theme: ThemeMode;
  uiLanguage: UiLanguage;
  onToggleTheme: () => void;
  onChangeLanguage: (lang: UiLanguage) => void;
  onOpenGrammarQa: () => void;
  onOpenStats: () => void;
  onOpenSettings: () => void;
}

export function Header({
  activeMode,
  onModeChange,
  notebookCount,
  streakDays,
  hasApiKey,
  theme,
  uiLanguage,
  onToggleTheme,
  onChangeLanguage,
  onOpenGrammarQa,
  onOpenStats,
  onOpenSettings,
}: HeaderProps) {
  const t = getT(uiLanguage);

  return (
    <header className="sticky top-0 z-30 border-b border-stone-200/80 bg-[#FAF8F5]/90 backdrop-blur-xl dark:border-stone-800/90 dark:bg-[#0E1117]/90">
      <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-2 px-4 py-2.5 sm:px-6 lg:flex-nowrap">
        {/* Brand Seal */}
        <div
          className="flex shrink-0 items-center gap-2.5"
          title={t.brandSubtitle}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-gradient-to-br from-[#D9483F] to-[#A92A24] font-hanzi text-base font-bold text-white shadow-md shadow-[#C83E37]/25 ring-1 ring-white/20">
            语
          </div>
          <div className="min-w-0">
            <h1 className="whitespace-nowrap text-sm font-bold tracking-tight text-stone-900 sm:text-[15px] dark:text-stone-100">
              AI Chinese Tutor
            </h1>
            <p className="hidden whitespace-nowrap text-[10px] font-medium text-stone-400 sm:block dark:text-stone-500">
              Shift+Click • CC-CEDICT
            </p>
          </div>
        </div>

        {/* 5 Core Navigation Tabs */}
        <nav
          aria-label={t.navAriaLabel}
          className="order-3 flex w-full shrink-0 items-center gap-0.5 overflow-x-auto rounded-2xl border border-stone-200/90 bg-white/95 p-1 shadow-xs lg:order-2 lg:w-auto lg:overflow-visible dark:border-stone-800 dark:bg-[#161B24]"
        >
          <button
            type="button"
            onClick={() => onModeChange('shadowing')}
            className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] lg:flex-initial ${
              activeMode === 'shadowing'
                ? 'bg-gradient-to-r from-[#D4443C] to-[#BC332C] text-white shadow-sm shadow-[#C83E37]/25'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Mic className="h-3.5 w-3.5" />
            <span>{t.tabs.shadowing}</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('listening')}
            className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] lg:flex-initial ${
              activeMode === 'listening'
                ? 'bg-gradient-to-r from-[#D4443C] to-[#BC332C] text-white shadow-sm shadow-[#C83E37]/25'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Ear className="h-3.5 w-3.5" />
            <span>{t.tabs.listening}</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('roleplay')}
            className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] lg:flex-initial ${
              activeMode === 'roleplay'
                ? 'bg-gradient-to-r from-[#D4443C] to-[#BC332C] text-white shadow-sm shadow-[#C83E37]/25'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <MessageSquareText className="h-3.5 w-3.5" />
            <span>{t.tabs.roleplay}</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('companion')}
            className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] lg:flex-initial ${
              activeMode === 'companion'
                ? 'bg-gradient-to-r from-[#8E355C] to-[#702647] text-white shadow-sm shadow-[#7C2D50]/30'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <Headphones className="h-3.5 w-3.5" />
            <span>{t.tabs.companion}</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('notebook')}
            className={`flex shrink-0 flex-1 items-center justify-center gap-1.5 whitespace-nowrap rounded-xl px-2.5 py-1.5 text-xs font-semibold transition-all sm:text-[13px] lg:flex-initial ${
              activeMode === 'notebook'
                ? 'bg-gradient-to-r from-[#D4443C] to-[#BC332C] text-white shadow-sm shadow-[#C83E37]/25'
                : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900 dark:text-stone-300 dark:hover:bg-stone-800'
            }`}
          >
            <BookMarked className="h-3.5 w-3.5" />
            <span>{t.tabs.notebook}</span>
            {notebookCount > 0 && (
              <span
                className={`ml-0.5 rounded-full px-1.5 py-0.5 text-[10px] font-bold leading-none ${
                  activeMode === 'notebook'
                    ? 'bg-white/25 text-white'
                    : 'bg-[#C83E37]/12 text-[#C83E37] dark:bg-rose-500/20 dark:text-rose-300'
                }`}
              >
                {notebookCount}
              </span>
            )}
          </button>
        </nav>

        {/* Compact Utility Controls */}
        <div className="order-2 flex shrink-0 items-center gap-1.5 lg:order-3">
          {/* VI / EN Quick Language Switcher */}
          <div
            role="group"
            aria-label={t.header.langSwitchTooltip}
            title={t.header.langSwitchTooltip}
            className="inline-flex items-center rounded-xl border border-stone-200 bg-white p-0.5 text-[11px] font-bold shadow-2xs dark:border-stone-700 dark:bg-[#161B24]"
          >
            {(['vi', 'en'] as UiLanguage[]).map((lang) => (
              <button
                key={lang}
                type="button"
                onClick={() => onChangeLanguage(lang)}
                className={`rounded-lg px-2 py-1 uppercase transition ${
                  uiLanguage === lang
                    ? 'bg-[#C83E37] text-white shadow-2xs'
                    : 'text-stone-500 hover:text-stone-900 dark:text-stone-400 dark:hover:text-stone-100'
                }`}
              >
                {lang}
              </button>
            ))}
          </div>

          <button
            type="button"
            onClick={onOpenStats}
            title={t.header.statsTooltip}
            className="inline-flex items-center gap-1 rounded-xl border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-xs font-bold text-amber-800 transition hover:bg-amber-100 dark:border-amber-800/60 dark:bg-amber-950/40 dark:text-amber-300"
          >
            <Flame className="h-3.5 w-3.5 text-amber-500" />
            <span>{streakDays}</span>
          </button>

          <button
            type="button"
            onClick={onOpenGrammarQa}
            title={t.header.grammarQaTooltip}
            aria-label={t.header.grammarQaTooltip}
            className="inline-flex items-center gap-1 rounded-xl border border-emerald-200 bg-emerald-50 p-2 text-xs font-semibold text-emerald-800 transition hover:bg-emerald-100 2xl:px-2.5 2xl:py-1.5 dark:border-emerald-800/60 dark:bg-emerald-950/40 dark:text-emerald-300"
          >
            <BookOpen className="h-4 w-4 2xl:h-3.5 2xl:w-3.5" />
            <span className="hidden 2xl:inline">{t.header.grammarBtn}</span>
          </button>

          <button
            type="button"
            onClick={onToggleTheme}
            aria-label={theme === 'dark' ? t.header.themeLight : t.header.themeDark}
            title={theme === 'dark' ? t.header.themeLight : t.header.themeDark}
            className="rounded-xl border border-stone-200 bg-white p-2 text-stone-600 transition hover:bg-stone-100 dark:border-stone-700 dark:bg-[#161B24] dark:text-stone-300 dark:hover:bg-stone-800"
          >
            {theme === 'dark' ? (
              <Sun className="h-4 w-4 text-amber-400" />
            ) : (
              <Moon className="h-4 w-4" />
            )}
          </button>

          <button
            type="button"
            onClick={onOpenSettings}
            className={`relative flex shrink-0 items-center gap-1.5 whitespace-nowrap rounded-xl border px-2.5 py-1.5 text-xs font-semibold transition-colors sm:text-[13px] ${
              hasApiKey
                ? 'border-stone-200 bg-white text-stone-700 hover:bg-stone-100 dark:border-stone-700 dark:bg-[#161B24] dark:text-stone-200 dark:hover:bg-stone-800'
                : 'border-amber-300 bg-amber-50 text-amber-800 hover:bg-amber-100 dark:border-amber-700 dark:bg-amber-950/50 dark:text-amber-300'
            }`}
          >
            {hasApiKey ? <Settings className="h-4 w-4" /> : <KeyRound className="h-4 w-4" />}
            <span className="hidden sm:inline">
              {hasApiKey ? t.header.settings : t.header.apiKey}
            </span>
            {!hasApiKey && (
              <span className="absolute -right-1 -top-1 flex h-2.5 w-2.5">
                <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-amber-400 opacity-75" />
                <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-amber-500" />
              </span>
            )}
          </button>
        </div>
      </div>
    </header>
  );
}

import { BookMarked, Ear, Headphones, MessageSquareText, Mic } from 'lucide-react';
import { getT } from '../i18n/translations';
import type { PracticeMode, UiLanguage } from '../types/tutor';

interface MobileBottomNavProps {
  activeMode: PracticeMode;
  onModeChange: (mode: PracticeMode) => void;
  notebookCount: number;
  uiLanguage: UiLanguage;
}

export function MobileBottomNav({
  activeMode,
  onModeChange,
  notebookCount,
  uiLanguage,
}: MobileBottomNavProps) {
  const t = getT(uiLanguage);

  const items: {
    id: PracticeMode;
    label: string;
    icon: typeof Mic;
    activeClass: string;
    badge?: number;
  }[] = [
    {
      id: 'shadowing',
      label: t.tabs.shadowingShort,
      icon: Mic,
      activeClass: 'text-[#C83E37] dark:text-rose-400',
    },
    {
      id: 'listening',
      label: t.tabs.listeningShort,
      icon: Ear,
      activeClass: 'text-[#C83E37] dark:text-rose-400',
    },
    {
      id: 'roleplay',
      label: t.tabs.roleplayShort,
      icon: MessageSquareText,
      activeClass: 'text-[#C83E37] dark:text-rose-400',
    },
    {
      id: 'companion',
      label: t.tabs.companionShort,
      icon: Headphones,
      activeClass: 'text-[#8E355C] dark:text-fuchsia-400',
    },
    {
      id: 'notebook',
      label: t.tabs.notebookShort,
      icon: BookMarked,
      activeClass: 'text-[#C83E37] dark:text-rose-400',
      badge: notebookCount,
    },
  ];

  return (
    <nav
      data-yomitan-ignore="true"
      aria-label={t.navAriaLabel}
      className="fixed inset-x-0 bottom-0 z-40 border-t border-stone-200/90 bg-white/95 backdrop-blur-xl pb-safe shadow-[0_-4px_20px_rgba(0,0,0,0.06)] lg:hidden dark:border-stone-800 dark:bg-[#121720]/95 dark:shadow-[0_-4px_24px_rgba(0,0,0,0.35)]"
    >
      <div className="mx-auto grid max-w-lg grid-cols-5 px-1 py-1">
        {items.map((item) => {
          const Icon = item.icon;
          const isActive = activeMode === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onModeChange(item.id)}
              className={`relative flex min-h-[52px] flex-col items-center justify-center gap-0.5 rounded-xl px-1 py-1.5 transition active:scale-95 ${
                isActive
                  ? `${item.activeClass} font-bold`
                  : 'font-medium text-stone-500 hover:text-stone-800 dark:text-stone-400 dark:hover:text-stone-200'
              }`}
            >
              {isActive && (
                <span
                  aria-hidden="true"
                  className={`absolute top-1 h-1 w-6 rounded-full ${
                    item.id === 'companion'
                      ? 'bg-[#8E355C] dark:bg-fuchsia-400'
                      : 'bg-[#C83E37] dark:bg-rose-400'
                  }`}
                />
              )}
              <div className="relative mt-0.5">
                <Icon className="h-5 w-5" strokeWidth={isActive ? 2.4 : 1.9} />
                {typeof item.badge === 'number' && item.badge > 0 && (
                  <span className="absolute -right-2.5 -top-1.5 flex min-w-[16px] items-center justify-center rounded-full bg-[#C83E37] px-1 text-[9px] font-bold leading-4 text-white">
                    {item.badge > 99 ? '99+' : item.badge}
                  </span>
                )}
              </div>
              <span className="max-w-full truncate text-[10px] leading-tight">{item.label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}

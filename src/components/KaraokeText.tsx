import { getT } from '../i18n/translations';
import type { TtsRate, UiLanguage } from '../types/tutor';

interface KaraokeTextProps {
  text: string;
  isPlaying: boolean;
  progress: number;
  uiLanguage?: UiLanguage;
  className?: string;
  highlightColorClass?: string;
  onSpeakChar?: (char: string, rate?: TtsRate) => void;
}

/**
 * Hiển thị câu tiếng Trung với hiệu ứng Karaoke highlighting theo tiến độ phát âm
 * (lấy cảm hứng từ p8nda.com) và cho phép bấm vào từng chữ Hán để nghe phát âm chậm 0.7x.
 */
export function KaraokeText({
  text,
  isPlaying,
  progress,
  uiLanguage = 'vi',
  className = 'font-hanzi text-lg font-semibold leading-relaxed text-stone-900 dark:text-stone-100',
  highlightColorClass = 'bg-[#C83E37]/15 text-[#9E2A25] dark:bg-rose-500/25 dark:text-rose-200',
  onSpeakChar,
}: KaraokeTextProps) {
  const chars = Array.from(text);
  const spokenIndex = isPlaying ? Math.floor(progress * chars.length) : -1;
  const tKaraoke = getT(uiLanguage).karaoke;

  return (
    <p className={className}>
      {chars.map((char, idx) => {
        const isHanzi = /[\u4e00-\u9fff]/.test(char);
        const isHighlighted = isPlaying && idx <= spokenIndex;

        if (!isHanzi || !onSpeakChar) {
          return (
            <span
              key={idx}
              className={`rounded-xs transition-colors duration-100 ${
                isHighlighted ? highlightColorClass : ''
              }`}
            >
              {char}
            </span>
          );
        }

        return (
          <button
            key={idx}
            type="button"
            title={tKaraoke.clickCharTitle(char)}
            onClick={(e) => {
              e.stopPropagation();
              onSpeakChar(char, 0.7);
            }}
            className={`inline rounded-xs px-[0.5px] transition-colors duration-100 hover:bg-amber-100/90 hover:text-stone-950 focus:outline-none dark:hover:bg-amber-500/25 dark:hover:text-amber-100 ${
              isHighlighted ? highlightColorClass : ''
            }`}
          >
            {char}
          </button>
        );
      })}
    </p>
  );
}

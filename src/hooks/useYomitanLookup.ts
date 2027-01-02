import { useCallback, useEffect, useRef, useState } from 'react';
import { lookupOfflineCedict } from '../services/platformRuntime';
import type { CedictLookupResult } from '../types/tutor';

const CJK_CHAR_RE = /[\u3400-\u9fff\uf900-\ufaff]/;

export interface YomitanPopupState {
  result: CedictLookupResult;
  sentenceContext: string;
  anchorX: number;
  anchorY: number;
}

interface CaretHit {
  node: Node;
  offset: number;
}

function getCaretHitFromPoint(x: number, y: number): CaretHit | null {
  const doc = document as Document & {
    caretPositionFromPoint?: (px: number, py: number) => { offsetNode: Node; offset: number } | null;
    caretRangeFromPoint?: (px: number, py: number) => Range | null;
  };

  if (typeof doc.caretPositionFromPoint === 'function') {
    const pos = doc.caretPositionFromPoint(x, y);
    if (pos && pos.offsetNode) {
      return { node: pos.offsetNode, offset: pos.offset };
    }
  }

  if (typeof doc.caretRangeFromPoint === 'function') {
    const range = doc.caretRangeFromPoint(x, y);
    if (range && range.startContainer) {
      return { node: range.startContainer, offset: range.startOffset };
    }
  }

  return null;
}

function isInsideSkippedElement(node: Node): boolean {
  let el: HTMLElement | null =
    node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
  while (el) {
    const tag = el.tagName.toLowerCase();
    if (tag === 'rt' || tag === 'rp' || tag === 'input' || tag === 'textarea' || tag === 'select') {
      return true;
    }
    if (el.dataset.yomitanPopup === 'true') {
      return true;
    }
    el = el.parentElement;
  }
  return false;
}

function findBlockContainer(node: Node): HTMLElement {
  const blockTags = new Set(['p', 'div', 'li', 'article', 'section', 'h1', 'h2', 'h3', 'h4', 'blockquote']);
  let el: HTMLElement | null =
    node.nodeType === Node.ELEMENT_NODE ? (node as HTMLElement) : node.parentElement;
  while (el && el.parentElement) {
    if (blockTags.has(el.tagName.toLowerCase())) {
      return el;
    }
    el = el.parentElement;
  }
  return document.body;
}

/**
 * Tách chuỗi chữ Hán liền kề tại vị trí con trỏ (x, y), tự động bỏ qua thẻ `<rt>` (Pinyin)
 * và gom cả các nút con trong `KaraokeText` hoặc `<ruby>` để thuật toán Longest-Match
 * nhận diện chính xác cụm từ ghép nhiều chữ như `咖啡`, `牛肉面`, `地铁站`.
 */
export function extractChineseContextAtPoint(
  x: number,
  y: number
): { text: string; offset: number; sentence: string } | null {
  const hit = getCaretHitFromPoint(x, y);
  if (!hit || isInsideSkippedElement(hit.node)) {
    return null;
  }

  let targetTextNode: Text | null = null;
  let localOffset = hit.offset;

  if (hit.node.nodeType === Node.TEXT_NODE) {
    targetTextNode = hit.node as Text;
  } else if (hit.node.nodeType === Node.ELEMENT_NODE) {
    const el = hit.node as HTMLElement;
    const child = el.childNodes[hit.offset] ?? el.firstChild;
    if (child && child.nodeType === Node.TEXT_NODE) {
      targetTextNode = child as Text;
      localOffset = 0;
    }
  }

  if (!targetTextNode || !targetTextNode.textContent) {
    return null;
  }

  const localText = targetTextNode.textContent;
  const clampedLocal = Math.min(localOffset, Math.max(0, localText.length - 1));
  const hitChar =
    localText[clampedLocal] && CJK_CHAR_RE.test(localText[clampedLocal])
      ? localText[clampedLocal]
      : clampedLocal > 0 && CJK_CHAR_RE.test(localText[clampedLocal - 1])
        ? localText[clampedLocal - 1]
        : '';

  if (!hitChar) {
    return null;
  }

  const adjustedLocalOffset =
    localText[clampedLocal] && CJK_CHAR_RE.test(localText[clampedLocal])
      ? clampedLocal
      : clampedLocal - 1;

  const container = findBlockContainer(targetTextNode);
  const walker = document.createTreeWalker(container, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (isInsideSkippedElement(node)) {
        return NodeFilter.FILTER_REJECT;
      }
      return NodeFilter.FILTER_ACCEPT;
    },
  });

  let fullText = '';
  let absoluteOffset = -1;
  let current = walker.nextNode();
  while (current) {
    const chunk = current.textContent ?? '';
    if (current === targetTextNode) {
      absoluteOffset = fullText.length + adjustedLocalOffset;
    }
    fullText += chunk;
    current = walker.nextNode();
  }

  if (absoluteOffset < 0 || !fullText) {
    return null;
  }

  // Trích câu chứa vị trí absoluteOffset để làm ngữ cảnh dịch AI nếu người dùng bấm
  const sentenceStart = Math.max(0, absoluteOffset - 24);
  const sentenceEnd = Math.min(fullText.length, absoluteOffset + 32);
  const sentence = fullText.slice(sentenceStart, sentenceEnd).replace(/\s+/g, ' ').trim();

  // Chuyển code-unit offset sang code-point offset để khớp Array.from()
  const codePointOffset = Array.from(fullText.slice(0, absoluteOffset)).length;

  return {
    text: fullText,
    offset: codePointOffset,
    sentence,
  };
}

export function useYomitanLookup({
  enabled = true,
  shiftHoverEnabled = true,
  tapLookupMode = false,
}: {
  enabled?: boolean;
  shiftHoverEnabled?: boolean;
  tapLookupMode?: boolean;
}) {
  const [popup, setPopup] = useState<YomitanPopupState | null>(null);
  const lastLookupSigRef = useRef<string>('');
  const hoverTimerRef = useRef<number | null>(null);
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const touchStartPosRef = useRef<{ x: number; y: number } | null>(null);

  const closePopup = useCallback(() => {
    setPopup(null);
    lastLookupSigRef.current = '';
  }, []);

  const performLookup = useCallback(
    async (clientX: number, clientY: number, force = false) => {
      const ctx = extractChineseContextAtPoint(clientX, clientY);
      if (!ctx) return false;

      const chars = Array.from(ctx.text);
      const sig = `${chars.slice(Math.max(0, ctx.offset - 2), ctx.offset + 8).join('')}@${ctx.offset}`;
      if (!force && sig === lastLookupSigRef.current) {
        return true;
      }
      lastLookupSigRef.current = sig;

      try {
        const result = await lookupOfflineCedict(ctx.text, ctx.offset);

        if (result.matches.length > 0 || result.queryText.length > 0) {
          setPopup({
            result,
            sentenceContext: ctx.sentence,
            anchorX: clientX,
            anchorY: clientY,
          });
          return true;
        }
      } catch {
        // Ignore transient lookup errors
      }
      return false;
    },
    []
  );

  useEffect(() => {
    if (!enabled) return;

    const clearLongPress = () => {
      if (longPressTimerRef.current !== null) {
        window.clearTimeout(longPressTimerRef.current);
        longPressTimerRef.current = null;
      }
    };

    const handleClickCapture = (event: MouseEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-yomitan-popup="true"]')) return;
      if (target?.closest('[data-yomitan-ignore="true"]')) return;

      // Chặn click phát sinh ngay sau khi vừa giữ chạm (long-press) trên điện thoại
      if (longPressTriggeredRef.current) {
        longPressTriggeredRef.current = false;
        event.preventDefault();
        event.stopPropagation();
        return;
      }

      if (!event.shiftKey && !tapLookupMode) return;

      const ctx = extractChineseContextAtPoint(event.clientX, event.clientY);
      if (!ctx) return;

      // Chặn sự kiện click mặc định của KaraokeText / nút chữ khi đang chủ động tra từ
      event.preventDefault();
      event.stopPropagation();
      void performLookup(event.clientX, event.clientY, true);
    };

    const handleTouchStart = (event: TouchEvent) => {
      if (event.touches.length !== 1) {
        clearLongPress();
        return;
      }
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-yomitan-popup="true"]') || target?.closest('[data-yomitan-ignore="true"]')) {
        return;
      }
      const touch = event.touches[0];
      touchStartPosRef.current = { x: touch.clientX, y: touch.clientY };
      longPressTriggeredRef.current = false;

      clearLongPress();
      const tx = touch.clientX;
      const ty = touch.clientY;
      longPressTimerRef.current = window.setTimeout(() => {
        const ctx = extractChineseContextAtPoint(tx, ty);
        if (!ctx) return;
        longPressTriggeredRef.current = true;
        if (typeof navigator !== 'undefined' && typeof navigator.vibrate === 'function') {
          try {
            navigator.vibrate(15);
          } catch {
            // Ignore
          }
        }
        void performLookup(tx, ty, true);
      }, 380);
    };

    const handleTouchMove = (event: TouchEvent) => {
      if (!touchStartPosRef.current || event.touches.length !== 1) {
        clearLongPress();
        return;
      }
      const touch = event.touches[0];
      const dx = Math.abs(touch.clientX - touchStartPosRef.current.x);
      const dy = Math.abs(touch.clientY - touchStartPosRef.current.y);
      if (dx > 12 || dy > 12) {
        clearLongPress();
      }
    };

    const handleTouchEnd = () => {
      clearLongPress();
      touchStartPosRef.current = null;
    };

    const handleMouseMove = (event: MouseEvent) => {
      if (!shiftHoverEnabled || !event.shiftKey) return;
      const target = event.target as HTMLElement | null;
      if (target?.closest('[data-yomitan-popup="true"]')) return;

      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      const x = event.clientX;
      const y = event.clientY;
      hoverTimerRef.current = window.setTimeout(() => {
        void performLookup(x, y, false);
      }, 110);
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        closePopup();
      }
    };

    const handleOutsideMouseDown = (event: MouseEvent) => {
      if (event.shiftKey || tapLookupMode) return;
      const target = event.target as HTMLElement | null;
      if (!target?.closest('[data-yomitan-popup="true"]')) {
        closePopup();
      }
    };

    window.addEventListener('click', handleClickCapture, true);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleOutsideMouseDown);
    window.addEventListener('touchstart', handleTouchStart, { passive: true });
    window.addEventListener('touchmove', handleTouchMove, { passive: true });
    window.addEventListener('touchend', handleTouchEnd, { passive: true });
    window.addEventListener('touchcancel', handleTouchEnd, { passive: true });

    return () => {
      if (hoverTimerRef.current !== null) {
        window.clearTimeout(hoverTimerRef.current);
      }
      clearLongPress();
      window.removeEventListener('click', handleClickCapture, true);
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleOutsideMouseDown);
      window.removeEventListener('touchstart', handleTouchStart);
      window.removeEventListener('touchmove', handleTouchMove);
      window.removeEventListener('touchend', handleTouchEnd);
      window.removeEventListener('touchcancel', handleTouchEnd);
    };
  }, [closePopup, enabled, performLookup, shiftHoverEnabled, tapLookupMode]);

  return {
    popup,
    closePopup,
    performLookup,
  };
}

import { useCallback, useRef, useState } from 'react';
import { getT } from '../i18n/translations';
import type { AiReply, ConversationThreadState, RoleplayTurn, UiLanguage } from '../types/tutor';

export const COMPANION_THREADS_STORAGE_KEY = 'ai_chinese_tutor_companion_threads_v1';
export const ROLEPLAY_THREADS_STORAGE_KEY = 'ai_chinese_tutor_roleplay_threads_v1';
const MAX_PERSISTED_TURNS = 60;
const MAX_MEMORY_FACTS = 25;

export interface ThreadUndoSnapshot {
  threadId: string;
  label: string;
  previousState: ConversationThreadState;
}

export function createInitialThread(
  threadId: string,
  openingMessage: AiReply,
  initialMemoryFacts: string[] = []
): ConversationThreadState {
  return {
    turns: [
      {
        id: `init-${threadId}`,
        role: 'assistant',
        zh: openingMessage.zh,
        pinyin: openingMessage.pinyin,
        vi: openingMessage.vi,
        timestamp: Date.now(),
        memorySnapshot: [...initialMemoryFacts],
      },
    ],
    memoryFacts: [...initialMemoryFacts],
    updatedAt: Date.now(),
  };
}

export function mergeMemoryFacts(existing: string[], incoming: string[] | undefined): string[] {
  if (!incoming || incoming.length === 0) {
    return existing;
  }
  const normalizedSet = new Set(existing.map((f) => f.trim().toLowerCase()));
  const merged = [...existing];
  for (const raw of incoming) {
    const clean = raw.trim();
    if (!clean) continue;
    const key = clean.toLowerCase();
    if (!normalizedSet.has(key)) {
      normalizedSet.add(key);
      merged.push(clean);
    }
  }
  return merged.slice(-MAX_MEMORY_FACTS);
}

/**
 * Xóa một lượt thoại của người dùng (và lượt trả lời AI đi kèm ngay sau đó nếu có),
 * đồng thời khôi phục bộ nhớ (memoryFacts) tương ứng với các lượt còn lại.
 */
export function deleteTurnPairFromState(
  state: ConversationThreadState,
  turnId: string
): ConversationThreadState {
  const idx = state.turns.findIndex((t) => t.id === turnId);
  if (idx <= 0) {
    return state;
  }

  const nextTurns = [...state.turns];
  const target = nextTurns[idx];
  const hasPairedAiReply =
    target.role === 'user' &&
    idx + 1 < nextTurns.length &&
    nextTurns[idx + 1].role === 'assistant';

  nextTurns.splice(idx, hasPairedAiReply ? 2 : 1);

  const lastTurn = nextTurns[nextTurns.length - 1];
  const restoredMemory =
    lastTurn?.memorySnapshot !== undefined
      ? [...lastTurn.memorySnapshot]
      : state.memoryFacts;

  return {
    turns: nextTurns,
    memoryFacts: restoredMemory,
    updatedAt: Date.now(),
  };
}

/**
 * Quay lại (Rollback) cả lịch sử hội thoại lẫn bộ nhớ dài hạn về đúng mốc `turnId`
 * (hoặc ngay TRƯỚC `turnId` khi `exclusive = true`, dùng cho tính năng Redo nói lại lượt đó).
 */
export function rollbackThreadState(
  state: ConversationThreadState,
  turnId: string,
  exclusive = false
): ConversationThreadState {
  const idx = state.turns.findIndex((t) => t.id === turnId);
  if (idx < 0) {
    return state;
  }

  const keepCount = exclusive ? Math.max(1, idx) : idx + 1;
  const nextTurns = state.turns.slice(0, keepCount);
  const lastKept = nextTurns[nextTurns.length - 1];
  const restoredMemory =
    lastKept?.memorySnapshot !== undefined
      ? [...lastKept.memorySnapshot]
      : [];

  return {
    turns: nextTurns,
    memoryFacts: restoredMemory,
    updatedAt: Date.now(),
  };
}

function sanitizeThreadsForStorage(
  threads: Record<string, ConversationThreadState>
): Record<string, ConversationThreadState> {
  const sanitized: Record<string, ConversationThreadState> = {};
  for (const [id, state] of Object.entries(threads)) {
    sanitized[id] = {
      memoryFacts: state.memoryFacts.slice(-MAX_MEMORY_FACTS),
      updatedAt: state.updatedAt,
      turns: state.turns.slice(-MAX_PERSISTED_TURNS).map((turn) => ({
        ...turn,
        // Không lưu blob: URL tạm hoặc dataUrl ảnh nặng vào localStorage
        audioUrl: undefined,
        imagePreviewUrl: undefined,
      })),
    };
  }
  return sanitized;
}

export function loadThreadsFromStorage(
  storageKey: string,
  defaults: Record<string, AiReply>
): Record<string, ConversationThreadState> {
  const fallback: Record<string, ConversationThreadState> = {};
  for (const [id, opening] of Object.entries(defaults)) {
    fallback[id] = createInitialThread(id, opening);
  }

  try {
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return fallback;
    const parsed = JSON.parse(raw) as Record<string, Partial<ConversationThreadState>>;
    const merged: Record<string, ConversationThreadState> = { ...fallback };

    for (const [id, opening] of Object.entries(defaults)) {
      const saved = parsed?.[id];
      if (saved && Array.isArray(saved.turns) && saved.turns.length > 0) {
        merged[id] = {
          turns: saved.turns as RoleplayTurn[],
          memoryFacts: Array.isArray(saved.memoryFacts)
            ? saved.memoryFacts.filter((x): x is string => typeof x === 'string')
            : [],
          updatedAt: typeof saved.updatedAt === 'number' ? saved.updatedAt : Date.now(),
        };
      } else {
        merged[id] = createInitialThread(id, opening);
      }
    }
    return merged;
  } catch {
    return fallback;
  }
}

export function saveThreadsToStorage(
  storageKey: string,
  threads: Record<string, ConversationThreadState>
): void {
  try {
    window.localStorage.setItem(storageKey, JSON.stringify(sanitizeThreadsForStorage(threads)));
  } catch {
    // Ignore storage quota errors
  }
}

export function useConversationThreads(
  storageKey: string,
  openingByThreadId: Record<string, AiReply>,
  uiLanguage: UiLanguage = 'vi'
) {
  const [threads, setThreads] = useState<Record<string, ConversationThreadState>>(() =>
    loadThreadsFromStorage(storageKey, openingByThreadId)
  );
  const threadsRef = useRef(threads);
  threadsRef.current = threads;
  const [undoSnapshot, setUndoSnapshot] = useState<ThreadUndoSnapshot | null>(null);
  const t = getT(uiLanguage);

  const commitThreads = useCallback(
    (
      updater: (
        prev: Record<string, ConversationThreadState>
      ) => Record<string, ConversationThreadState>
    ) => {
      const next = updater(threadsRef.current);
      threadsRef.current = next;
      saveThreadsToStorage(storageKey, next);
      setThreads(next);
    },
    [storageKey]
  );

  const appendExchange = useCallback(
    (
      threadId: string,
      userTurn: RoleplayTurn,
      aiTurn: RoleplayTurn,
      newMemoryFacts?: string[]
    ) => {
      setUndoSnapshot(null);
      commitThreads((prev) => {
        const opening = openingByThreadId[threadId] ?? { zh: '你好！', pinyin: 'Nǐ hǎo!', vi: '' };
        const current = prev[threadId] ?? createInitialThread(threadId, opening);
        const updatedMemory = mergeMemoryFacts(current.memoryFacts, newMemoryFacts);

        const stampedUser: RoleplayTurn = {
          ...userTurn,
          memorySnapshot: [...current.memoryFacts],
        };
        const stampedAi: RoleplayTurn = {
          ...aiTurn,
          memorySnapshot: [...updatedMemory],
        };

        return {
          ...prev,
          [threadId]: {
            turns: [...current.turns, stampedUser, stampedAi].slice(-MAX_PERSISTED_TURNS),
            memoryFacts: updatedMemory,
            updatedAt: Date.now(),
          },
        };
      });
    },
    [commitThreads, openingByThreadId]
  );

  const deleteTurnPair = useCallback(
    (threadId: string, turnId: string) => {
      const current = threadsRef.current[threadId];
      if (!current) return;
      setUndoSnapshot({
        threadId,
        label: t.companion.undoDeleteLabel,
        previousState: current,
      });
      commitThreads((prev) => ({
        ...prev,
        [threadId]: deleteTurnPairFromState(current, turnId),
      }));
    },
    [commitThreads, t.companion.undoDeleteLabel]
  );

  const rollbackToTurn = useCallback(
    (threadId: string, turnId: string, exclusive = false, customLabel?: string) => {
      const current = threadsRef.current[threadId];
      if (!current) return;
      setUndoSnapshot({
        threadId,
        label:
          customLabel ??
          (exclusive ? t.companion.undoRedoLabel : t.companion.undoRollbackLabel),
        previousState: current,
      });
      commitThreads((prev) => ({
        ...prev,
        [threadId]: rollbackThreadState(current, turnId, exclusive),
      }));
    },
    [commitThreads, t.companion.undoRedoLabel, t.companion.undoRollbackLabel]
  );

  const resetThread = useCallback(
    (threadId: string, preserveMemory = true) => {
      const current = threadsRef.current[threadId];
      const opening = openingByThreadId[threadId] ?? { zh: '你好！', pinyin: 'Nǐ hǎo!', vi: '' };
      if (current) {
        setUndoSnapshot({
          threadId,
          label: preserveMemory
            ? t.companion.undoResetKeepMem
            : t.companion.undoResetClearMem,
          previousState: current,
        });
      }
      commitThreads((prev) => ({
        ...prev,
        [threadId]: createInitialThread(
          threadId,
          opening,
          preserveMemory ? current?.memoryFacts ?? [] : []
        ),
      }));
    },
    [
      commitThreads,
      openingByThreadId,
      t.companion.undoResetClearMem,
      t.companion.undoResetKeepMem,
    ]
  );

  const removeMemoryFact = useCallback(
    (threadId: string, factIndex: number) => {
      commitThreads((prev) => {
        const current = prev[threadId];
        if (!current) return prev;
        const nextFacts = current.memoryFacts.filter((_, i) => i !== factIndex);
        const nextTurns = current.turns.map((turn, idx) =>
          idx === current.turns.length - 1
            ? { ...turn, memorySnapshot: [...nextFacts] }
            : turn
        );
        return {
          ...prev,
          [threadId]: {
            ...current,
            turns: nextTurns,
            memoryFacts: nextFacts,
            updatedAt: Date.now(),
          },
        };
      });
    },
    [commitThreads]
  );

  const addManualMemoryFact = useCallback(
    (threadId: string, fact: string) => {
      const clean = fact.trim();
      if (!clean) return;
      commitThreads((prev) => {
        const opening = openingByThreadId[threadId];
        const current =
          prev[threadId] ?? (opening ? createInitialThread(threadId, opening) : undefined);
        if (!current) return prev;
        const nextFacts = mergeMemoryFacts(current.memoryFacts, [clean]);
        const nextTurns = current.turns.map((turn, idx) =>
          idx === current.turns.length - 1
            ? { ...turn, memorySnapshot: [...nextFacts] }
            : turn
        );
        return {
          ...prev,
          [threadId]: {
            ...current,
            turns: nextTurns,
            memoryFacts: nextFacts,
            updatedAt: Date.now(),
          },
        };
      });
    },
    [commitThreads, openingByThreadId]
  );

  const undoLastRollback = useCallback(() => {
    if (!undoSnapshot) return;
    const snap = undoSnapshot;
    setUndoSnapshot(null);
    commitThreads((prev) => ({
      ...prev,
      [snap.threadId]: snap.previousState,
    }));
  }, [commitThreads, undoSnapshot]);

  const dismissUndo = useCallback(() => setUndoSnapshot(null), []);

  return {
    threads,
    undoSnapshot,
    appendExchange,
    deleteTurnPair,
    rollbackToTurn,
    resetThread,
    removeMemoryFact,
    addManualMemoryFact,
    undoLastRollback,
    dismissUndo,
  };
}

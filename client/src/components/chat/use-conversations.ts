"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import type { Conversation } from "./types";

const STORAGE_PREFIX = "rag.conversations.";
const MAX_CONVERSATIONS = 100;

type Stored = { conversations: Conversation[]; activeId: string | null };

export function createConversation(): Conversation {
  const now = Date.now();
  return {
    id: crypto.randomUUID(),
    title: "New chat",
    messages: [],
    createdAt: now,
    updatedAt: now,
  };
}

function isConversation(value: unknown): value is Conversation {
  if (!value || typeof value !== "object") return false;
  const c = value as Partial<Conversation>;
  return (
    typeof c.id === "string" &&
    typeof c.title === "string" &&
    Array.isArray(c.messages)
  );
}

function load(key: string): Stored | null {
  try {
    const raw = window.localStorage.getItem(key);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<Stored>;
    const conversations = (parsed.conversations ?? [])
      .filter(isConversation)
      .map((c) => ({
        ...c,
        createdAt: c.createdAt ?? Date.now(),
        updatedAt: c.updatedAt ?? c.createdAt ?? Date.now(),
      }));
    return { conversations, activeId: parsed.activeId ?? null };
  } catch {
    return null;
  }
}

function save(key: string, data: Stored) {
  try {
    const conversations = data.conversations
      .filter((c) => c.messages.length > 0)
      .slice(0, MAX_CONVERSATIONS);
    window.localStorage.setItem(
      key,
      JSON.stringify({ conversations, activeId: data.activeId }),
    );
  } catch {
    // Storage full or unavailable — history just won't persist.
  }
}

function initialState(key: string) {
  const stored = typeof window === "undefined" ? null : load(key);
  const saved = stored?.conversations ?? [];
  const fresh = createConversation();
  const activeId =
    stored?.activeId && saved.some((c) => c.id === stored.activeId)
      ? stored.activeId
      : fresh.id;
  return { key, conversations: [fresh, ...saved], activeId };
}

/** Owns chat history state and persists it per user in localStorage. */
export function useConversations(userKey: string) {
  const storageKey = `${STORAGE_PREFIX}${userKey}`;
  // ChatPage only mounts on the client (after auth hydration), so reading
  // storage during render is safe. Reload when the user (key) changes.
  const [state, setState] = useState(() => initialState(storageKey));
  if (state.key !== storageKey) setState(initialState(storageKey));
  const { conversations, activeId } = state;

  const setConversations = useCallback(
    (next: Conversation[] | ((previous: Conversation[]) => Conversation[])) =>
      setState((s) => ({
        ...s,
        conversations: typeof next === "function" ? next(s.conversations) : next,
      })),
    [],
  );
  const setActiveId = useCallback(
    (id: string) => setState((s) => ({ ...s, activeId: id })),
    [],
  );

  useEffect(() => {
    if (state.key !== storageKey) return;
    save(storageKey, { conversations, activeId });
  }, [state.key, storageKey, conversations, activeId]);

  const active = useMemo(
    () => conversations.find((c) => c.id === activeId) ?? conversations[0],
    [conversations, activeId],
  );

  const create = useCallback(() => {
    const empty = conversations.find((c) => c.messages.length === 0);
    if (empty) {
      setActiveId(empty.id);
      return;
    }
    const conversation = createConversation();
    setConversations((previous) => [conversation, ...previous]);
    setActiveId(conversation.id);
  }, [conversations, setConversations, setActiveId]);

  const update = useCallback((id: string, patch: Partial<Conversation>) => {
    setConversations((previous) =>
      previous.map((c) => (c.id === id ? { ...c, ...patch } : c)),
    );
  }, [setConversations]);

  const rename = useCallback(
    (id: string, title: string) => update(id, { title }),
    [update],
  );

  const remove = useCallback(
    (id: string) => {
      const remaining = conversations.filter((c) => c.id !== id);
      const next = remaining.length > 0 ? remaining : [createConversation()];
      setConversations(next);
      if (!next.some((c) => c.id === activeId)) setActiveId(next[0].id);
    },
    [conversations, activeId, setConversations, setActiveId],
  );

  return {
    conversations,
    active,
    activeId: active.id,
    select: setActiveId,
    create,
    update,
    rename,
    remove,
  };
}

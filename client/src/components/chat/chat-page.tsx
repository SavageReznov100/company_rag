"use client";

import { useEffect, useMemo, useState } from "react";
import { IconLayoutSidebar } from "@tabler/icons-react";
import { toast } from "sonner";
import {
  SidebarInset,
  SidebarProvider,
  SidebarTrigger,
} from "@/components/ui/sidebar";
import type { ChatMessage } from "@/api/connect.types";
import { useChat, useProfile } from "@/api/connect.hooks";
import { useAuth } from "@/components/auth/auth-context";
import { DocumentsPage } from "@/components/documents/documents-page";
import { DepartmentGate } from "@/components/settings/department-gate";
import { SettingsDialog, initialsFor } from "@/components/settings/settings-dialog";
import { ChatSidebar, type View } from "./chat-sidebar";
import { Composer } from "./composer";
import { Conversation, type Thread, type Turn } from "./conversation";
import { groupFor, relativeLabel } from "./time";
import type { ConversationMessage } from "./types";
import { useConversations } from "./use-conversations";

const MISSING_REPLY = "The response failed. Please try again.";

function normalizeMessages(messages: ChatMessage[]): ConversationMessage[] {
  const result: ConversationMessage[] = [];
  for (const message of messages) {
    if (!message.content) continue;
    const role = message.role.toLowerCase();
    if (role === "human" || role === "user") {
      result.push({ role: "user", content: message.content });
    } else if (role === "ai" || role === "assistant") {
      result.push({ role: "assistant", content: message.content });
    }
  }
  return result;
}

function hasAssistantAfterLastUser(messages: ConversationMessage[]): boolean {
  for (let i = messages.length - 1; i >= 0; i -= 1) {
    if (messages[i].role === "assistant") return true;
    if (messages[i].role === "user") return false;
  }
  return false;
}

/** Re-render periodically so relative timestamps stay fresh. */
function useNow(intervalMs = 60_000) {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), intervalMs);
    return () => clearInterval(id);
  }, [intervalMs]);
  return now;
}

export function ChatPage() {
  const { user, signOut } = useAuth();
  const chat = useChat();
  const profile = useProfile();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const store = useConversations(user?.id ?? user?.email ?? "anonymous");
  const { active, conversations } = store;
  const now = useNow();

  const [view, setView] = useState<View>("chat");
  const [draft, setDraft] = useState("");
  const [pendingId, setPendingId] = useState<string | null>(null);

  async function sendMessage(content: string, baseMessages: ConversationMessage[]) {
    const conversationId = active.id;
    const userMessage: ConversationMessage = { role: "user", content };
    const optimisticMessages = [...baseMessages, userMessage];
    const failed: ConversationMessage[] = [
      ...optimisticMessages,
      { role: "assistant", content: MISSING_REPLY, error: true },
    ];

    store.update(conversationId, {
      messages: optimisticMessages,
      title: active.title === "New chat" ? content.slice(0, 48) : active.title,
      updatedAt: Date.now(),
    });
    setPendingId(conversationId);

    try {
      // Checkpoint-authoritative: Postgres (keyed by conversation_id /
      // thread_id) is the sole history store. Send only the new user turn;
      // replace local messages with the checkpoint transcript in the response.
      const response = await chat.mutateAsync({
        conversation_id: conversationId,
        message: content,
      });
      const nextId = response.conversation_id || conversationId;
      const normalized = normalizeMessages(response.messages ?? []);

      let messages: ConversationMessage[];
      if (normalized.length === 0) {
        // Keep the optimistic user turn; do not wipe the thread.
        toast.error("Failed to get a response.");
        messages = failed;
      } else if (!hasAssistantAfterLastUser(normalized)) {
        toast.error("Failed to get a response.");
        messages = [
          ...normalized,
          { role: "assistant", content: MISSING_REPLY, error: true },
        ];
      } else {
        messages = normalized;
      }

      store.update(conversationId, { id: nextId, messages, updatedAt: Date.now() });
      if (nextId !== conversationId) store.select(nextId);
    } catch {
      // Error toast is surfaced by the useChat hook; keep user text visible
      // and show an error bubble instead of a silent blank assistant.
      store.update(conversationId, { messages: failed, updatedAt: Date.now() });
    } finally {
      setPendingId(null);
    }
  }

  function handleSend() {
    const content = draft.trim();
    if (!content || chat.isPending) return;
    setDraft("");
    void sendMessage(content, active.messages);
  }

  function handleRetry() {
    if (chat.isPending) return;
    const messages = active.messages.filter(
      (m, i) => !(m.error && i === active.messages.length - 1),
    );
    const lastUserIndex = messages.findLastIndex((m) => m.role === "user");
    if (lastUserIndex === -1) return;
    void sendMessage(
      messages[lastUserIndex].content,
      messages.slice(0, lastUserIndex),
    );
  }

  function handleNewChat() {
    store.create();
    setDraft("");
    setView("chat");
  }

  function handleSelect(id: string) {
    store.select(id);
    setView("chat");
  }

  const threads: Thread[] = useMemo(
    () =>
      [...conversations]
        .sort((a, b) => b.updatedAt - a.updatedAt)
        .filter((c) => c.messages.length > 0 || c.id === active.id)
        .map((c) => ({
          id: c.id,
          title: c.title || "New chat",
          preview: c.messages[c.messages.length - 1]?.content ?? "",
          updated: relativeLabel(c.updatedAt, now),
          group: groupFor(c.updatedAt, now),
          turns: c.messages.map(
            (message, index): Turn => ({
              id: `${c.id}-${index}`,
              role: message.role === "user" ? "user" : "assistant",
              text: message.content,
              error: message.error,
            }),
          ),
        })),
    [conversations, active.id, now],
  );

  const isPendingHere = pendingId === active.id && chat.isPending;

  const thread: Thread | null = useMemo(() => {
    const found = threads.find((t) => t.id === active.id);
    if (!found) return null;
    if (found.turns.length === 0 && !isPendingHere) return null;
    const turns: Turn[] = [...found.turns];
    if (isPendingHere) {
      turns.push({ id: "pending", role: "assistant", text: "", streaming: true });
    }
    return { ...found, turns };
  }, [threads, active.id, isPendingHere]);

  const email = profile.data?.email ?? user?.email ?? "";
  const displayName =
    profile.data?.preferred_name || profile.data?.full_name || email || "User";
  const initials = initialsFor(profile.data ?? { email, full_name: null, preferred_name: null });

  function handleSignOut() {
    // signOut clears the cookie, chat history and the query cache.
    void signOut();
  }
  const headerTitle =
    view === "documents"
      ? "Documents"
      : active.messages.length > 0
        ? active.title
        : "New chat";

  return (
    <SidebarProvider>
      <ChatSidebar
        activeId={active.id}
        onDelete={store.remove}
        onNew={handleNewChat}
        onRename={store.rename}
        onSelect={handleSelect}
        onOpenSettings={() => setSettingsOpen(true)}
        onSignOut={handleSignOut}
        onViewChange={setView}
        threads={threads.filter((t) => t.turns.length > 0)}
        user={{ name: displayName, email, initials }}
        view={view}
      />
      <SidebarInset className="min-h-0 bg-background">
        <header className="sticky top-0 z-10 flex h-13 shrink-0 items-center gap-2.5 border-b bg-background/85 px-4 backdrop-blur-md">
          <SidebarTrigger className="size-7.5 rounded-lg text-muted-foreground">
            <IconLayoutSidebar className="size-4" stroke={1.8} />
          </SidebarTrigger>
          <h2 className="min-w-0 truncate font-medium text-sm">{headerTitle}</h2>
        </header>

        {view === "documents" ? (
          <DocumentsPage />
        ) : (
          <>
            <Conversation
              onOpen={handleSelect}
              onRetry={handleRetry}
              recent={threads
                .filter((t) => t.turns.length > 0 && t.id !== active.id)
                .slice(0, 3)}
              retryDisabled={chat.isPending}
              thread={thread}
            />
            <Composer
              draft={draft}
              onDraft={setDraft}
              onSend={handleSend}
              streaming={chat.isPending}
            />
          </>
        )}
      </SidebarInset>
      <SettingsDialog onOpenChange={setSettingsOpen} open={settingsOpen} />
      <DepartmentGate open={profile.isSuccess && !profile.data.department} />
    </SidebarProvider>
  );
}

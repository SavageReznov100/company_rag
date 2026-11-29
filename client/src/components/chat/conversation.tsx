"use client";

import { useEffect, useRef, useState } from "react";
import {
  IconAlertCircle,
  IconCheck,
  IconChevronDown,
  IconCopy,
  IconRefresh,
} from "@tabler/icons-react";
import { Button } from "@/components/ui/button";
import {
  MessageScroller,
  MessageScrollerButton,
  MessageScrollerContent,
  MessageScrollerItem,
  MessageScrollerProvider,
  MessageScrollerViewport,
} from "@/components/ui/message-scroller";
import { cn } from "@/lib/utils";
import { Markdown } from "./markdown";
import type { ThreadGroup } from "./time";

export type Turn = {
  id: string;
  role: "user" | "assistant";
  text: string;
  streaming?: boolean;
  error?: boolean;
};

export type Thread = {
  id: string;
  title: string;
  preview: string;
  updated: string;
  group: ThreadGroup;
  pinned?: boolean;
  turns: Turn[];
};

const easeOut = "ease-[cubic-bezier(0.23,1,0.32,1)]";
const press = `${easeOut} transition-[scale,background-color] duration-150 active:scale-[0.96] motion-reduce:active:scale-100`;
const enter = `${easeOut} motion-reduce:slide-in-from-bottom-0 fade-in slide-in-from-bottom-1 animate-in duration-200`;

function CopyButton({ text }: { text: string }) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => () => {
    if (timer.current) clearTimeout(timer.current);
  }, []);

  return (
    <Button
      aria-label={copied ? "Copied" : "Copy"}
      className={cn(press, "size-6.5 rounded-lg text-muted-foreground")}
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(text);
          setCopied(true);
          if (timer.current) clearTimeout(timer.current);
          timer.current = setTimeout(() => setCopied(false), 1500);
        } catch {
          // Clipboard unavailable (e.g. insecure context) — ignore.
        }
      }}
      size="icon-sm"
      variant="ghost"
    >
      {copied ? <IconCheck stroke={2} /> : <IconCopy stroke={1.8} />}
    </Button>
  );
}

type Props = {
  thread: Thread | null;
  recent: Thread[];
  onOpen: (id: string) => void;
  onRetry: () => void;
  retryDisabled?: boolean;
};

export function Conversation({
  thread,
  recent,
  onOpen,
  onRetry,
  retryDisabled,
}: Props) {
  if (!thread) {
    return (
      <div className="flex grow items-center justify-center px-8">
        <div className={cn(enter, "flex w-full max-w-160 flex-col gap-10")}>
          <div className="flex flex-col gap-1.5">
            <h1 className="font-serif text-[44px]/12 tracking-[-0.01em]">
              How can I help you <em className="text-primary">today?</em>
            </h1>
            <p className="text-[15px]/5.5 text-muted-foreground">
              Ask a question about your documents and I&apos;ll search them to find
              an answer.
            </p>
          </div>
          {recent.length > 0 && (
            <div className="flex flex-col">
              <p className="pb-1 font-semibold text-[10px] text-muted-foreground/80 uppercase tracking-[0.08em]">
                Continue
              </p>
              {recent.map((t) => (
                <button
                  className="-mx-2 flex h-13 items-center gap-3.5 rounded-lg not-last:border-border not-last:border-b px-2 text-left transition-colors duration-150 hover:bg-accent/70"
                  key={t.id}
                  onClick={() => onOpen(t.id)}
                  type="button"
                >
                  <span className="flex min-w-0 grow flex-col gap-0.5">
                    <span className="truncate font-medium text-sm/4.5">{t.title}</span>
                    <span className="truncate text-muted-foreground text-xs">
                      {t.preview}
                    </span>
                  </span>
                  <span className="shrink-0 text-muted-foreground text-xs">
                    {t.updated}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>
      </div>
    );
  }

  return (
    <MessageScrollerProvider autoScroll>
      <MessageScroller className="grow">
        <MessageScrollerViewport>
          <MessageScrollerContent className="mx-auto w-full max-w-160 gap-4.5 px-4 pt-6 pb-4">
            {thread.turns.map((turn) =>
              turn.role === "user" ? (
                <MessageScrollerItem
                  className="group/turn flex flex-row-reverse items-center gap-2"
                  key={turn.id}
                  messageId={turn.id}
                >
                  <div className="max-w-105 whitespace-pre-wrap break-words rounded-[20px] rounded-br-md bg-secondary px-4 py-2.5 text-[15px]/5.5 text-secondary-foreground">
                    {turn.text}
                  </div>
                  <div className="flex shrink-0 items-center gap-0.5 opacity-0 transition-opacity group-focus-within/turn:opacity-100 group-hover/turn:opacity-100">
                    <CopyButton text={turn.text} />
                  </div>
                </MessageScrollerItem>
              ) : (
                <MessageScrollerItem
                  className={cn("flex flex-col gap-2.5", turn.streaming && enter)}
                  key={turn.id}
                  messageId={turn.id}
                >
                  {turn.error ? (
                    <div className="flex items-start gap-3 rounded-xl bg-destructive/6 px-4 py-3.5 ring-1 ring-destructive/20">
                      <IconAlertCircle
                        className="mt-px size-4 shrink-0 text-destructive"
                        stroke={2}
                      />
                      <p className="grow text-[13px]/5 text-destructive/80">
                        The response failed. Please try again.
                      </p>
                      {turn.id === thread.turns[thread.turns.length - 1]?.id && (
                        <Button
                          className={cn(press, "-my-1 h-7 gap-1.5 rounded-lg text-[13px]")}
                          disabled={retryDisabled}
                          onClick={onRetry}
                          size="sm"
                          variant="outline"
                        >
                          <IconRefresh className="size-3.5" stroke={2} />
                          Retry
                        </Button>
                      )}
                    </div>
                  ) : (
                    <>
                      {turn.streaming && !turn.text && (
                        <div className="flex items-center gap-2 font-medium text-[13px] text-primary">
                          <span className="size-1.5 animate-pulse rounded-full bg-primary" />
                          <span className="animate-pulse">Thinking…</span>
                        </div>
                      )}
                      {turn.text && <Markdown>{turn.text}</Markdown>}
                      {!turn.streaming && (
                        <div className="-ml-1.5 flex items-center gap-0.5">
                          <CopyButton text={turn.text} />
                        </div>
                      )}
                    </>
                  )}
                </MessageScrollerItem>
              ),
            )}
          </MessageScrollerContent>
        </MessageScrollerViewport>
        <MessageScrollerButton
          className={cn(
            easeOut,
            "bottom-2 h-8 gap-1.5 rounded-full border-border bg-card px-3.5 font-medium text-[13px] shadow-xs transition-[translate,scale,opacity,background-color]",
          )}
          size="sm"
          variant="outline"
        >
          <IconChevronDown className="size-3.5" stroke={2} />
          Jump to latest
        </MessageScrollerButton>
      </MessageScroller>
    </MessageScrollerProvider>
  );
}

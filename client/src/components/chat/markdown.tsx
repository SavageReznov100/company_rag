"use client";

import { memo } from "react";
import ReactMarkdown, { type Components } from "react-markdown";
import remarkGfm from "remark-gfm";
import { cn } from "@/lib/utils";

/** react-markdown passes its AST `node`; keep it off the DOM element. */
function omitNode<P extends object>(props: P): Omit<P, "node"> {
  const { node, ...rest } = props as P & { node?: unknown };
  void node;
  return rest;
}

const components: Components = {
  p: (rest) => <p className="my-2 first:mt-0 last:mb-0" {...omitNode(rest)} />,
  h1: (rest) => (
    <h1 className="mt-5 mb-2 font-semibold text-xl first:mt-0" {...omitNode(rest)} />
  ),
  h2: (rest) => (
    <h2 className="mt-5 mb-2 font-semibold text-lg first:mt-0" {...omitNode(rest)} />
  ),
  h3: (rest) => (
    <h3 className="mt-4 mb-1.5 font-semibold text-base first:mt-0" {...omitNode(rest)} />
  ),
  ul: (rest) => (
    <ul className="my-2 list-disc space-y-1 pl-5 marker:text-muted-foreground" {...omitNode(rest)} />
  ),
  ol: (rest) => (
    <ol className="my-2 list-decimal space-y-1 pl-5 marker:text-muted-foreground" {...omitNode(rest)} />
  ),
  li: (rest) => <li className="pl-0.5" {...omitNode(rest)} />,
  a: (rest) => (
    <a
      className="font-medium text-primary underline decoration-primary/35 underline-offset-3 transition-colors hover:decoration-primary"
      rel="noreferrer"
      target="_blank"
      {...omitNode(rest)}
    />
  ),
  blockquote: (rest) => (
    <blockquote
      className="my-3 border-l-2 border-primary/50 pl-3 text-muted-foreground italic"
      {...omitNode(rest)}
    />
  ),
  hr: () => <hr className="my-4 border-border" />,
  pre: ({ className, ...rest }) => (
    <pre
      className={cn(
        "my-3 overflow-x-auto rounded-lg border bg-card px-3.5 py-3 font-mono text-[13px]/5",
        className,
      )}
      {...omitNode(rest)}
    />
  ),
  code: ({ className, ...rest }) => {
    const isBlock = /language-/.test(className ?? "");
    return (
      <code
        className={cn(
          isBlock
            ? "font-mono"
            : "rounded bg-secondary px-1 py-0.5 font-mono text-[0.9em] text-[color-mix(in_oklch,var(--primary),var(--foreground)_35%)]",
          className,
        )}
        {...omitNode(rest)}
      />
    );
  },
  table: (rest) => (
    <div className="my-3 overflow-x-auto rounded-lg border bg-card">
      <table className="w-full border-collapse text-sm" {...omitNode(rest)} />
    </div>
  ),
  th: (rest) => (
    <th className="border-b bg-secondary/60 px-3 py-2 text-left font-medium" {...omitNode(rest)} />
  ),
  td: (rest) => (
    <td className="border-b px-3 py-2 align-top [tr:last-child_&]:border-b-0" {...omitNode(rest)} />
  ),
};

export const Markdown = memo(function Markdown({ children }: { children: string }) {
  return (
    <div className="min-w-0 break-words text-[15px]/6">
      <ReactMarkdown components={components} remarkPlugins={[remarkGfm]}>
        {children}
      </ReactMarkdown>
    </div>
  );
});

"use client";

import { useMemo, useState } from "react";
import {
  IconAlertCircle,
  IconFileText,
  IconSearch,
  IconUpload,
} from "@tabler/icons-react";
import { useDocuments } from "@/api/connect.hooks";
import type { Document } from "@/api/connect.types";
import { UploadDialog } from "@/components/forms/upload-dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Skeleton } from "@/components/ui/skeleton";
import { selectClass } from "@/components/settings/department-gate";
import { cn } from "@/lib/utils";

const ALL = "__all__";

export function DocumentsPage() {
  const { data, isLoading, isError, refetch, isFetching } = useDocuments();
  const [query, setQuery] = useState("");
  const [department, setDepartment] = useState(ALL);
  const [uploadOpen, setUploadOpen] = useState(false);
  const [target, setTarget] = useState<Document | null>(null);

  const departments = useMemo(
    () =>
      Array.from(new Set((data ?? []).map((d) => d.department).filter(Boolean))).sort(),
    [data],
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (data ?? []).filter(
      (d) =>
        (department === ALL || d.department === department) &&
        (!q || d.title.toLowerCase().includes(q)),
    );
  }, [data, query, department]);

  function openUpload(doc: Document | null) {
    setTarget(doc);
    setUploadOpen(true);
  }

  return (
    <div className="flex min-h-0 grow flex-col overflow-y-auto">
      <div className="mx-auto flex w-full max-w-200 flex-col gap-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="flex flex-col gap-1">
            <h1 className="font-serif text-4xl/10">Documents</h1>
            <p className="text-muted-foreground text-sm">
              Everything the assistant can search when answering.
              {data && ` ${data.length} document${data.length === 1 ? "" : "s"}.`}
            </p>
          </div>
          <Button className="gap-1.5" onClick={() => openUpload(null)}>
            <IconUpload className="size-4" stroke={2} />
            Upload
          </Button>
        </div>

        <div className="flex flex-col gap-2 sm:flex-row">
          <div className="relative grow">
            <IconSearch
              className="-translate-y-1/2 pointer-events-none absolute top-1/2 left-2.5 size-4 text-muted-foreground"
              stroke={1.8}
            />
            <Input
              aria-label="Search documents"
              className="bg-card pl-8"
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search by title…"
              value={query}
            />
          </div>
          <select
            aria-label="Filter by department"
            className={cn(selectClass, "sm:w-48")}
            onChange={(e) => setDepartment(e.target.value)}
            value={department}
          >
            <option value={ALL}>All departments</option>
            {departments.map((d) => (
              <option key={d} value={d}>
                {d}
              </option>
            ))}
          </select>
        </div>

        <div className="overflow-hidden rounded-xl border bg-card shadow-[0_1px_2px_oklch(0.3_0.04_60/0.04)]">
          {isLoading ? (
            <ul className="divide-y">
              {Array.from({ length: 5 }).map((_, i) => (
                <li className="flex items-center gap-3 px-4 py-3" key={i}>
                  <Skeleton className="size-8 rounded-lg" />
                  <div className="flex grow flex-col gap-1.5">
                    <Skeleton className="h-3.5 w-1/2" />
                    <Skeleton className="h-3 w-1/4" />
                  </div>
                </li>
              ))}
            </ul>
          ) : isError ? (
            <div className="flex flex-col items-center gap-3 px-4 py-12 text-center">
              <IconAlertCircle className="size-6 text-destructive" stroke={1.8} />
              <p className="text-sm">Couldn’t load documents.</p>
              <Button
                disabled={isFetching}
                onClick={() => refetch()}
                size="sm"
                variant="outline"
              >
                Try again
              </Button>
            </div>
          ) : filtered.length === 0 ? (
            <div className="flex flex-col items-center gap-2 px-4 py-12 text-center">
              <IconFileText className="size-6 text-muted-foreground" stroke={1.6} />
              <p className="font-medium text-sm">
                {data?.length ? "No matching documents" : "No documents yet"}
              </p>
              <p className="text-muted-foreground text-sm">
                {data?.length
                  ? "Try a different search or department."
                  : "Upload a PDF or Word file to get started."}
              </p>
            </div>
          ) : (
            <ul className="divide-y">
              {filtered.map((doc) => (
                <li
                  className="flex items-center gap-3 px-4 py-3 transition-colors duration-150 hover:bg-accent/40"
                  key={doc.doc_id}
                >
                  <div className="flex size-8 shrink-0 items-center justify-center rounded-lg bg-accent text-primary">
                    <IconFileText className="size-4" stroke={1.8} />
                  </div>
                  <div className="flex min-w-0 grow flex-col gap-1">
                    <span className="truncate font-medium text-sm" title={doc.title}>
                      {doc.title}
                    </span>
                    <span className="flex items-center gap-1.5 text-muted-foreground text-xs">
                      {doc.department && (
                        <span className="truncate rounded-md bg-secondary px-1.5 py-0.5 font-medium text-foreground/80">
                          {doc.department}
                        </span>
                      )}
                      <span className="shrink-0">v{doc.current_version}</span>
                    </span>
                  </div>
                  <Button
                    className="shrink-0 gap-1.5"
                    aria-label={`Upload new version of ${doc.title}`}
                    onClick={() => openUpload(doc)}
                    size="sm"
                    variant="ghost"
                  >
                    <IconUpload className="size-3.5" stroke={2} />
                    <span className="hidden sm:inline">New version</span>
                  </Button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <UploadDialog
        onOpenChange={setUploadOpen}
        open={uploadOpen}
        targetDocument={target}
      />
    </div>
  );
}

"use client";

import React, {
  useCallback,
  useRef,
  useState,
} from "react";
import { Loader2, Paperclip, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import {
  useGetDocuments,
  useGetUserMemory,
  useUploadDocument,
} from "@/api/connect.hooks";
import { connectApi } from "@/api/connect.api";
import type { Document } from "@/api/connect.types";

type UploadStatus = "idle" | "uploading" | "error";

interface UploadError {
  message: string;
  code: string;
}

interface FileUploadProps {
  onUploadSuccess?: () => void;
  onUploadError?: () => void;
  /** Upload as a new version of this document; hides the version picker. */
  targetDocument?: Document;
}

const ACCEPTED_FILE_TYPES = [".pdf", ".docx"];
const MAX_FILE_SIZE = 10 * 1024 * 1024;

function validateFile(f: File): UploadError | null {
  const name = f.name.toLowerCase();
  const dot = name.lastIndexOf(".");
  const extension = dot === -1 ? "" : name.slice(dot);

  if (!ACCEPTED_FILE_TYPES.includes(extension)) {
    return {
      code: "INVALID_TYPE",
      message: `Invalid file type. Only ${ACCEPTED_FILE_TYPES.join(", ").toUpperCase()} are supported.`,
    };
  }

  if (f.size > MAX_FILE_SIZE) {
    return {
      code: "FILE_TOO_LARGE",
      message: `File is too large. Max size is ${MAX_FILE_SIZE / 1024 / 1024} MB.`,
    };
  }

  return null;
}

export default function FileUpload({
  onUploadSuccess,
  onUploadError,
  targetDocument,
}: FileUploadProps = {}) {
  const [file, setFile] = useState<File | null>(null);
  const [status, setStatus] = useState<UploadStatus>("idle");
  const [progress, setProgress] = useState(0);
  const [error, setError] = useState<UploadError | null>(null);
  const [isNewVersion, setIsNewVersion] = useState(false);
  const [department, setDepartment] = useState("");
  const [selectedDocument, setSelectedDocument] = useState<Document | null>(null);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const { mutateAsync: uploadDocument, isPending } = useUploadDocument();
  const { data: userMemory } = useGetUserMemory();
  // Default the department filter from the user's semantic memory.
  const effectiveDepartment = department || userMemory?.department || "";
  const { data: documents, isLoading: isLoadingDocuments } = useGetDocuments(
    effectiveDepartment || undefined,
  );


  const handleChange = useCallback(
    (event: React.ChangeEvent<HTMLInputElement>) => {
      const selected = event.target.files?.[0];
      if (!selected) return;

      const validation = validateFile(selected);
      if (validation) {
        setError(validation);
        setStatus("error");
        setFile(null);
        return;
      }

      setError(null);
      setStatus("idle");
      setProgress(0);
      setFile(selected);
    },
    [],
  );

  const openPicker = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const reset = useCallback(() => {
    setFile(null);
    setStatus("idle");
    setProgress(0);
    setError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  }, []);

  const handleAttach = useCallback(async () => {
    if (!file) return;

    setStatus("uploading");
    setProgress(0);

    try {
      await uploadDocument({
        file,
        onProgress: (loaded, total) => {
          setProgress(Math.round((loaded / total) * 100));
        },
        docId:
          targetDocument?.doc_id ??
          (isNewVersion && selectedDocument ? selectedDocument.doc_id : undefined),
      });
      setProgress(100);
      onUploadSuccess?.();
    } catch {
      setStatus("error");
      setError({
        code: "UPLOAD_FAILED",
        message: "Upload failed. Please try again.",
      });
      onUploadError?.();
    } finally {
      setProgress(0);
    }
  }, [
    file,
    uploadDocument,
    isNewVersion,
    selectedDocument,
    targetDocument,
    onUploadSuccess,
    onUploadError,
  ]);

  return (
    <div className="flex w-full flex-col gap-3">
      <input
        ref={fileInputRef}
        id="file-upload-input"
        type="file"
        accept={ACCEPTED_FILE_TYPES.join(",")}
        onChange={handleChange}
        className="hidden"
      />

      <Button
        aria-label="Attach document"
        disabled={status === "uploading"}
        variant="outline"
        size="sm"
        onClick={openPicker}
        className={cn(
          "w-full justify-between",
          status === "error" && "border-destructive/50",
        )}
      >
        <Paperclip className="size-4 text-muted-foreground" />
        <span className="text-sm text-foreground">
          {error ? "Select a document" : "Attach document"}
        </span>
        <span className="text-xs text-muted-foreground">
          {ACCEPTED_FILE_TYPES.join(", ").toUpperCase()} &bull; up to 10 MB
        </span>
      </Button>

      {file && (
        <div className="flex flex-col gap-2">
          <div
            className={cn(
              "inline-flex items-center gap-2 rounded-full border px-3 py-1.5 text-xs",
              "bg-muted border-border text-foreground",
            )}
          >
            <Paperclip className="size-3.5 text-muted-foreground" />
            <span className="truncate" title={file.name}>
              {file.name}
            </span>
            <span className="text-muted-foreground">
              {(file.size / 1024 / 1024).toFixed(2)} MB
            </span>
            <Button
              aria-label="Remove attachment"
              size="icon-xs"
              variant="destructive"
              onClick={(event) => {
                event.stopPropagation();
                reset();
              }}
            >
              <X />
            </Button>
          </div>

          {!targetDocument && (
          <div className="flex items-center gap-2">
            <input
              id="is-new-version"
              type="checkbox"
              checked={isNewVersion}
              onChange={(e) => {
                setIsNewVersion(e.target.checked);
                if (!e.target.checked) {
                  setSelectedDocument(null);
                  setDepartment("");
                }
              }}
              className="rounded border-input bg-background text-sm ring-offset-background file:border-0 file:py-0 file:placeholder:text-muted-foreground file:focus-within:outline-none placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50"
            />
            <label htmlFor="is-new-version" className="text-sm text-foreground cursor-pointer select-none">
              This is a new version of an existing document
            </label>
          </div>
          )}

          {isNewVersion && !targetDocument && (
            <div className="flex flex-col gap-2">
              <label className="text-xs font-medium text-muted-foreground">
                Department (to filter existing documents)
              </label>
              <Input
                type="text"
                value={effectiveDepartment}
                onChange={(e) => setDepartment(e.target.value)}
                placeholder="e.g. General"
              />
              <label className="text-xs font-medium text-muted-foreground">
                Select existing document
              </label>
              <select
                value={selectedDocument?.doc_id || ""}
                onChange={async (e) => {
                  const docId = e.target.value;
                  if (!docId) {
                    setSelectedDocument(null);
                    return;
                  }
                  const doc = documents?.find((d) => d.doc_id === docId) ?? null;
                  setSelectedDocument(doc);
                  // Fetch full document details from backend
                  try {
                    const fullDoc = await connectApi.getDocument(docId);
                    setSelectedDocument(fullDoc);
                  } catch {
                    // Keep the locally found doc if backend fetch fails
                  }
                }}
                disabled={isLoadingDocuments || !documents?.length}
                className="h-8 w-full rounded-lg border border-input bg-transparent px-2.5 text-sm outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
              >
                <option value="">-- Choose a document --</option>
                {documents?.map((doc) => (
                  <option key={doc.doc_id} value={doc.doc_id}>
                    {doc.title} (v{doc.current_version})
                  </option>
                ))}
              </select>
              {isLoadingDocuments && (
                <span className="text-xs text-muted-foreground">Loading documents…</span>
              )}
              {!isLoadingDocuments && documents?.length === 0 && effectiveDepartment && (
                <span className="text-xs text-muted-foreground">
                  No documents found for department &ldquo;{effectiveDepartment}&rdquo;.
                </span>
              )}
            </div>
          )}

          {status === "uploading" && (
            <div className="w-full">
              <div className="flex justify-between text-xs text-muted-foreground mb-1">
                <span>Uploading…</span>
                <span>{progress}%</span>
              </div>
              <div className="h-1.5 w-full rounded-full bg-border overflow-hidden">
                <div
                  className="h-full bg-primary transition-all duration-300"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          <div className="flex gap-2 w-full">
            <Button
              variant="outline"
              onClick={reset}
              disabled={isPending || status === "uploading" || !file}
              className="flex-1"
            >
              Cancel
            </Button>
            <Button
              disabled={isPending || status === "uploading" || !file}
              onClick={handleAttach}
              className="flex-1"
            >
              {isPending ? (
                <>
                  <Loader2 className="size-3.5 mr-1.5 animate-spin" />
                  Uploading…
                </>
              ) : (
                "Upload"
              )}
            </Button>
          </div>
        </div>
      )}

      {error && (
        <div
          className={cn(
            "rounded-lg border px-3 py-2 text-xs",
            "border-destructive/20 bg-destructive/5 text-destructive",
          )}
        >
          {error.message}
        </div>
      )}
    </div>
  );
}

FileUpload.displayName = "FileUpload";
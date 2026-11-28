"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import type { Document } from "@/api/connect.types";
import FileUpload from "./fileupload";

type Props = {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  /** When set, the upload becomes a new version of this document. */
  targetDocument?: Document | null;
};

export function UploadDialog({ open, onOpenChange, targetDocument }: Props) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>
            {targetDocument ? "Upload new version" : "Upload document"}
          </DialogTitle>
          <DialogDescription>
            {targetDocument
              ? `Replace “${targetDocument.title}” (currently v${targetDocument.current_version}) with a new PDF or Word file.`
              : "Ingest a PDF or Word document into your knowledge base."}
          </DialogDescription>
        </DialogHeader>
        <FileUpload
          key={targetDocument?.doc_id ?? "new"}
          onUploadSuccess={() => onOpenChange(false)}
          targetDocument={targetDocument ?? undefined}
        />
      </DialogContent>
    </Dialog>
  );
}

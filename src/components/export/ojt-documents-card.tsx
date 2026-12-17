"use client";

import {
  AlertCircle,
  ChevronDown,
  ExternalLink,
  FileText,
  Loader2,
  Trash2,
  Upload,
} from "lucide-react";
import { useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  MAX_DOCUMENT_BYTES,
  OJT_DOCUMENT_CATEGORIES,
  OJT_DOCUMENT_CATEGORY_LABELS,
  type OjtDocumentItem,
} from "@/lib/documents/constants";
import { loadBrowserSupabaseClient } from "@/lib/supabase/lazy-client";
import { toManilaDateParts } from "@/lib/time";
import { confirmAction } from "@/lib/ui/confirm";
import { toast } from "@/lib/ui/toast";
import { cn } from "@/lib/utils";
import type { OjtDocumentCategory } from "@/types/database.types";

interface OjtDocumentsCardProps {
  initialDocuments: OjtDocumentItem[];
  currentUserId: string;
  isAdmin: boolean;
  canViewAll?: boolean;
  embedded?: boolean;
  onCountChange?: (count: number) => void;
}

function formatDocSize(bytes: number): string {
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function OjtDocumentsCard({
  initialDocuments,
  currentUserId,
  isAdmin,
  canViewAll = isAdmin,
  embedded = false,
  onCountChange,
}: OjtDocumentsCardProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [open, setOpen] = useState(initialDocuments.length > 0 || embedded);
  const [documents, setDocuments] = useState<OjtDocumentItem[]>(initialDocuments);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [title, setTitle] = useState("");
  const [category, setCategory] = useState<OjtDocumentCategory>("dtr");
  const [isUploading, setIsUploading] = useState(false);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [errorMessage, setErrorMessage] = useState("");

  function handleFilePicked(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0] ?? null;
    event.target.value = "";
    if (!file) return;
    setErrorMessage("");
    if (
      file.type !== "application/pdf" &&
      !file.name.toLowerCase().endsWith(".pdf")
    ) {
      setErrorMessage("Only PDF files are supported.");
      return;
    }
    if (file.size === 0 || file.size > MAX_DOCUMENT_BYTES) {
      setErrorMessage("PDF must be 10 MB or smaller.");
      return;
    }
    setSelectedFile(file);
    if (!title.trim()) {
      setTitle(file.name.replace(/\.pdf$/i, "").slice(0, 120));
    }
  }

  async function handleUpload(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedFile) return;
    setIsUploading(true);
    setErrorMessage("");

    try {
      const presignRes = await fetch("/api/documents/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fileName: selectedFile.name,
          sizeBytes: selectedFile.size,
          mimeType: "application/pdf",
        }),
      });
      const presignData = (await presignRes.json()) as {
        bucket?: string;
        storageKey?: string;
        uploadToken?: string;
        error?: string;
      };
      if (
        !presignRes.ok ||
        !presignData.bucket ||
        !presignData.storageKey ||
        !presignData.uploadToken
      ) {
        setErrorMessage(presignData.error ?? "Unable to prepare PDF upload.");
        setIsUploading(false);
        return;
      }

      const supabase = await loadBrowserSupabaseClient();
      const { error: uploadErr } = await supabase.storage
        .from(presignData.bucket)
        .uploadToSignedUrl(
          presignData.storageKey,
          presignData.uploadToken,
          selectedFile,
          {
            contentType: "application/pdf",
            cacheControl: "31536000",
          },
        );

      if (uploadErr) {
        setErrorMessage(
          "Upload failed. Please check your connection and try again.",
        );
        setIsUploading(false);
        return;
      }

      const commitRes = await fetch("/api/documents", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          storageKey: presignData.storageKey,
          title: title.trim() || selectedFile.name.replace(/\.pdf$/i, ""),
          category,
          fileName: selectedFile.name,
          sizeBytes: selectedFile.size,
          mimeType: "application/pdf",
        }),
      });
      const commitData = (await commitRes.json()) as {
        document?: OjtDocumentItem;
        error?: string;
      };
      if (!commitRes.ok || !commitData.document) {
        setErrorMessage(commitData.error ?? "Unable to save document.");
        setIsUploading(false);
        return;
      }

      const nextDocs = [commitData.document, ...documents];
      setDocuments(nextDocs);
      onCountChange?.(nextDocs.length);
      setSelectedFile(null);
      setTitle("");
      toast.success("Document uploaded", {
        description: commitData.document.title,
        id: "ojt-doc-action",
      });
    } catch {
      setErrorMessage("Network error while uploading PDF.");
    } finally {
      setIsUploading(false);
    }
  }

  function handleOpenDocument(docId: string) {
    setErrorMessage("");
    window.open(
      `/api/documents/${encodeURIComponent(docId)}?open=1`,
      "_blank",
      "noopener,noreferrer",
    );
  }

  async function handleDeleteDocument(doc: OjtDocumentItem) {
    const confirmed = await confirmAction({
      title: "Delete PDF document?",
      description:
        "This file will be permanently removed from your OJT document vault.",
      meta: `${doc.title} · ${doc.file_name}`,
      confirmLabel: "Delete PDF",
      tone: "destructive",
    });
    if (!confirmed) return;

    setBusyId(doc.id);
    setErrorMessage("");
    try {
      const res = await fetch(`/api/documents/${doc.id}`, { method: "DELETE" });
      const data = (await res.json()) as { error?: string };
      if (!res.ok) {
        setErrorMessage(data.error ?? "Unable to delete document.");
      } else {
        const nextDocs = documents.filter((item) => item.id !== doc.id);
        setDocuments(nextDocs);
        onCountChange?.(nextDocs.length);
        toast.info("Document deleted", { id: "ojt-doc-action" });
      }
    } catch {
      setErrorMessage("Network error deleting document.");
    } finally {
      setBusyId(null);
    }
  }

  const vaultBody = (
    <div className={cn("space-y-4", !embedded && "border-t border-border/80 p-4 sm:p-5")}>
      <form onSubmit={handleUpload} className="space-y-2.5">
        <input
          ref={fileInputRef}
          type="file"
          accept="application/pdf,.pdf"
          disabled={isUploading}
          onChange={handleFilePicked}
          className="sr-only"
        />

        <button
          type="button"
          disabled={isUploading}
          onClick={() => fileInputRef.current?.click()}
          className="flex w-full items-center justify-between gap-3 rounded-xl border border-dashed border-border bg-subtle/35 px-3.5 py-3 text-left transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50 [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/55"
        >
          <div className="flex min-w-0 items-center gap-2.5">
            <span
              aria-hidden="true"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-surface text-primary ring-1 ring-inset ring-border"
            >
              <Upload className="h-4 w-4" />
            </span>
            <div className="min-w-0">
              <p className="truncate text-xs font-semibold text-foreground">
                {selectedFile ? selectedFile.name : "Attach signed PDF"}
              </p>
              <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
                {selectedFile
                  ? `${formatDocSize(selectedFile.size)} · Ready to upload`
                  : "Signed DTRs, certificates, or evaluations · max 10 MB"}
              </p>
            </div>
          </div>
          <span className="shrink-0 rounded-md border border-border bg-surface px-2 py-1 text-[11px] font-medium text-foreground">
            {selectedFile ? "Change" : "Browse"}
          </span>
        </button>

        {selectedFile ? (
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <Input
              type="text"
              required
              maxLength={120}
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="Document title"
              className="h-9 text-base sm:h-8 sm:flex-1 sm:text-xs"
            />
            <select
              aria-label="Document category"
              value={category}
              onChange={(e) => setCategory(e.target.value as OjtDocumentCategory)}
              className="select-field h-9 rounded-lg border border-border bg-input px-2.5 text-base font-medium text-foreground sm:h-8 sm:text-xs"
            >
              {OJT_DOCUMENT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {OJT_DOCUMENT_CATEGORY_LABELS[cat]}
                </option>
              ))}
            </select>
            <Button
              type="submit"
              size="sm"
              disabled={isUploading}
              className="h-9 shrink-0 sm:h-8"
            >
              {isUploading ? (
                <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
              ) : null}
              Upload
            </Button>
          </div>
        ) : null}

        {errorMessage ? (
          <p
            role="alert"
            className="inline-flex items-center gap-1.5 text-xs text-destructive"
          >
            <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            {errorMessage}
          </p>
        ) : null}
      </form>

      {documents.length === 0 ? (
        <div className="rounded-xl border border-dashed border-border bg-subtle/20 px-4 py-6 text-center text-xs text-muted-foreground">
          No PDF documents stored yet.
        </div>
      ) : (
        <ul className="divide-y divide-border overflow-hidden rounded-xl border border-border bg-surface">
          {documents.map((doc) => {
            const canDelete = doc.user_id === currentUserId || isAdmin;
            const isBusy = busyId === doc.id;
            return (
              <li
                key={doc.id}
                className="flex items-center justify-between gap-3 px-3.5 py-2.5 text-xs"
              >
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="truncate font-medium text-foreground">
                      {doc.title}
                    </span>
                    <span className="rounded-full bg-subtle px-2 py-0.5 text-[10px] font-medium text-muted-foreground">
                      {OJT_DOCUMENT_CATEGORY_LABELS[doc.category]}
                    </span>
                  </div>
                  <p className="mt-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
                    {canViewAll && doc.user_id !== currentUserId
                      ? `${doc.authorName} · `
                      : ""}
                    {formatDocSize(doc.size_bytes)} ·{" "}
                    {toManilaDateParts(new Date(doc.created_at)).logDate}
                  </p>
                </div>

                <div className="flex shrink-0 items-center gap-1">
                  <button
                    type="button"
                    disabled={isBusy}
                    onClick={() => handleOpenDocument(doc.id)}
                    aria-label={`Open ${doc.title}`}
                    className="inline-flex h-8 items-center gap-1 rounded-md border border-border bg-canvas px-2 text-xs font-medium text-foreground transition-colors hover:bg-subtle disabled:opacity-50"
                  >
                    {isBusy ? (
                      <Loader2 className="h-3 w-3 animate-spin" aria-hidden="true" />
                    ) : (
                      <ExternalLink className="h-3 w-3" aria-hidden="true" />
                    )}
                    Open
                  </button>
                  {canDelete ? (
                    <button
                      type="button"
                      disabled={isBusy}
                      onClick={() => void handleDeleteDocument(doc)}
                      aria-label={`Delete ${doc.title}`}
                      className="inline-flex h-8 w-8 items-center justify-center rounded-md text-muted-foreground transition-colors hover:bg-subtle hover:text-destructive disabled:opacity-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  ) : null}
                </div>
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );

  if (embedded) {
    return vaultBody;
  }

  return (
    <section className="no-print overflow-hidden rounded-xl border border-border bg-surface">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((prev) => !prev)}
        className="flex w-full items-center justify-between gap-2 px-4 py-3 text-left transition-colors hover:bg-subtle/40 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
      >
        <div className="flex items-center gap-2">
          <FileText className="h-4 w-4 shrink-0 text-primary" aria-hidden="true" />
          <span className="text-sm font-semibold text-foreground">
            OJT Documents (PDF)
          </span>
          <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[11px] text-muted-foreground tabular-nums">
            {documents.length}
          </span>
        </div>
        <ChevronDown
          className={cn(
            "h-4 w-4 shrink-0 text-muted-foreground transition-transform duration-150",
            open && "rotate-180",
          )}
          aria-hidden="true"
        />
      </button>

      {open ? vaultBody : null}
    </section>
  );
}

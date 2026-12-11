"use client";

import { ImagePlus, Plus } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  compact?: boolean;
}

export function UploadDropzone({
  onFilesSelected,
  disabled = false,
  compact = false,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  function handleChange(event: ChangeEvent<HTMLInputElement>) {
    const files = Array.from(event.target.files ?? []);
    if (files.length > 0) {
      onFilesSelected(files);
    }
    event.target.value = "";
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (!disabled) {
      setIsDragging(true);
    }
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) {
      return;
    }
    setIsDragging(false);
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault();
    setIsDragging(false);
    if (disabled) {
      return;
    }
    const files = Array.from(event.dataTransfer.files ?? []);
    if (files.length > 0) {
      onFilesSelected(files);
    }
  }

  function openPicker() {
    if (!disabled) {
      inputRef.current?.click();
    }
  }

  return (
    <div
      role={compact ? undefined : "button"}
      aria-label={compact ? undefined : "Choose documentation photos"}
      tabIndex={compact || disabled ? undefined : 0}
      onClick={compact ? undefined : openPicker}
      onKeyDown={
        compact
          ? undefined
          : (event) => {
              if (event.key === "Enter" || event.key === " ") {
                event.preventDefault();
                openPicker();
              }
            }
      }
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "rounded-2xl border-2 border-dashed border-border/90 bg-subtle/35 transition-[border-color,background-color] duration-200 ease-[var(--ease-out)] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-soft/25",
        compact
          ? "flex flex-col items-start justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
          : "flex min-h-44 cursor-pointer flex-col items-center justify-center px-5 py-7 text-center sm:min-h-60 sm:px-6 sm:py-11",
        isDragging && "border-primary bg-accent-soft/50",
        disabled && "cursor-not-allowed opacity-60",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onClick={(event) => event.stopPropagation()}
        onChange={handleChange}
        className="sr-only"
      />

      {compact ? (
        <>
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-border bg-surface text-foreground transition-colors duration-150",
                isDragging && "border-primary text-primary",
              )}
            >
              <ImagePlus className="h-4 w-4" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-medium text-foreground">
                {isDragging ? "Drop to add photos" : "Add more photos"}
              </p>
              <p className="font-mono text-xs text-muted-foreground">
                JPG, PNG, WebP
              </p>
            </div>
          </div>

          <Button
            type="button"
            variant="outline"
            onClick={(event) => {
              event.stopPropagation();
              openPicker();
            }}
            disabled={disabled}
            className="w-full sm:w-auto"
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            Add photos
          </Button>
        </>
      ) : (
        <>
          <div
            className={cn(
              "flex h-12 w-12 items-center justify-center rounded-2xl bg-accent-soft text-primary transition-transform duration-200",
              isDragging && "scale-105",
            )}
          >
            <ImagePlus className="h-5 w-5" aria-hidden="true" />
          </div>

          <p className="mt-4 text-[15px] font-semibold tracking-[-0.01em] text-foreground">
            {isDragging ? (
              "Drop photos to queue"
            ) : (
              <>
                <span className="sm:hidden">Add shift photos</span>
                <span className="hidden sm:inline">Drop shift photos here</span>
              </>
            )}
          </p>
          <p className="mt-1 max-w-sm text-xs text-muted-foreground">
            <span className="sm:hidden">
              Tap to choose photos from your camera roll or files. Auto-dated in
              Manila time.
            </span>
            <span className="hidden sm:inline">
              Click anywhere or drag files in. Photos are auto-dated in Manila
              time and sized cleanly before upload.
            </span>
          </p>
          <p className="mt-2 font-mono text-[11px] text-muted-foreground">
            JPG, PNG, WebP · Multiple photos supported
          </p>

          <div className="mt-5">
            <span
              aria-hidden="true"
              className={buttonVariants({ className: "px-5" })}
            >
              Choose photos
            </span>
          </div>
        </>
      )}
    </div>
  );
}

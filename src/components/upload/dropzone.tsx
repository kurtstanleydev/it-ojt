"use client";

import { ImagePlus, Plus } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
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
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "rounded-2xl border-2 border-dashed border-border/90 bg-subtle/35 transition-[border-color,background-color] duration-200 ease-[var(--ease-out)] [@media(hover:hover)_and_(pointer:fine)]:hover:border-primary/45 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-accent-soft/25",
        compact
          ? "flex flex-col items-start justify-between gap-3 px-4 py-3.5 sm:flex-row sm:items-center"
          : "flex min-h-64 flex-col items-center justify-center px-6 py-12 text-center",
        isDragging && "border-primary bg-accent-soft/50",
        disabled && "opacity-60",
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept="image/*,.heic,.heif"
        multiple
        disabled={disabled}
        onChange={handleChange}
        className="sr-only"
        aria-label="Choose documentation photos"
      />

      {compact ? (
        <>
          <div className="flex items-center gap-3">
            <span
              className={cn(
                "flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-border bg-secondary text-foreground transition-colors duration-150",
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
            onClick={openPicker}
            disabled={disabled}
            className="w-full min-h-11 active:scale-[0.97] sm:w-auto"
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
            {isDragging ? "Drop photos to queue" : "Drop shift photos here"}
          </p>
          <p className="mt-1 font-mono text-xs text-muted-foreground">
            JPG, PNG, WebP · Auto-dated via EXIF · Batch ready
          </p>

          <div className="mt-5">
            <Button
              type="button"
              onClick={openPicker}
              disabled={disabled}
              className="min-h-11 rounded-xl px-5"
            >
              Choose photos
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

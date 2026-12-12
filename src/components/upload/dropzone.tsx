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
      role="button"
      aria-label={compact ? "Add more documentation photos" : "Choose documentation photos"}
      tabIndex={disabled ? undefined : 0}
      onClick={openPicker}
      onKeyDown={(event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          openPicker();
        }
      }}
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "cursor-pointer rounded-lg border border-dashed border-border bg-subtle/35 transition-colors duration-120 active:bg-subtle/70 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30",
        compact
          ? "flex items-center justify-between gap-3 px-3.5 py-2.5"
          : "flex min-h-44 flex-col items-center justify-center px-5 py-9 text-center sm:min-h-56 sm:px-6 sm:py-10",
        isDragging && "border-primary bg-accent-soft",
        disabled && "cursor-not-allowed opacity-55",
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
          <div className="flex min-w-0 items-center gap-2.5 text-xs">
            <ImagePlus
              className={cn(
                "h-4 w-4 shrink-0 text-muted-foreground",
                isDragging && "text-primary",
              )}
              aria-hidden="true"
            />
            <span className="truncate font-medium text-foreground">
              {isDragging ? (
                "Drop photos to add"
              ) : (
                <>
                  <span className="sm:hidden">Add more photos</span>
                  <span className="hidden sm:inline">Drop more photos</span>
                </>
              )}
            </span>
            <span className="hidden font-mono text-muted-foreground sm:inline">
              · JPG, PNG, WebP
            </span>
          </div>

          <Button
            type="button"
            variant="outline"
            size="sm"
            onClick={(event) => {
              event.stopPropagation();
              openPicker();
            }}
            disabled={disabled}
            className="shrink-0"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
            Add photos
          </Button>
        </>
      ) : (
        <>
          <ImagePlus
            className="h-5 w-5 text-muted-foreground"
            aria-hidden="true"
          />

          <p className="mt-3 text-sm font-medium text-foreground">
            {isDragging ? (
              "Drop photos to queue"
            ) : (
              <>
                <span className="sm:hidden">Select shift photos</span>
                <span className="hidden sm:inline">
                  Drop shift photos or browse
                </span>
              </>
            )}
          </p>
          <p className="mt-1 font-mono text-[11.5px] text-muted-foreground sm:text-xs">
            JPG, PNG, WebP · Auto-dated in Manila time
          </p>

          <div className="mt-4">
            <span
              aria-hidden="true"
              className={buttonVariants({ size: "sm" })}
            >
              Choose photos
            </span>
          </div>
        </>
      )}
    </div>
  );
}

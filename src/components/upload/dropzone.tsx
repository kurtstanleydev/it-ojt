"use client";

import { Camera, ImagePlus, Images, Plus } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  compact?: boolean;
  isAdmin?: boolean;
}

export function UploadDropzone({
  onFilesSelected,
  disabled = false,
  compact = false,
  isAdmin = false,
}: UploadDropzoneProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);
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

  function openCamera() {
    if (!disabled) {
      cameraInputRef.current?.click();
    }
  }

  const hiddenInputs = (
    <>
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
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        disabled={disabled}
        tabIndex={-1}
        aria-hidden="true"
        onClick={(event) => event.stopPropagation()}
        onChange={handleChange}
        className="sr-only"
      />
    </>
  );

  // Compact mode: desktop drop bar only (mobile uses the inline + Add tile in the 3-col grid)
  if (compact) {
    return (
      <div
        role="button"
        aria-label="Add more documentation photos"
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
          "hidden cursor-pointer items-center justify-between gap-3 rounded-lg border border-dashed border-border bg-subtle/35 px-3.5 py-2.5 transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring md:flex [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30",
          isDragging && "border-primary bg-accent-soft",
          disabled && "cursor-not-allowed opacity-55",
        )}
      >
        {hiddenInputs}
        <div className="flex min-w-0 items-center gap-2.5 text-xs">
          <ImagePlus
            className={cn(
              "h-4 w-4 shrink-0 text-muted-foreground",
              isDragging && "text-primary",
            )}
            aria-hidden="true"
          />
          <span className="truncate font-medium text-foreground">
            {isDragging ? "Drop photos to add" : "Drop more photos"}
          </span>
          <span className="font-mono text-muted-foreground">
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
      </div>
    );
  }

  return (
    <div>
      {hiddenInputs}

      {/* Mobile-first empty state: Apple Photos / Lightroom split Camera + Gallery thumb actions */}
      <div className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:hidden">
        <div className="flex flex-col items-center text-center">
          <span
            aria-hidden="true"
            className="flex h-11 w-11 items-center justify-center rounded-2xl bg-accent-soft text-primary"
          >
            <ImagePlus className="h-5 w-5" />
          </span>
          <h2 className="mt-3 text-[16px] font-semibold tracking-[-0.02em] text-foreground">
            Add shift photos
          </h2>
          <p className="mt-1 max-w-[260px] text-xs leading-relaxed text-muted-foreground">
            Camera EXIF timestamps are auto-dated in Manila time and compressed
            on your device.
          </p>
        </div>

        <div className="grid grid-cols-2 gap-2.5">
          <button
            type="button"
            disabled={disabled}
            onClick={openPicker}
            className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-xl bg-primary px-3 py-4 text-primary-foreground shadow-[inset_0_1px_0_0_rgb(255_255_255/0.2)] transition-[transform,opacity] duration-150 ease-[var(--ease-out)] active:scale-[0.97] active:opacity-90 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50"
          >
            <Images className="h-5 w-5" aria-hidden="true" />
            <span className="text-[13px] font-semibold leading-tight">
              Choose from Gallery
            </span>
          </button>

          <button
            type="button"
            disabled={disabled}
            onClick={openCamera}
            className="flex min-h-[96px] flex-col items-center justify-center gap-2 rounded-xl border border-border bg-subtle/45 px-3 py-4 text-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] active:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 disabled:opacity-50 dark:border-white/[0.1]"
          >
            <Camera className="h-5 w-5 text-foreground/85" aria-hidden="true" />
            <span className="text-[13px] font-semibold leading-tight">
              Take Photo
            </span>
          </button>
        </div>

        <p className="text-center font-mono text-[11px] text-muted-foreground">
          {isAdmin
            ? "JPG, PNG, WebP · Auto-approved for admins"
            : "JPG, PNG, WebP · Sent for admin approval"}
        </p>
      </div>

      {/* Desktop drag-and-drop zone */}
      <div
        role="button"
        aria-label="Choose documentation photos"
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
          "hidden min-h-56 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-subtle/35 px-6 py-10 text-center transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30",
          isDragging && "border-primary bg-accent-soft",
          disabled && "cursor-not-allowed opacity-55",
        )}
      >
        <ImagePlus
          className={cn(
            "h-5 w-5 text-muted-foreground",
            isDragging && "text-primary",
          )}
          aria-hidden="true"
        />

        <p className="mt-3 text-sm font-medium text-foreground">
          {isDragging ? "Drop photos to queue" : "Drop shift photos or browse"}
        </p>
        <p className="mt-1 font-mono text-xs text-muted-foreground">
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
      </div>
    </div>
  );
}

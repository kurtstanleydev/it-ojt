"use client";

import { Camera, ImagePlus, Images } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
  isAdmin?: boolean;
}

export function UploadDropzone({
  onFilesSelected,
  disabled = false,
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
    if (disabled) return;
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

  return (
    <div>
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

      {/* Mobile-first empty state: Gallery + Camera split actions */}
      <div
        data-tour="upload-dropzone"
        className="space-y-4 rounded-2xl border border-border bg-surface p-5 sm:hidden"
      >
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
          {!isAdmin ? (
            <span className="mt-1.5 rounded-full bg-subtle px-2.5 py-0.5 text-[11px] font-medium text-muted-foreground">
              Reviewed by admin or mentor
            </span>
          ) : null}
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
              Gallery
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
              Camera
            </span>
          </button>
        </div>
      </div>

      {/* Desktop drag-and-drop & paste staging canvas */}
      <div
        role="button"
        aria-label="Choose documentation photos"
        data-tour="upload-dropzone"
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
          "hidden min-h-72 cursor-pointer flex-col items-center justify-center rounded-xl border border-dashed border-border bg-subtle/30 px-6 py-12 text-center transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:flex [@media(hover:hover)_and_(pointer:fine)]:hover:border-foreground/30",
          isDragging && "border-primary bg-accent-soft/60",
          disabled && "cursor-not-allowed opacity-55",
        )}
      >
        <span
          aria-hidden="true"
          className={cn(
            "flex h-11 w-11 items-center justify-center rounded-xl border border-border bg-surface text-muted-foreground transition-colors",
            isDragging && "border-primary/40 bg-accent-soft text-primary",
          )}
        >
          <ImagePlus className="h-5 w-5" />
        </span>

        <p className="mt-4 text-[15px] font-semibold tracking-[-0.015em] text-foreground">
          {isDragging ? "Drop photos to stage" : "Drop shift photos or browse"}
        </p>

        <p className="mt-1.5 flex flex-wrap items-center justify-center gap-x-2 gap-y-1 font-mono text-[11.5px] text-muted-foreground">
          <span>JPG · PNG · WebP · HEIC</span>
          <span aria-hidden="true" className="text-border">
            ·
          </span>
          <span>
            Paste screenshot with{" "}
            <kbd className="rounded border border-border bg-surface px-1 py-0.5 text-[10.5px] text-foreground">
              Ctrl+V
            </kbd>
          </span>
        </p>

        <div className="mt-5 flex items-center gap-2.5">
          <span aria-hidden="true" className={buttonVariants({ size: "sm" })}>
            Choose photos
          </span>
        </div>
      </div>
    </div>
  );
}

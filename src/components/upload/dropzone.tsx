"use client";

import { ImagePlus } from "lucide-react";
import { useRef, useState, type ChangeEvent, type DragEvent } from "react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

interface UploadDropzoneProps {
  onFilesSelected: (files: File[]) => void;
  disabled?: boolean;
}

export function UploadDropzone({
  onFilesSelected,
  disabled = false,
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

  return (
    <div
      onDragOver={handleDragOver}
      onDragLeave={handleDragLeave}
      onDrop={handleDrop}
      className={cn(
        "flex flex-col items-center justify-center rounded-lg border border-dashed border-border bg-card px-6 py-10 text-center transition-colors",
        isDragging && "border-primary bg-secondary/60",
        disabled && "opacity-60",
      )}
    >
      <div className="flex h-12 w-12 items-center justify-center rounded-lg border border-border bg-secondary text-primary">
        <ImagePlus className="h-5 w-5" aria-hidden="true" />
      </div>

      <h2 className="mt-4 text-base font-semibold text-foreground">
        Select or drop OJT photos
      </h2>
      <p className="mt-1 max-w-md text-sm text-muted-foreground">
        Capture dates and hours are read automatically from your photos and
        optimized before uploading.
      </p>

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

      <div className="mt-5">
        <Button
          type="button"
          onClick={() => inputRef.current?.click()}
          disabled={disabled}
        >
          Choose photos
        </Button>
      </div>
    </div>
  );
}

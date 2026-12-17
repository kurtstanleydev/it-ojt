"use client";

import { useEffect, useRef, useState } from "react";

interface UseUploadDropPasteOptions {
  enabled: boolean;
  windowDropEnabled: boolean;
  onFilesAdded: (files: File[]) => void;
}

function isImageFile(file: File): boolean {
  if (file.type.startsWith("image/")) return true;
  return /\.(jpe?g|png|webp|gif|heic|heif|avif)$/i.test(file.name);
}

function extractImageFiles(fileList: FileList | null | undefined): File[] {
  if (!fileList || fileList.length === 0) return [];
  return Array.from(fileList).filter(isImageFile);
}

export function useUploadDropPaste({
  enabled,
  windowDropEnabled,
  onFilesAdded,
}: UseUploadDropPasteOptions) {
  const [isWindowDragging, setIsWindowDragging] = useState(false);
  const dragDepthRef = useRef(0);
  const onFilesAddedRef = useRef(onFilesAdded);

  useEffect(() => {
    onFilesAddedRef.current = onFilesAdded;
  }, [onFilesAdded]);

  // Global clipboard screenshot paste (Ctrl+V / Cmd+V)
  useEffect(() => {
    if (!enabled) return;

    function handlePaste(event: ClipboardEvent) {
      const data = event.clipboardData;
      if (!data) return;

      const pastedFiles: File[] = [];
      if (data.items && data.items.length > 0) {
        for (const item of Array.from(data.items)) {
          if (item.kind !== "file") continue;
          const file = item.getAsFile();
          if (file && isImageFile(file)) {
            const namedFile =
              file.name && file.name !== "image.png"
                ? file
                : new File(
                    [file],
                    `screenshot-${Date.now()}-${pastedFiles.length + 1}.png`,
                    { type: file.type || "image/png", lastModified: Date.now() },
                  );
            pastedFiles.push(namedFile);
          }
        }
      } else {
        pastedFiles.push(...extractImageFiles(data.files));
      }

      if (pastedFiles.length === 0) return;
      event.preventDefault();
      onFilesAddedRef.current(pastedFiles);
    }

    window.addEventListener("paste", handlePaste);
    return () => window.removeEventListener("paste", handlePaste);
  }, [enabled]);

  // Full-window drag-and-drop target when photos are already queued
  useEffect(() => {
    if (!enabled || !windowDropEnabled) {
      dragDepthRef.current = 0;
      return;
    }

    function hasFiles(event: DragEvent): boolean {
      const types = event.dataTransfer?.types;
      return Boolean(types && Array.from(types).includes("Files"));
    }

    function handleDragEnter(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current += 1;
      setIsWindowDragging(true);
    }

    function handleDragOver(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      if (event.dataTransfer) {
        event.dataTransfer.dropEffect = "copy";
      }
    }

    function handleDragLeave(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = Math.max(0, dragDepthRef.current - 1);
      if (dragDepthRef.current === 0) {
        setIsWindowDragging(false);
      }
    }

    function handleDrop(event: DragEvent) {
      if (!hasFiles(event)) return;
      event.preventDefault();
      dragDepthRef.current = 0;
      setIsWindowDragging(false);
      const files = extractImageFiles(event.dataTransfer?.files);
      if (files.length > 0) {
        onFilesAddedRef.current(files);
      }
    }

    function handleBlur() {
      dragDepthRef.current = 0;
      setIsWindowDragging(false);
    }

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("drop", handleDrop);
    window.addEventListener("blur", handleBlur);
    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("drop", handleDrop);
      window.removeEventListener("blur", handleBlur);
      dragDepthRef.current = 0;
      setIsWindowDragging(false);
    };
  }, [enabled, windowDropEnabled]);

  return {
    isWindowDragging: enabled && windowDropEnabled && isWindowDragging,
  };
}

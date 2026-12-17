"use client";

import { AlertCircle, Camera, Loader2, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { compressAvatarToWebp } from "@/lib/media/compress-avatar";
import { loadBrowserSupabaseClient } from "@/lib/supabase/lazy-client";
import { toast } from "@/lib/ui/toast";

interface AvatarUploaderProps {
  userId: string;
  name: string;
  initialAvatarUrl?: string | null;
  onAvatarChange?: (nextUrl: string | null) => void;
}

export function AvatarUploader({
  userId,
  name,
  initialAvatarUrl = null,
  onAvatarChange,
}: AvatarUploaderProps) {
  const router = useRouter();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const previewBlobRef = useRef<string | null>(null);
  const [avatarUrl, setAvatarUrl] = useState<string | null>(initialAvatarUrl);
  const [isBusy, setIsBusy] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  useEffect(() => {
    return () => {
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
      }
    };
  }, []);

  async function handleFileChange(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    setIsBusy(true);
    setErrorMessage("");
    const previousUrl = avatarUrl;

    try {
      const webpBlob = await compressAvatarToWebp(file);
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
      }
      const optimisticUrl = URL.createObjectURL(webpBlob);
      previewBlobRef.current = optimisticUrl;
      setAvatarUrl(optimisticUrl);

      const presignRes = await fetch("/api/profile/avatar/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sizeBytes: webpBlob.size,
          mimeType: "image/webp",
        }),
      });
      const presignData = (await presignRes.json()) as {
        bucket?: string;
        key?: string;
        token?: string;
        error?: string;
      };
      if (!presignRes.ok || !presignData.bucket || !presignData.key || !presignData.token) {
        throw new Error(presignData.error ?? "Unable to prepare photo upload.");
      }

      const supabase = await loadBrowserSupabaseClient();
      const { error: uploadError } = await supabase.storage
        .from(presignData.bucket)
        .uploadToSignedUrl(presignData.key, presignData.token, webpBlob, {
          contentType: "image/webp",
          cacheControl: "31536000",
        });

      if (uploadError) {
        throw new Error("Photo upload failed. Please try again.");
      }

      const commitRes = await fetch("/api/profile/avatar", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ avatarKey: presignData.key }),
      });
      const commitData = (await commitRes.json()) as {
        avatarUrl?: string | null;
        error?: string;
      };
      if (!commitRes.ok) {
        throw new Error(commitData.error ?? "Unable to save profile photo.");
      }

      const resolved = commitData.avatarUrl ?? optimisticUrl;
      if (commitData.avatarUrl && previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = null;
      }
      setAvatarUrl(resolved);
      onAvatarChange?.(resolved);
      toast.success("Profile photo updated", { id: "avatar-save" });
      router.refresh();
    } catch (error) {
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = null;
      }
      setAvatarUrl(previousUrl);
      setErrorMessage(
        error instanceof Error ? error.message : "Unable to update photo.",
      );
    } finally {
      setIsBusy(false);
    }
  }

  async function handleRemove() {
    if (!avatarUrl || isBusy) return;
    setIsBusy(true);
    setErrorMessage("");
    try {
      const response = await fetch("/api/profile/avatar", { method: "DELETE" });
      if (!response.ok) {
        const payload = (await response.json()) as { error?: string };
        setErrorMessage(payload.error ?? "Unable to remove photo.");
        setIsBusy(false);
        return;
      }
      if (previewBlobRef.current) {
        URL.revokeObjectURL(previewBlobRef.current);
        previewBlobRef.current = null;
      }
      setAvatarUrl(null);
      onAvatarChange?.(null);
      toast.info("Profile photo removed", { id: "avatar-save" });
      router.refresh();
    } catch {
      setErrorMessage("Network error while removing photo.");
    } finally {
      setIsBusy(false);
    }
  }

  return (
    <div className="space-y-1.5">
      <div className="flex items-center gap-3.5">
        <div className="relative shrink-0">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            aria-label="Change profile photo"
            className="group relative block rounded-full focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-offset-2 focus-visible:ring-offset-surface"
          >
            <SettingsAvatar
              name={name}
              seed={userId}
              avatarUrl={avatarUrl}
              size="xl"
            />
            <span
              aria-hidden="true"
              className="absolute -right-0.5 -bottom-0.5 flex h-6 w-6 items-center justify-center rounded-full border-2 border-surface bg-primary text-primary-foreground shadow-sm transition-transform duration-150 group-active:scale-95"
            >
              {isBusy ? (
                <Loader2 className="h-3 w-3 animate-spin" />
              ) : (
                <Camera className="h-3 w-3" />
              )}
            </span>
          </button>

          <input
            ref={inputRef}
            type="file"
            accept="image/*"
            onChange={(event) => void handleFileChange(event)}
            className="sr-only"
          />
        </div>

        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            disabled={isBusy}
            onClick={() => inputRef.current?.click()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-canvas px-3 text-xs font-medium text-foreground transition-colors hover:bg-subtle disabled:opacity-50"
          >
            {isBusy ? "Uploading…" : avatarUrl ? "Change photo" : "Add photo"}
          </button>
          {avatarUrl ? (
            <button
              type="button"
              disabled={isBusy}
              onClick={() => void handleRemove()}
              aria-label="Remove profile photo"
              className="inline-flex h-8 items-center gap-1 rounded-lg px-2.5 text-xs font-medium text-muted-foreground transition-colors hover:bg-subtle hover:text-destructive disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              Remove
            </button>
          ) : null}
        </div>
      </div>

      {errorMessage ? (
        <p
          role="alert"
          className="inline-flex items-center gap-1.5 text-xs text-destructive"
        >
          <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          {errorMessage}
        </p>
      ) : null}
    </div>
  );
}

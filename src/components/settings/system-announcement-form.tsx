"use client";

import { AlertTriangle, Info, Megaphone, Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { CharCounter } from "@/components/ui/char-counter";
import { toManilaDateParts } from "@/lib/time";
import { toast } from "@/lib/ui/toast";
import { cn } from "@/lib/utils";
import {
  ANNOUNCEMENT_MESSAGE_MAX,
  ANNOUNCEMENT_TITLE_MAX,
  isAnnouncementActive,
  type AnnouncementTone,
  type WorkspaceAnnouncement,
} from "@/lib/workspace/announcement";

interface SystemAnnouncementFormProps {
  initialAnnouncement: WorkspaceAnnouncement | null;
}

const TONE_OPTIONS: {
  value: AnnouncementTone;
  label: string;
  Icon: typeof Info;
}[] = [
  { value: "info", label: "Announcement", Icon: Megaphone },
  { value: "warning", label: "Notice", Icon: Info },
  { value: "urgent", label: "Urgent", Icon: AlertTriangle },
];

function toManilaDatetimeLocalValue(iso: string | null | undefined): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const parts = toManilaDateParts(date);
  return `${parts.logDate}T${parts.timeHHmm}`;
}

export function SystemAnnouncementForm({
  initialAnnouncement,
}: SystemAnnouncementFormProps) {
  const router = useRouter();
  const [active, setActive] = useState<WorkspaceAnnouncement | null>(
    initialAnnouncement,
  );
  const [title, setTitle] = useState(initialAnnouncement?.title ?? "");
  const [message, setMessage] = useState(initialAnnouncement?.message ?? "");
  const [tone, setTone] = useState<AnnouncementTone>(
    initialAnnouncement?.tone ?? "info",
  );
  const [expiresLocal, setExpiresLocal] = useState(() =>
    toManilaDatetimeLocalValue(initialAnnouncement?.expiresAt),
  );
  const [saving, setSaving] = useState(false);
  const [clearing, setClearing] = useState(false);

  const isCurrentlyLive = isAnnouncementActive(active);

  async function handlePublish(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmedMessage = message.trim();
    if (!trimmedMessage) {
      toast.error("Enter an announcement message first.");
      return;
    }

    setSaving(true);
    try {
      const expiresAt = expiresLocal
        ? new Date(`${expiresLocal}:00+08:00`).toISOString()
        : null;
      const res = await fetch("/api/workspace/announcement", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          message: trimmedMessage,
          tone,
          expiresAt,
        }),
      });
      const payload = (await res.json()) as {
        announcement?: WorkspaceAnnouncement | null;
        error?: string;
      };
      if (!res.ok) {
        toast.error(payload.error ?? "Unable to publish announcement.");
        return;
      }
      setActive(payload.announcement ?? null);
      toast.success("System announcement published.");
      router.refresh();
    } catch {
      toast.error("Network error while publishing announcement.");
    } finally {
      setSaving(false);
    }
  }

  async function handleClear() {
    setClearing(true);
    try {
      const res = await fetch("/api/workspace/announcement", {
        method: "DELETE",
      });
      if (!res.ok) {
        toast.error("Unable to clear announcement.");
        return;
      }
      setActive(null);
      setTitle("");
      setMessage("");
      setTone("info");
      setExpiresLocal("");
      toast.success("System announcement cleared.");
      router.refresh();
    } catch {
      toast.error("Network error while clearing announcement.");
    } finally {
      setClearing(false);
    }
  }

  return (
    <section className="rounded-xl border border-border-hairline bg-surface p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-border-hairline pb-3">
        <div className="flex items-center gap-2">
          <Megaphone className="h-4 w-4 text-primary" />
          <h2 className="text-[15px] font-semibold tracking-tight text-foreground">
            System announcement
          </h2>
        </div>
        <span
          className={cn(
            "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 font-mono text-[11px] font-medium",
            isCurrentlyLive
              ? "bg-emerald-500/12 text-emerald-600 dark:text-emerald-400"
              : "bg-surface-subtle text-muted-foreground",
          )}
        >
          <span
            className={cn(
              "h-1.5 w-1.5 rounded-full",
              isCurrentlyLive ? "bg-emerald-500" : "bg-muted-foreground/50",
            )}
          />
          {isCurrentlyLive ? "Live" : "None active"}
        </span>
      </div>

      <form onSubmit={(e) => void handlePublish(e)} className="mt-4 space-y-4">
        <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
          <div className="space-y-1.5">
            <div className="flex items-center justify-between gap-2">
              <label
                htmlFor="announcement-title"
                className="text-xs font-medium text-muted-foreground"
              >
                Title (optional)
              </label>
              <CharCounter
                current={title.length}
                max={ANNOUNCEMENT_TITLE_MAX}
              />
            </div>
            <input
              id="announcement-title"
              type="text"
              value={title}
              maxLength={ANNOUNCEMENT_TITLE_MAX}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g., Week 3 DTR submission deadline"
              className="h-9 w-full rounded-lg border border-border-hairline bg-canvas px-3 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
            />
          </div>

          <div className="space-y-1.5">
            <span className="block text-xs font-medium text-muted-foreground">
              Tone
            </span>
            <div className="inline-flex h-9 items-center rounded-lg border border-border-hairline bg-canvas p-0.5">
              {TONE_OPTIONS.map(({ value, label, Icon }) => {
                const selected = tone === value;
                return (
                  <button
                    key={value}
                    type="button"
                    onClick={() => setTone(value)}
                    className={cn(
                      "inline-flex h-full items-center gap-1.5 rounded-md px-2.5 text-xs font-medium transition-colors duration-150",
                      selected
                        ? "bg-surface text-foreground shadow-xs"
                        : "text-muted-foreground hover:text-foreground",
                    )}
                  >
                    <Icon className="h-3.5 w-3.5" />
                    {label}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="space-y-1.5">
          <div className="flex items-center justify-between gap-2">
            <label
              htmlFor="announcement-message"
              className="text-xs font-medium text-muted-foreground"
            >
              Message
            </label>
            <CharCounter
              current={message.length}
              max={ANNOUNCEMENT_MESSAGE_MAX}
            />
          </div>
          <textarea
            id="announcement-message"
            rows={3}
            value={message}
            maxLength={ANNOUNCEMENT_MESSAGE_MAX}
            onChange={(e) => setMessage(e.target.value)}
            placeholder="Write a concise update visible to everyone across the workspace..."
            className="w-full resize-y rounded-lg border border-border-hairline bg-canvas px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none"
          />
        </div>

        {message.trim() ? (
          <div className="space-y-1.5">
            <span className="block font-mono text-[10.5px] font-semibold uppercase tracking-wider text-muted-foreground">
              Live banner preview
            </span>
            <div
              className={cn(
                "flex items-start gap-3 rounded-xl border px-3.5 py-2.5",
                tone === "urgent"
                  ? "border-destructive/30 bg-destructive/[0.08]"
                  : tone === "warning"
                    ? "border-amber-500/30 bg-amber-500/[0.08]"
                    : "border-primary/25 bg-primary/[0.06]",
              )}
            >
              <span
                className={cn(
                  "mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-lg",
                  tone === "urgent"
                    ? "bg-destructive/15 text-destructive"
                    : tone === "warning"
                      ? "bg-amber-500/15 text-amber-600 dark:text-amber-400"
                      : "bg-primary/12 text-primary",
                )}
              >
                {tone === "urgent" ? (
                  <AlertTriangle className="h-3.5 w-3.5" />
                ) : tone === "warning" ? (
                  <Info className="h-3.5 w-3.5" />
                ) : (
                  <Megaphone className="h-3.5 w-3.5" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span
                    className={cn(
                      "inline-flex items-center rounded-full px-2 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider",
                      tone === "urgent"
                        ? "bg-destructive/15 text-destructive"
                        : tone === "warning"
                          ? "bg-amber-500/15 text-amber-700 dark:text-amber-300"
                          : "bg-primary/12 text-primary",
                    )}
                  >
                    {tone === "urgent"
                      ? "Urgent"
                      : tone === "warning"
                        ? "Notice"
                        : "Announcement"}
                  </span>
                  {title.trim() ? (
                    <p className="text-[13px] font-semibold leading-snug text-foreground">
                      {title.trim()}
                    </p>
                  ) : null}
                </div>
                <p className="mt-1 whitespace-pre-wrap break-words text-[13px] leading-relaxed text-foreground/90">
                  {message.trim()}
                </p>
              </div>
            </div>
          </div>
        ) : null}

        <div className="flex flex-wrap items-end justify-between gap-3">
          <div className="space-y-1.5">
            <label
              htmlFor="announcement-expires"
              className="block text-xs font-medium text-muted-foreground"
            >
              Auto-hide after (optional)
            </label>
            <input
              id="announcement-expires"
              type="datetime-local"
              value={expiresLocal}
              onChange={(e) => setExpiresLocal(e.target.value)}
              className="h-9 rounded-lg border border-border-hairline bg-canvas px-3 font-mono text-xs text-foreground focus:border-primary focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-2">
            {active ? (
              <Button
                type="button"
                variant="outline"
                size="sm"
                disabled={clearing || saving}
                onClick={() => void handleClear()}
                className="h-9 gap-1.5 text-destructive hover:text-destructive"
              >
                <Trash2 className="h-3.5 w-3.5" />
                {clearing ? "Clearing..." : "Clear"}
              </Button>
            ) : null}
            <Button
              type="submit"
              size="sm"
              disabled={saving || clearing || !message.trim()}
              className="h-9"
            >
              {saving
                ? "Publishing..."
                : isCurrentlyLive
                  ? "Update announcement"
                  : "Publish announcement"}
            </Button>
          </div>
        </div>
      </form>
    </section>
  );
}

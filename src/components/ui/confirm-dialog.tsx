"use client";

import { AlertTriangle, ShieldAlert } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  resolveActiveConfirm,
  subscribeConfirmRequests,
  type PendingConfirmRequest,
} from "@/lib/ui/confirm";
import { cn } from "@/lib/utils";

export function ConfirmDialogHost() {
  const [request, setRequest] = useState<PendingConfirmRequest | null>(null);
  const [typedState, setTypedState] = useState<{ forId: number; value: string }>({
    forId: 0,
    value: "",
  });
  const dialogRef = useRef<HTMLDialogElement | null>(null);
  const cancelButtonRef = useRef<HTMLButtonElement | null>(null);

  useEffect(() => {
    return subscribeConfirmRequests((next) => {
      setRequest(next);
    });
  }, []);

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;

    if (request) {
      if (!dialog.open) {
        dialog.showModal();
      }
      if (request.options.tone === "destructive" && !request.options.requireText) {
        cancelButtonRef.current?.focus();
      }
    } else if (dialog.open) {
      dialog.close();
    }
  }, [request]);

  if (!request) {
    return null;
  }

  const {
    title,
    description,
    meta,
    confirmLabel = "Confirm",
    cancelLabel = "Cancel",
    tone = "default",
    requireText,
  } = request.options;

  const isDestructive = tone === "destructive";
  const typedValue = typedState.forId === request.id ? typedState.value : "";
  const confirmDisabled = Boolean(
    requireText &&
      typedValue.trim().toLowerCase() !== requireText.trim().toLowerCase(),
  );

  return (
    <dialog
      ref={dialogRef}
      role="alertdialog"
      aria-modal="true"
      aria-labelledby="app-confirm-title"
      aria-describedby={description ? "app-confirm-desc" : undefined}
      onCancel={(event) => {
        event.preventDefault();
        resolveActiveConfirm(false);
      }}
      onClick={(event) => {
        if (event.target === dialogRef.current) {
          resolveActiveConfirm(false);
        }
      }}
      className="m-auto w-[min(100%-1.5rem,400px)] rounded-2xl border border-border bg-surface p-0 text-foreground shadow-[var(--shadow-popover)] backdrop:bg-black/50 dark:border-white/[0.1] dark:backdrop:bg-black/72"
    >
      <div className="space-y-3.5 p-5">
        <div className="flex items-start gap-3">
          <span
            aria-hidden="true"
            className={cn(
              "mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border",
              isDestructive
                ? "border-destructive/25 bg-destructive/10 text-destructive"
                : "border-primary/25 bg-accent-soft text-primary",
            )}
          >
            {isDestructive ? (
              <AlertTriangle className="h-4.5 w-4.5" />
            ) : (
              <ShieldAlert className="h-4.5 w-4.5" />
            )}
          </span>

          <div className="min-w-0 flex-1 space-y-1">
            <h2
              id="app-confirm-title"
              className="text-[15px] font-semibold leading-snug tracking-[-0.015em] text-foreground"
            >
              {title}
            </h2>
            {description ? (
              <p
                id="app-confirm-desc"
                className="text-xs leading-relaxed text-muted-foreground"
              >
                {description}
              </p>
            ) : null}
          </div>
        </div>

        {meta ? (
          <div className="rounded-lg border border-border/80 bg-subtle/45 px-3 py-2 font-mono text-xs text-foreground tabular-nums">
            {meta}
          </div>
        ) : null}

        {requireText ? (
          <Input
            type="text"
            autoFocus
            value={typedValue}
            onChange={(e) =>
              setTypedState({ forId: request.id, value: e.target.value })
            }
            placeholder={`Type "${requireText}" to confirm`}
            aria-label={`Type ${requireText} to confirm`}
            className="h-9 text-xs"
          />
        ) : null}

        <div className="flex flex-col-reverse gap-2 pt-1 sm:flex-row sm:justify-end">
          <Button
            ref={cancelButtonRef}
            type="button"
            variant="outline"
            size="sm"
            onClick={() => resolveActiveConfirm(false)}
            className="h-9 w-full sm:h-8 sm:w-auto"
          >
            {cancelLabel}
          </Button>
          <Button
            type="button"
            variant={isDestructive ? "destructive" : "default"}
            size="sm"
            disabled={confirmDisabled}
            onClick={() => resolveActiveConfirm(true)}
            className="h-9 w-full sm:h-8 sm:w-auto"
          >
            {confirmLabel}
          </Button>
        </div>
      </div>
    </dialog>
  );
}

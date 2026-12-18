"use client";

import { Check } from "lucide-react";
import {
  getDefaultModulesForRole,
  getEffectiveModules,
  MODULE_META,
  MODULE_PRESETS,
  WORKSPACE_MODULES,
  type WorkspaceModule,
} from "@/lib/auth/modules";
import { canReviewSubmissions } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface MemberModulesEditorProps {
  role: ProfileRole;
  value: WorkspaceModule[] | null;
  onChange: (next: WorkspaceModule[] | null) => void;
}

function arraysMatchAsSet(
  a: readonly WorkspaceModule[] | null,
  b: readonly WorkspaceModule[] | null,
): boolean {
  if (a === null && b === null) return true;
  if (a === null || b === null) return false;
  if (a.length !== b.length) return false;
  const setA = new Set(a);
  return b.every((item) => setA.has(item));
}

export function MemberModulesEditor({
  role,
  value,
  onChange,
}: MemberModulesEditorProps) {
  const effective = getEffectiveModules(role, value);
  const canReview = canReviewSubmissions(role);
  const defaultList = getDefaultModulesForRole(role);

  function toggleModule(mod: WorkspaceModule) {
    const next = new Set(effective);
    if (next.has(mod)) {
      if (next.size <= 1) return;
      next.delete(mod);
    } else {
      next.add(mod);
    }
    const ordered = WORKSPACE_MODULES.filter((m) => next.has(m));
    if (arraysMatchAsSet(ordered, defaultList)) {
      onChange(null);
    } else {
      onChange(ordered);
    }
  }

  return (
    <div className="space-y-2.5 border-t border-border/60 pt-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-xs font-medium text-foreground">
          Module access
        </span>
        <div className="flex flex-wrap items-center gap-1">
          {MODULE_PRESETS.map((preset) => {
            const active = arraysMatchAsSet(value, preset.modules);
            return (
              <button
                key={preset.id}
                type="button"
                onClick={() =>
                  onChange(preset.modules ? [...preset.modules] : null)
                }
                className={cn(
                  "h-6.5 rounded-md border px-2 text-[11px] font-medium transition-colors duration-120",
                  active
                    ? "border-primary/40 bg-primary/10 text-primary"
                    : "border-border bg-canvas text-muted-foreground hover:text-foreground",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex flex-wrap gap-1.5">
        {WORKSPACE_MODULES.map((mod) => {
          const meta = MODULE_META[mod];
          const disabled = mod === "review" && !canReview;
          const checked = !disabled && effective.has(mod);
          const isOnlyOne = checked && effective.size === 1;

          return (
            <button
              key={mod}
              type="button"
              disabled={disabled || isOnlyOne}
              aria-pressed={checked}
              title={
                disabled
                  ? "Requires Mentor or Admin role"
                  : isOnlyOne
                    ? "At least one module must remain enabled"
                    : meta.description
              }
              onClick={() => toggleModule(mod)}
              className={cn(
                "inline-flex h-7.5 items-center gap-1.5 rounded-lg border px-2.5 text-xs font-medium transition-colors duration-120 disabled:cursor-not-allowed disabled:opacity-45",
                checked
                  ? "border-primary/35 bg-primary/10 text-foreground"
                  : "border-border bg-canvas text-muted-foreground hover:text-foreground",
              )}
            >
              <span
                aria-hidden="true"
                className={cn(
                  "flex h-3.5 w-3.5 items-center justify-center rounded border",
                  checked
                    ? "border-primary bg-primary text-primary-foreground"
                    : "border-border bg-surface",
                )}
              >
                {checked ? <Check className="h-2.5 w-2.5" /> : null}
              </span>
              {meta.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

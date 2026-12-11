"use client";

import {
  AlertCircle,
  Check,
  CheckCircle2,
  Loader2,
  Users,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import type { ProfileRole } from "@/types/database.types";

interface TeamMembersManagerProps {
  members: WorkspaceMemberSummary[];
  currentUserId: string;
}

interface MemberRowProps {
  member: WorkspaceMemberSummary;
  isCurrentUser: boolean;
  isLastAdmin: boolean;
}

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) {
    return "?";
  }
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) {
    return first.slice(0, 2).toUpperCase();
  }
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function MemberRow({ member, isCurrentUser, isLastAdmin }: MemberRowProps) {
  const router = useRouter();
  const [role, setRole] = useState<ProfileRole>(member.role);
  const [ojtStartDate, setOjtStartDate] = useState(member.ojt_start_date ?? "");
  const [requiredHours, setRequiredHours] = useState(
    String(member.required_hours),
  );
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    role: member.role,
    ojtStartDate: member.ojt_start_date ?? "",
    requiredHours: member.required_hours,
  }));
  const [isSaving, setIsSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const isDirty =
    role !== savedSnapshot.role ||
    ojtStartDate !== savedSnapshot.ojtStartDate ||
    Number(requiredHours) !== savedSnapshot.requiredHours;

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSavedNotice(false);
    setErrorMessage("");

    try {
      const response = await fetch(`/api/workspace/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          role,
          ojtStartDate: ojtStartDate || null,
          requiredHours: Number(requiredHours),
        }),
      });

      const payload = (await response.json()) as {
        member?: WorkspaceMemberSummary;
        error?: string;
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to update teammate.");
        setIsSaving(false);
        return;
      }

      if (payload.member) {
        setRole(payload.member.role);
        setOjtStartDate(payload.member.ojt_start_date ?? "");
        setRequiredHours(String(payload.member.required_hours));
        setSavedSnapshot({
          role: payload.member.role,
          ojtStartDate: payload.member.ojt_start_date ?? "",
          requiredHours: payload.member.required_hours,
        });
      } else {
        setSavedSnapshot({
          role,
          ojtStartDate,
          requiredHours: Number(requiredHours),
        });
      }

      setSavedNotice(true);
      setIsSaving(false);
      router.refresh();
    } catch {
      setErrorMessage("Network error while updating teammate.");
      setIsSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleSave}
      className="space-y-3 rounded-xl border border-border/80 bg-canvas p-3.5"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-border bg-secondary font-mono text-xs font-semibold text-foreground"
            aria-hidden="true"
          >
            {getInitials(member.full_name)}
          </span>
          <div className="min-w-0">
            <div className="flex items-center gap-1.5">
              <p className="truncate text-sm font-medium text-foreground">
                {member.full_name}
              </p>
              {isCurrentUser ? (
                <span className="rounded border border-border bg-secondary px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground">
                  You
                </span>
              ) : null}
            </div>
          </div>
        </div>

        <div
          role="group"
          aria-label={`Role for ${member.full_name}`}
          className="inline-flex rounded-xl bg-subtle p-1"
        >
          {(["member", "admin"] as const).map((option) => {
            const active = role === option;
            const disabled = option === "member" && isLastAdmin;
            return (
              <button
                key={option}
                type="button"
                disabled={disabled}
                title={
                  disabled
                    ? "At least one workspace admin is required"
                    : undefined
                }
                aria-pressed={active}
                onClick={() => {
                  setRole(option);
                  setSavedNotice(false);
                }}
                className={`h-11 rounded-lg px-3 text-xs font-medium capitalize transition-[transform,color,background-color,box-shadow] duration-150 active:scale-[0.97] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 sm:h-8 ${
                  active
                    ? "bg-surface text-foreground shadow-[var(--shadow-pill)]"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                {option}
              </button>
            );
          })}
        </div>
      </div>

      {isLastAdmin ? (
        <p className="text-[11px] text-muted-foreground">
          Only workspace admin — promote another teammate before changing this role.
        </p>
      ) : null}

      <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-end">
        <label className="space-y-1 sm:w-44">
          <span className="block text-[11px] text-muted-foreground">
            Start date
          </span>
          <Input
            type="date"
            aria-label={`OJT start date for ${member.full_name}`}
            value={ojtStartDate}
            onChange={(e) => {
              setOjtStartDate(e.target.value);
              setSavedNotice(false);
            }}
            className="tabular-nums"
          />
        </label>

        <label className="space-y-1 sm:w-36">
          <span className="block text-[11px] text-muted-foreground">
            Target hours
          </span>
          <div className="relative">
            <Input
              type="number"
              inputMode="decimal"
              min={1}
              max={5000}
              step={0.5}
              required
              aria-label={`Required hours for ${member.full_name}`}
              value={requiredHours}
              onChange={(e) => {
                setRequiredHours(e.target.value);
                setSavedNotice(false);
              }}
              className="pr-10 tabular-nums"
            />
            <span
              aria-hidden="true"
              className="pointer-events-none absolute inset-y-0 right-3 flex items-center font-mono text-xs text-muted-foreground"
            >
              hrs
            </span>
          </div>
        </label>

        {isDirty ? (
          <Button
            type="submit"
            disabled={isSaving}
            className="h-11 shrink-0 sm:ml-auto sm:h-10"
          >
            {isSaving ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Check className="h-4 w-4" aria-hidden="true" />
            )}
            Save
          </Button>
        ) : (
          <span className="hidden h-10 items-center text-xs text-muted-foreground sm:ml-auto sm:inline-flex">
            Saved
          </span>
        )}
      </div>

      {errorMessage || savedNotice ? (
        <div aria-live="polite" className="text-xs">
          {errorMessage ? (
            <span
              role="alert"
              className="inline-flex items-center gap-1.5 text-destructive"
            >
              <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              {errorMessage}
            </span>
          ) : (
            <span className="inline-flex items-center gap-1.5 text-status-success">
              <CheckCircle2 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              Updated.
            </span>
          )}
        </div>
      ) : null}
    </form>
  );
}

export function TeamMembersManager({
  members,
  currentUserId,
}: TeamMembersManagerProps) {
  const adminCount = members.filter((member) => member.role === "admin").length;

  return (
    <section className="surface-card space-y-4 p-5 sm:p-6">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Users className="h-4 w-4 text-muted-foreground" aria-hidden="true" />
          <h2 className="text-sm font-semibold tracking-tight text-foreground">
            Team Members
          </h2>
        </div>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {members.length} {members.length === 1 ? "member" : "members"}
        </span>
      </div>

      <div className="space-y-2.5">
        {members.map((member) => (
          <MemberRow
            key={`${member.id}:${member.role}:${member.ojt_start_date ?? ""}:${member.required_hours}`}
            member={member}
            isCurrentUser={member.id === currentUserId}
            isLastAdmin={member.role === "admin" && adminCount <= 1}
          />
        ))}
      </div>
    </section>
  );
}

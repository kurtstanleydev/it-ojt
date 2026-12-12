"use client";

import {
  AlertCircle,
  Check,
  ChevronDown,
  Loader2,
} from "lucide-react";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";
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
  const [isExpanded, setIsExpanded] = useState(false);

  const isDirty =
    role !== savedSnapshot.role ||
    ojtStartDate !== savedSnapshot.ojtStartDate ||
    Number(requiredHours) !== savedSnapshot.requiredHours;

  const showEditor = isExpanded || isDirty;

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
    <form onSubmit={handleSave} className="py-1">
      <button
        type="button"
        aria-expanded={showEditor}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="-mx-2 flex min-h-12 w-[calc(100%+1rem)] items-center justify-between gap-2.5 rounded-md px-2 py-2 text-left transition-colors duration-120 hover:bg-subtle/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
      >
        <div className="flex min-w-0 items-center gap-2.5">
          <span
            className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-border bg-subtle font-mono text-[10.5px] font-semibold text-foreground"
            aria-hidden="true"
          >
            {getInitials(member.full_name)}
          </span>
          <div className="min-w-0">
            <div className="flex flex-wrap items-baseline gap-x-2">
              <p className="truncate text-[13px] font-medium text-foreground">
                {member.full_name}
              </p>
              <span className="text-[11px] capitalize text-muted-foreground">
                {role}
                {isCurrentUser ? " · You" : ""}
              </span>
            </div>
            <p className="font-mono text-[11px] text-muted-foreground tabular-nums">
              {requiredHours}h
              {ojtStartDate ? ` · Starts ${ojtStartDate}` : ""}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {savedNotice && !showEditor ? (
            <span className="text-[11px] font-medium text-status-success">
              Saved
            </span>
          ) : null}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform duration-120",
              showEditor && "rotate-180",
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {showEditor ? (
        <div className="mt-1 space-y-3 pb-3 sm:pl-9">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-medium text-muted-foreground">
              Workspace role
            </span>
            <div
              role="group"
              aria-label={`Role for ${member.full_name}`}
              className="inline-flex rounded-md border border-border bg-canvas p-0.5"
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
                    className={cn(
                      "h-8 rounded-sm px-2.5 text-xs font-medium capitalize transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 sm:h-7",
                      active
                        ? "bg-subtle text-foreground"
                        : "text-muted-foreground active:text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                    )}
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

          <div className="grid grid-cols-1 gap-2.5 sm:flex sm:flex-wrap sm:items-end">
            <label className="min-w-0 space-y-1 sm:w-44">
              <span className="block text-xs text-muted-foreground">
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
                className="px-2.5 font-mono tabular-nums"
              />
            </label>

            <label className="min-w-0 space-y-1 sm:w-36">
              <span className="block text-xs text-muted-foreground">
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
                  className="pr-10 font-mono tabular-nums"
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
                size="sm"
                disabled={isSaving}
                className="h-10 w-full sm:ml-auto sm:h-7.5 sm:w-auto"
              >
                {isSaving ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                ) : null}
                Save changes
              </Button>
            ) : null}
          </div>

          {errorMessage || savedNotice ? (
            <div aria-live="polite" className="text-xs">
              {errorMessage ? (
                <span
                  role="alert"
                  className="inline-flex items-center gap-1.5 text-destructive"
                >
                  <AlertCircle
                    className="h-3.5 w-3.5 shrink-0"
                    aria-hidden="true"
                  />
                  {errorMessage}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 font-medium text-status-success">
                  <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  Updated
                </span>
              )}
            </div>
          ) : null}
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
    <section className="space-y-3">
      <div className="flex items-baseline justify-between gap-2">
        <h2 className="text-sm font-semibold text-foreground">Team members</h2>
        <span className="font-mono text-xs text-muted-foreground tabular-nums">
          {members.length} {members.length === 1 ? "member" : "members"}
        </span>
      </div>

      <div className="divide-y divide-border border-y border-border">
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

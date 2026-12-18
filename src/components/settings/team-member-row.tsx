"use client";

import {
  AlertCircle,
  ArrowUpRight,
  Check,
  ChevronDown,
  Loader2,
  Trash2,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { MemberModulesEditor } from "@/components/settings/member-modules-editor";
import { SettingsAvatar } from "@/components/settings/settings-avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { RoleBadge } from "@/components/ui/role-badge";
import {
  isGuestModuleProfile,
  isOjtTrackedUser,
  normalizeEnabledModules,
  type WorkspaceModule,
} from "@/lib/auth/modules";
import {
  getRoleLabel,
  getRoleSummary,
  PROFILE_ROLES,
} from "@/lib/auth/roles";
import type { WorkspaceMemberSummary } from "@/lib/timeline/queries";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface TeamMemberRowProps {
  member: WorkspaceMemberSummary;
  isCurrentUser: boolean;
  isLastAdmin: boolean;
  onRemoved: (memberId: string) => void;
}

export function TeamMemberRow({
  member,
  isCurrentUser,
  isLastAdmin,
  onRemoved,
}: TeamMemberRowProps) {
  const router = useRouter();
  const [role, setRole] = useState<ProfileRole>(member.role);
  const [enabledModules, setEnabledModules] = useState<
    WorkspaceModule[] | null
  >(() => normalizeEnabledModules(member.enabled_modules));
  const [ojtStartDate, setOjtStartDate] = useState(member.ojt_start_date ?? "");
  const [requiredHours, setRequiredHours] = useState(
    String(member.required_hours),
  );
  const [savedSnapshot, setSavedSnapshot] = useState(() => ({
    role: member.role,
    enabledModules: normalizeEnabledModules(member.enabled_modules),
    ojtStartDate: member.ojt_start_date ?? "",
    requiredHours: member.required_hours,
  }));
  const [isSaving, setIsSaving] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [confirmRemove, setConfirmRemove] = useState(false);
  const [removeConfirmName, setRemoveConfirmName] = useState("");
  const [savedNotice, setSavedNotice] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [isExpanded, setIsExpanded] = useState(false);

  const tracksOjtHours = isOjtTrackedUser(role, enabledModules);
  const isGuestScoped = isGuestModuleProfile(role, enabledModules);

  async function handleRemove() {
    setIsRemoving(true);
    setErrorMessage("");
    try {
      const response = await fetch(`/api/workspace/members/${member.id}`, {
        method: "DELETE",
      });
      const payload = (await response.json()) as {
        removedId?: string;
        error?: string;
      };
      if (!response.ok) {
        setErrorMessage(payload.error ?? "Unable to remove teammate.");
        setIsRemoving(false);
        return;
      }
      onRemoved(member.id);
      router.refresh();
    } catch {
      setErrorMessage("Network error while removing teammate.");
      setIsRemoving(false);
    }
  }

  const modulesChanged =
    JSON.stringify(enabledModules) !==
    JSON.stringify(savedSnapshot.enabledModules);

  const isDirty =
    role !== savedSnapshot.role ||
    modulesChanged ||
    (tracksOjtHours &&
      (ojtStartDate !== savedSnapshot.ojtStartDate ||
        Number(requiredHours) !== savedSnapshot.requiredHours));

  const showEditor = isExpanded || isDirty;

  async function handleSave(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSaving(true);
    setSavedNotice(false);
    setErrorMessage("");

    try {
      const bodyPayload: {
        role: ProfileRole;
        enabledModules: WorkspaceModule[] | null;
        ojtStartDate?: string | null;
        requiredHours?: number;
      } = { role, enabledModules };

      if (tracksOjtHours) {
        bodyPayload.ojtStartDate = ojtStartDate || null;
        bodyPayload.requiredHours = Number(requiredHours);
      }

      const response = await fetch(`/api/workspace/members/${member.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(bodyPayload),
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
        const nextMods = normalizeEnabledModules(payload.member.enabled_modules);
        setRole(payload.member.role);
        setEnabledModules(nextMods);
        setOjtStartDate(payload.member.ojt_start_date ?? "");
        setRequiredHours(String(payload.member.required_hours));
        setSavedSnapshot({
          role: payload.member.role,
          enabledModules: nextMods,
          ojtStartDate: payload.member.ojt_start_date ?? "",
          requiredHours: payload.member.required_hours,
        });
      } else {
        setSavedSnapshot({
          role,
          enabledModules,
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
    <form onSubmit={handleSave}>
      <button
        type="button"
        aria-expanded={showEditor}
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex min-h-14 w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors duration-120 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle/45 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-ring sm:px-5"
      >
        <div className="flex min-w-0 items-center gap-3">
          <SettingsAvatar
            name={member.full_name}
            seed={member.id}
            avatarUrl={member.avatar_url}
            size="sm"
          />
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-1.5">
              <p className="truncate text-[13.5px] font-medium text-foreground">
                {member.full_name}
              </p>
              <RoleBadge role={role} size="xs" />
              {enabledModules ? (
                <span className="inline-flex items-center rounded-full bg-primary/10 px-2 py-0.5 font-mono text-[10px] font-medium text-primary">
                  {enabledModules.length === 1 && enabledModules[0] === "world"
                    ? "World only"
                    : `${enabledModules.length} modules`}
                </span>
              ) : null}
              {isCurrentUser ? (
                <span className="text-[11px] text-muted-foreground">You</span>
              ) : null}
            </div>
            <p className="mt-0.5 truncate font-mono text-[11px] text-muted-foreground tabular-nums">
              {tracksOjtHours
                ? `${requiredHours}h target${ojtStartDate ? ` · Starts ${ojtStartDate}` : ""}`
                : isGuestScoped
                  ? `Guest · ${enabledModules?.join(", ") ?? "world"}`
                  : member.headline?.trim() || "Reviewer · Photo approval & oversight"}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-2">
          {savedNotice && !showEditor ? (
            <span className="text-[11px] font-medium text-status-success">
              Saved
            </span>
          ) : null}
          <ChevronDown
            className={cn(
              "h-4 w-4 text-muted-foreground transition-transform duration-150",
              showEditor && "rotate-180",
            )}
            aria-hidden="true"
          />
        </div>
      </button>

      {showEditor ? (
        <div className="space-y-4 border-t border-border/60 bg-subtle/25 px-4 py-4 sm:px-5 sm:pl-16">
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-medium text-foreground">
                Workspace role
              </span>
              <div
                role="group"
                aria-label={`Role for ${member.full_name}`}
                className="inline-flex rounded-lg border border-border bg-canvas p-0.5"
              >
                {PROFILE_ROLES.map((option) => {
                  const active = role === option;
                  const disabled = option !== "admin" && isLastAdmin;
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
                        "h-8 rounded-md px-3 text-xs font-medium transition-colors duration-120 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:cursor-not-allowed disabled:opacity-45 sm:h-7",
                        active
                          ? "bg-subtle text-foreground"
                          : "text-muted-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:text-foreground",
                      )}
                    >
                      {getRoleLabel(option)}
                    </button>
                  );
                })}
              </div>
            </div>

            <p className="text-[11.5px] leading-relaxed text-muted-foreground">
              {getRoleSummary(role)}
            </p>

            {isLastAdmin ? (
              <p className="text-[11px] text-amber-700 dark:text-amber-300">
                Last workspace admin — promote another teammate before changing
                this role.
              </p>
            ) : null}
          </div>

          <MemberModulesEditor
            role={role}
            value={enabledModules}
            onChange={(next) => {
              setEnabledModules(next);
              setSavedNotice(false);
            }}
          />

          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap sm:items-end">
            {tracksOjtHours ? (
              <>
                <label className="min-w-0 space-y-1 sm:w-44">
                  <span className="block text-xs text-muted-foreground">
                    OJT start date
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
              </>
            ) : (
              <p className="text-xs text-muted-foreground">
                {isGuestScoped
                  ? "Guest accounts without Timeline access are excluded from OJT hour targets and intern progress averages."
                  : "Mentors are excluded from OJT hour targets and intern progress averages."}
              </p>
            )}

            {isDirty ? (
              <Button
                type="submit"
                size="sm"
                disabled={isSaving}
                className="h-9 w-full sm:ml-auto sm:h-8 sm:w-auto"
              >
                {isSaving ? (
                  <Loader2
                    className="h-3.5 w-3.5 animate-spin"
                    aria-hidden="true"
                  />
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

          {!isCurrentUser && !isLastAdmin ? (
            <div className="border-t border-border/60 pt-3">
              {confirmRemove ? (
                <div className="space-y-2.5 rounded-lg border border-destructive/25 bg-destructive/5 p-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs text-destructive">
                      Permanently remove <strong>{member.full_name}</strong> and
                      all logs, photos, and documents?
                    </p>
                    <Link
                      href={`/reports?mode=range&scope=team&member=${encodeURIComponent(member.id)}`}
                      className="inline-flex items-center gap-1 text-[11px] font-medium text-primary hover:underline"
                    >
                      Export Full OJT Report first
                      <ArrowUpRight className="h-3 w-3" aria-hidden="true" />
                    </Link>
                  </div>

                  <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
                    <Input
                      type="text"
                      value={removeConfirmName}
                      onChange={(e) => setRemoveConfirmName(e.target.value)}
                      placeholder={`Type "${member.full_name}" to confirm`}
                      aria-label={`Type ${member.full_name} to confirm removal`}
                      className="h-8 text-xs sm:flex-1"
                    />
                    <div className="flex shrink-0 items-center gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        disabled={isRemoving}
                        onClick={() => {
                          setConfirmRemove(false);
                          setRemoveConfirmName("");
                        }}
                        className="h-8"
                      >
                        Cancel
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="destructive"
                        disabled={
                          isRemoving ||
                          removeConfirmName.trim().toLowerCase() !==
                            member.full_name.trim().toLowerCase()
                        }
                        onClick={() => void handleRemove()}
                        className="h-8"
                      >
                        {isRemoving ? (
                          <Loader2
                            className="h-3.5 w-3.5 animate-spin"
                            aria-hidden="true"
                          />
                        ) : null}
                        Confirm remove
                      </Button>
                    </div>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => setConfirmRemove(true)}
                  className="inline-flex items-center gap-1.5 text-xs font-medium text-destructive/90 transition-colors hover:text-destructive"
                >
                  <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                  Remove member
                </button>
              )}
            </div>
          ) : null}
        </div>
      ) : null}
    </form>
  );
}

import { GraduationCap, ShieldCheck } from "lucide-react";
import { getRoleLabel } from "@/lib/auth/roles";
import { cn } from "@/lib/utils";
import type { ProfileRole } from "@/types/database.types";

interface RoleBadgeProps {
  role: ProfileRole;
  size?: "xs" | "sm";
  hideForMember?: boolean;
  className?: string;
}

export function RoleBadge({
  role,
  size = "sm",
  hideForMember = false,
  className,
}: RoleBadgeProps) {
  if (hideForMember && role === "member") {
    return null;
  }

  const label = getRoleLabel(role);
  const iconClass = size === "xs" ? "h-2.5 w-2.5 shrink-0" : "h-3 w-3 shrink-0";

  return (
    <span
      className={cn(
        "inline-flex shrink-0 items-center gap-1 rounded-full font-medium leading-none",
        size === "xs"
          ? "px-1.5 py-0.5 text-[10px]"
          : "px-2 py-0.5 text-[11px]",
        role === "admin"
          ? "bg-accent-soft text-primary"
          : role === "mentor"
            ? "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300"
            : "bg-subtle text-muted-foreground",
        className,
      )}
    >
      {role === "admin" ? (
        <ShieldCheck className={iconClass} aria-hidden="true" />
      ) : role === "mentor" ? (
        <GraduationCap className={iconClass} aria-hidden="true" />
      ) : null}
      {label}
    </span>
  );
}

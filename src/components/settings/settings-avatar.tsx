import { cn } from "@/lib/utils";

const AVATAR_TONES = [
  "bg-zinc-200/80 text-zinc-800 dark:bg-zinc-800 dark:text-zinc-200",
  "bg-blue-500/12 text-blue-700 dark:bg-blue-400/15 dark:text-blue-300",
  "bg-emerald-500/12 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300",
  "bg-amber-500/14 text-amber-800 dark:bg-amber-400/15 dark:text-amber-300",
  "bg-violet-500/12 text-violet-700 dark:bg-violet-400/15 dark:text-violet-300",
  "bg-rose-500/12 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300",
] as const;

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  const first = parts[0];
  if (!first) return "?";
  const last = parts[parts.length - 1];
  if (parts.length === 1 || !last) return first.slice(0, 2).toUpperCase();
  return `${first.charAt(0)}${last.charAt(0)}`.toUpperCase();
}

function getTone(seed: string): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i += 1) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }
  return AVATAR_TONES[hash % AVATAR_TONES.length] ?? AVATAR_TONES[0];
}

interface SettingsAvatarProps {
  name: string;
  seed: string;
  size?: "sm" | "md" | "lg";
}

export function SettingsAvatar({
  name,
  seed,
  size = "md",
}: SettingsAvatarProps) {
  return (
    <span
      aria-hidden="true"
      className={cn(
        "flex shrink-0 items-center justify-center rounded-full font-semibold tracking-tight",
        getTone(seed),
        size === "sm"
          ? "h-8 w-8 text-[11px]"
          : size === "lg"
            ? "h-12 w-12 text-sm"
            : "h-9 w-9 text-xs",
      )}
    >
      {getInitials(name)}
    </span>
  );
}

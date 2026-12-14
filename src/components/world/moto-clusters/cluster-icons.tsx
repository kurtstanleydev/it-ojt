"use client";

export function formatLapTime(sec: number): string {
  const safe = Math.max(0, sec);
  const mins = Math.floor(safe / 60);
  const rem = safe - mins * 60;
  return `${String(mins).padStart(2, "0")}:${rem.toFixed(1).padStart(4, "0")}`;
}

export function getShortClockText(): string {
  try {
    return new Intl.DateTimeFormat("en-PH", {
      timeZone: "Asia/Manila",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
  } catch {
    return "12:00";
  }
}

export function TurnArrowIcon({ dir, active }: { dir: "left" | "right"; active: boolean }) {
  return (
    <svg
      viewBox="0 0 18 14"
      className={`h-3 w-3.5 transition-colors ${active ? "text-emerald-400 drop-shadow-[0_0_5px_#34d399]" : "text-zinc-700/80"}`}
      aria-hidden="true"
    >
      {dir === "left" ? (
        <path d="M1 7L8 1.5V4.6H17V9.4H8V12.5L1 7Z" fill="currentColor" />
      ) : (
        <path d="M17 7L10 1.5V4.6H1V9.4H10V12.5L17 7Z" fill="currentColor" />
      )}
    </svg>
  );
}

export function HighBeamIcon({ active }: { active: boolean }) {
  return (
    <svg
      viewBox="0 0 22 14"
      className={`h-3 w-4 transition-colors ${active ? "text-sky-400 drop-shadow-[0_0_6px_#38bdf8]" : "text-zinc-700/80"}`}
      aria-hidden="true"
    >
      <path d="M10 2C14.8 2 18 4 18 7C18 10 14.8 12 10 12V2Z" fill="currentColor" />
      <path d="M2 3.2H8M1.5 5.7H8M1.5 8.3H8M2 10.8H8" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  );
}

export function AbsIcon({ active = true }: { active?: boolean }) {
  return (
    <span
      className={`inline-flex items-center rounded-full border px-1 font-mono text-[7px] font-black leading-tight tracking-tighter ${
        active ? "border-amber-400/70 text-amber-400" : "border-zinc-800 text-zinc-700"
      }`}
    >
      ABS
    </span>
  );
}

export function TcsIcon({ enabled, intervening }: { enabled?: boolean; intervening?: boolean }) {
  return (
    <span
      className={`inline-flex items-center gap-0.5 font-mono text-[7.5px] font-black tracking-tight ${
        intervening
          ? "animate-pulse text-amber-300 drop-shadow-[0_0_6px_#fbbf24]"
          : enabled
            ? "text-amber-400/75"
            : "text-zinc-700"
      }`}
    >
      <svg viewBox="0 0 16 14" className="h-2.5 w-3" aria-hidden="true">
        <path
          d="M4 11C5 9 3 7.5 4.5 5.5M11 11C12 9 10 7.5 11.5 5.5M5 3.5H11"
          stroke="currentColor"
          strokeWidth="1.5"
          fill="none"
          strokeLinecap="round"
        />
      </svg>
      <span>TCS</span>
    </span>
  );
}

export function IssIcon({ enabled, standby }: { enabled?: boolean; standby?: boolean }) {
  return (
    <span
      className={`inline-flex h-3.5 w-3.5 items-center justify-center rounded-full border font-mono text-[8px] font-black leading-none ${
        standby
          ? "animate-pulse border-emerald-400 bg-emerald-400/20 text-emerald-300"
          : enabled
            ? "border-emerald-500/70 text-emerald-400"
            : "border-zinc-800 text-zinc-700"
      }`}
      title="Idling Stop System"
    >
      A
    </span>
  );
}

export function EngineMilIcon({ dim = true }: { dim?: boolean }) {
  return (
    <svg
      viewBox="0 0 18 14"
      className={`h-2.5 w-3.5 ${dim ? "text-amber-500/35" : "text-amber-400"}`}
      aria-hidden="true"
    >
      <path
        d="M5 3H11M8 3V5M3 6H5V5H12L14 7H16V11H14L12 12H5V10H3V6Z"
        stroke="currentColor"
        strokeWidth="1.4"
        fill="none"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SmartKeyIcon({ active = true }: { active?: boolean }) {
  return (
    <svg
      viewBox="0 0 18 14"
      className={`h-2.5 w-3.5 ${active ? "text-emerald-400/80" : "text-zinc-700"}`}
      aria-hidden="true"
    >
      <circle cx="5.5" cy="7" r="2.7" stroke="currentColor" strokeWidth="1.4" fill="none" />
      <path d="M8.2 7H15.5M12.5 7V9.5M14.8 7V9" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" />
    </svg>
  );
}

export function FuelPumpIcon({ className = "h-2.5 w-2.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" className={className} aria-hidden="true">
      <rect x="2" y="2" width="6.5" height="10" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <rect x="3.4" y="3.5" width="3.7" height="2.6" fill="currentColor" />
      <path d="M8.5 5.5H10.5L11.5 7V10.5C11.5 11.2 10.7 11.5 10.2 11V8" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

export function YConnectClusterIcons() {
  return (
    <div className="flex items-center gap-1 text-sky-300/85" title="Yamaha Y-Connect">
      <svg viewBox="0 0 12 14" className="h-2.5 w-2" aria-hidden="true">
        <rect x="2" y="1" width="8" height="12" rx="1.5" stroke="currentColor" strokeWidth="1.3" fill="none" />
        <circle cx="6" cy="10.5" r="0.8" fill="currentColor" />
      </svg>
      <svg viewBox="0 0 14 12" className="h-2 w-2.5 opacity-75" aria-hidden="true">
        <rect x="1" y="2" width="12" height="8" rx="1" stroke="currentColor" strokeWidth="1.2" fill="none" />
        <path d="M1.5 2.5L7 7L12.5 2.5" stroke="currentColor" strokeWidth="1.1" fill="none" />
      </svg>
      <span className="inline-flex items-center gap-[1px] rounded-[2px] border border-sky-300/60 px-0.5 py-[1px]">
        <span className="h-1.5 w-1 bg-sky-300" />
        <span className="h-1.5 w-1 bg-sky-300" />
        <span className="h-1.5 w-1 bg-sky-300" />
        <span className="h-1.5 w-1 bg-sky-300/25" />
      </span>
    </div>
  );
}

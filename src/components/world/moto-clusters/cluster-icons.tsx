"use client";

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

export function FuelPumpIcon({ className = "h-2.5 w-2.5" }: { className?: string }) {
  return (
    <svg viewBox="0 0 14 14" className={className} aria-hidden="true">
      <rect x="2" y="2" width="6.5" height="10" rx="1" stroke="currentColor" strokeWidth="1.3" fill="none" />
      <rect x="3.4" y="3.5" width="3.7" height="2.6" fill="currentColor" />
      <path d="M8.5 5.5H10.5L11.5 7V10.5C11.5 11.2 10.7 11.5 10.2 11V8" stroke="currentColor" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </svg>
  );
}

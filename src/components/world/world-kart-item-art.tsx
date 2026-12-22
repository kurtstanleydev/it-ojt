"use client";

import { useId } from "react";
import type { KartItemKind } from "@/lib/world/vehicles/kart-items";

export const ITEM_FRAME_TONE: Record<KartItemKind, { ring: string; glow: string; pill: string; touch: string }> = {
  nitro: {
    ring: "border-orange-400/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(251,146,60,0.45)]",
    pill: "border-orange-400/75 bg-orange-950/92 text-orange-100", touch: "border-orange-400/90 bg-zinc-950/92 text-orange-200",
  },
  "triple-nitro": {
    ring: "border-amber-400/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(251,146,60,0.55)]",
    pill: "border-amber-400/80 bg-orange-950/92 text-amber-100", touch: "border-amber-400/90 bg-zinc-950/92 text-amber-200",
  },
  banana: {
    ring: "border-yellow-300/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(250,204,21,0.45)]",
    pill: "border-yellow-400/75 bg-amber-950/92 text-yellow-100", touch: "border-yellow-400/90 bg-zinc-950/92 text-yellow-200",
  },
  shell: {
    ring: "border-rose-400/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(251,113,133,0.45)]",
    pill: "border-rose-400/75 bg-rose-950/92 text-rose-100", touch: "border-rose-400/90 bg-zinc-950/92 text-rose-200",
  },
  shield: {
    ring: "border-sky-300/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(56,189,248,0.45)]",
    pill: "border-sky-400/75 bg-sky-950/92 text-sky-100", touch: "border-sky-400/90 bg-zinc-950/92 text-sky-200",
  },
  zap: {
    ring: "border-purple-400/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(192,132,252,0.48)]",
    pill: "border-purple-400/75 bg-purple-950/92 text-purple-100", touch: "border-purple-400/90 bg-zinc-950/92 text-purple-200",
  },
  star: {
    ring: "border-amber-300/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(250,204,21,0.58)]",
    pill: "border-amber-300/80 bg-amber-950/92 text-amber-100", touch: "border-amber-300/95 bg-zinc-950/92 text-amber-200",
  },
  "blue-shell": {
    ring: "border-cyan-300/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(6,182,212,0.55)]",
    pill: "border-cyan-400/80 bg-cyan-950/92 text-cyan-100", touch: "border-cyan-400/90 bg-zinc-950/92 text-cyan-200",
  },
  "oil-bomb": {
    ring: "border-slate-400/90 bg-zinc-950/92", glow: "shadow-[0_0_20px_rgba(148,163,184,0.4)]",
    pill: "border-slate-400/75 bg-slate-900/95 text-slate-100", touch: "border-slate-400/85 bg-zinc-950/92 text-slate-200",
  },
  magnet: {
    ring: "border-fuchsia-400/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(232,121,249,0.48)]",
    pill: "border-fuchsia-400/75 bg-fuchsia-950/92 text-fuchsia-100", touch: "border-fuchsia-400/90 bg-zinc-950/92 text-fuchsia-200",
  },
  firework: {
    ring: "border-red-400/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(239,68,68,0.52)]",
    pill: "border-red-400/80 bg-red-950/92 text-red-100", touch: "border-red-400/90 bg-zinc-950/92 text-red-200",
  },
  "spring-trap": {
    ring: "border-pink-400/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(244,114,182,0.48)]",
    pill: "border-pink-400/75 bg-pink-950/92 text-pink-100", touch: "border-pink-400/90 bg-zinc-950/92 text-pink-200",
  },
  "warp-portal": {
    ring: "border-indigo-400/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(129,140,248,0.55)]",
    pill: "border-indigo-400/80 bg-indigo-950/92 text-indigo-100", touch: "border-indigo-400/90 bg-zinc-950/92 text-indigo-200",
  },
  "ice-freeze": {
    ring: "border-cyan-200/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(165,243,252,0.52)]",
    pill: "border-cyan-300/80 bg-cyan-950/92 text-cyan-100", touch: "border-cyan-300/90 bg-zinc-950/92 text-cyan-100",
  },
  "hyper-jet": {
    ring: "border-emerald-300/95 bg-zinc-950/92", glow: "shadow-[0_0_26px_rgba(52,211,153,0.58)]",
    pill: "border-emerald-400/80 bg-emerald-950/92 text-emerald-100", touch: "border-emerald-400/90 bg-zinc-950/92 text-emerald-100",
  },
  "ink-splat": {
    ring: "border-zinc-400/90 bg-zinc-950/92", glow: "shadow-[0_0_20px_rgba(161,161,170,0.42)]",
    pill: "border-zinc-400/75 bg-zinc-900/95 text-zinc-100", touch: "border-zinc-400/85 bg-zinc-950/92 text-zinc-200",
  },
  "fake-box": {
    ring: "border-rose-500/95 bg-zinc-950/92", glow: "shadow-[0_0_22px_rgba(244,63,94,0.5)]",
    pill: "border-rose-500/80 bg-rose-950/92 text-rose-100", touch: "border-rose-500/90 bg-zinc-950/92 text-rose-200",
  },
  shockwave: {
    ring: "border-cyan-400/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(34,211,238,0.55)]",
    pill: "border-cyan-400/80 bg-cyan-950/92 text-cyan-100", touch: "border-cyan-400/90 bg-zinc-950/92 text-cyan-200",
  },
  "turbo-barrage": {
    ring: "border-rose-300/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(244,63,94,0.55)]",
    pill: "border-rose-400/80 bg-rose-950/92 text-rose-100", touch: "border-rose-400/90 bg-zinc-950/92 text-rose-200",
  },
  "coin-jackpot": {
    ring: "border-yellow-400/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(250,204,21,0.6)]",
    pill: "border-yellow-400/80 bg-amber-950/92 text-yellow-100", touch: "border-yellow-400/90 bg-zinc-950/92 text-yellow-200",
  },
  "phantom-cloak": {
    ring: "border-violet-300/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(167,139,250,0.55)]",
    pill: "border-violet-400/80 bg-violet-950/92 text-violet-100", touch: "border-violet-400/90 bg-zinc-950/92 text-violet-200",
  },
  "mega-mushroom": {
    ring: "border-amber-400/95 bg-zinc-950/92", glow: "shadow-[0_0_26px_rgba(245,158,11,0.6)]",
    pill: "border-amber-400/80 bg-amber-950/92 text-amber-100", touch: "border-amber-400/90 bg-zinc-950/92 text-amber-200",
  },
  boomerang: {
    ring: "border-sky-400/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(56,189,248,0.55)]",
    pill: "border-sky-400/80 bg-sky-950/92 text-sky-100", touch: "border-sky-400/90 bg-zinc-950/92 text-sky-200",
  },
  "frost-nova": {
    ring: "border-cyan-200/95 bg-zinc-950/92", glow: "shadow-[0_0_24px_rgba(165,243,252,0.58)]",
    pill: "border-cyan-300/80 bg-cyan-950/92 text-cyan-100", touch: "border-cyan-300/90 bg-zinc-950/92 text-cyan-100",
  },
  "nitro-vortex": {
    ring: "border-emerald-300/95 bg-zinc-950/92", glow: "shadow-[0_0_26px_rgba(52,211,153,0.58)]",
    pill: "border-emerald-400/80 bg-emerald-950/92 text-emerald-100", touch: "border-emerald-400/90 bg-zinc-950/92 text-emerald-100",
  },
};

/** Bold crafted arcade SVG art for all 17 Karting GP power items + empty rainbow `?` cube. */
export function KartPowerItemArt({ kind, className, charges }: { kind: KartItemKind | "empty"; className?: string; charges?: number }) {
  const gradId = useId();
  if (kind === "empty") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.82" />
            <stop offset="35%" stopColor="#6366F1" stopOpacity="0.72" />
            <stop offset="68%" stopColor="#EC4899" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0.84" />
          </linearGradient>
        </defs>
        <g transform="translate(22 22) rotate(45) translate(-12.5 -12.5)">
          <rect x="0" y="0" width="25" height="25" rx="4.5" fill={`url(#${gradId})`} stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.9" />
        </g>
        <text x="22" y="27.5" textAnchor="middle" fontSize="18.5" fontWeight="900" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.75">?</text>
      </svg>
    );
  }
  if (kind === "nitro" || kind === "triple-nitro") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 4 C29 12 34 18 33 27 C32 34 27 39 22 40 C17 39 12 34 11 27 C10 18 15 12 22 4 Z" fill="#F97316" stroke="#FFEDD5" strokeWidth="1.8" />
        <path d="M22 13 C26.5 18.5 29 22.5 28 28.5 C27 33 24.5 36 22 36.5 C19.5 36 17 33 16 28.5 C15 22.5 17.5 18.5 22 13 Z" fill="#FACC15" />
        {kind === "triple-nitro" ? (
          <text x="34" y="14" textAnchor="middle" fontSize="11" fontWeight="900" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.6">×{charges && charges > 0 ? charges : 3}</text>
        ) : null}
      </svg>
    );
  }
  if (kind === "banana") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 7 C24.5 7 26 9 25.5 12 C28 19 34 24 37 28 C32 31 27 29 24 25 C22 31 18 35 12 36 C12 30 15 25 18 22 C13 24 9 27 7 29 C8 22 15 18 18.5 12 C18 9 19.5 7 22 7 Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.6" />
        <rect x="20" y="5" width="4" height="4.5" rx="1.2" fill="#78350F" />
      </svg>
    );
  }
  if (kind === "shell") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <ellipse cx="22" cy="28" rx="15" ry="7.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
        <path d="M9 26 C9 14 14.5 8 22 8 C29.5 8 35 14 35 26 C31 28.5 13 28.5 9 26 Z" fill="#EF4444" stroke="#FECDD3" strokeWidth="1.6" />
      </svg>
    );
  }
  if (kind === "blue-shell") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M4 18 L12 16 L11 23 Z M40 18 L32 16 L33 23 Z" fill="#F8FAFC" />
        <ellipse cx="22" cy="30" rx="14" ry="6.5" fill="#F8FAFC" />
        <path d="M10 28 C10 16 15 11 22 11 C29 11 34 16 34 28 C30 30 14 30 10 28 Z" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.6" />
        <polygon points="22,4 25,12 19,12" fill="#FFFFFF" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <polygon points="22,4 27.4,15.2 39.6,16.8 30.8,25.4 32.9,37.6 22,31.8 11.1,37.6 13.2,25.4 4.4,16.8 16.6,15.2" fill="#FACC15" stroke="#FEF9C3" strokeWidth="2" />
      </svg>
    );
  }
  if (kind === "firework") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <polygon points="22,4 31,15 13,15" fill="#EF4444" stroke="#FECACA" strokeWidth="1.4" />
        <rect x="16" y="15" width="12" height="16" rx="2" fill="#F8FAFC" stroke="#EF4444" strokeWidth="1.6" />
        <path d="M16 21 L28 18 M16 27 L28 24" stroke="#EF4444" strokeWidth="2.4" />
        <path d="M19 31 L22 40 L25 31 Z" fill="#FACC15" />
      </svg>
    );
  }
  if (kind === "spring-trap") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <rect x="8" y="10" width="28" height="6" rx="3" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1.5" />
        <path d="M12 16 L32 22 L12 28 L32 34" fill="none" stroke="#E2E8F0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" />
        <rect x="10" y="34" width="24" height="5" rx="2" fill="#475569" />
      </svg>
    );
  }
  if (kind === "warp-portal") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="22" cy="22" r="16" fill="#312E81" stroke="#818CF8" strokeWidth="2.4" />
        <circle cx="22" cy="22" r="10" fill="none" stroke="#38BDF8" strokeWidth="2.4" strokeDasharray="8 4" />
        <circle cx="22" cy="22" r="4.5" fill="#E0E7FF" />
      </svg>
    );
  }
  if (kind === "ice-freeze") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 5 V39 M5 22 H39 M10 10 L34 34 M34 10 L10 34" stroke="#67E8F9" strokeWidth="3" strokeLinecap="round" />
        <circle cx="22" cy="22" r="5" fill="#ECFEFF" />
      </svg>
    );
  }
  if (kind === "hyper-jet") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 4 C29 10 32 18 32 31 L22 27 L12 31 C12 18 15 10 22 4 Z" fill="#10B981" stroke="#D1FAE5" strokeWidth="1.6" />
        <path d="M16 32 L22 41 L28 32 Z" fill="#FACC15" />
        <circle cx="22" cy="17" r="3.2" fill="#ECFDF5" />
      </svg>
    );
  }
  if (kind === "ink-splat") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="22" cy="22" r="11" fill="#18181B" stroke="#A1A1AA" strokeWidth="1.6" />
        <circle cx="11" cy="13" r="4" fill="#18181B" stroke="#A1A1AA" strokeWidth="1.2" />
        <circle cx="34" cy="15" r="3.5" fill="#18181B" stroke="#A1A1AA" strokeWidth="1.2" />
        <circle cx="32" cy="33" r="4.5" fill="#18181B" stroke="#A1A1AA" strokeWidth="1.2" />
      </svg>
    );
  }
  if (kind === "fake-box") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <g transform="translate(22 22) rotate(45) translate(-12.5 -12.5)">
          <rect x="0" y="0" width="25" height="25" rx="4.5" fill="#DC2626" stroke="#FECDD3" strokeWidth="2" />
        </g>
        <text x="22" y="28" textAnchor="middle" fontSize="18" fontWeight="900" fill="#FFFFFF" transform="rotate(180 22 22)">?</text>
      </svg>
    );
  }
  if (kind === "oil-bomb") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <ellipse cx="22" cy="34" rx="16" ry="5.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.4" />
        <path d="M22 7 C27 16 32 22 32 27 C32 32.5 27.5 36 22 36 C16.5 36 12 32.5 12 27 C12 22 17 16 22 7 Z" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === "magnet") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M11 10 V24 A11 11 0 0 0 33 24 V10 H26 V24 A4 4 0 0 1 18 24 V10 Z" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1.6" />
        <rect x="11" y="9" width="7" height="6" rx="1" fill="#E2E8F0" />
        <rect x="26" y="9" width="7" height="6" rx="1" fill="#E2E8F0" />
      </svg>
    );
  }
  if (kind === "shield") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="22" cy="22" r="15.5" fill="#0EA5E9" fillOpacity="0.28" stroke="#38BDF8" strokeWidth="2.2" />
        <polygon points="22,9 32.5,15 32.5,29 22,35 11.5,29 11.5,15" fill="#38BDF8" fillOpacity="0.48" stroke="#E0F2FE" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === "shockwave") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="22" cy="22" r="16" fill="none" stroke="#22D3EE" strokeWidth="2.5" strokeDasharray="5 3" />
        <circle cx="22" cy="22" r="10.5" fill="none" stroke="#38BDF8" strokeWidth="2.4" />
        <circle cx="22" cy="22" r="5" fill="#E0F2FE" />
      </svg>
    );
  }
  if (kind === "turbo-barrage") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="13" cy="28" r="7.5" fill="#E11D48" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="31" cy="28" r="7.5" fill="#E11D48" stroke="#FFFFFF" strokeWidth="1.5" />
        <circle cx="22" cy="15" r="8" fill="#F43F5E" stroke="#FFFFFF" strokeWidth="1.8" />
        <text x="35" y="13" textAnchor="middle" fontSize="10.5" fontWeight="900" fill="#FFFFFF">×3</text>
      </svg>
    );
  }
  if (kind === "coin-jackpot") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="17" cy="26" r="10" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.8" />
        <circle cx="27" cy="18" r="10.5" fill="#FACC15" stroke="#FFFFFF" strokeWidth="1.8" />
        <text x="27" y="22.5" textAnchor="middle" fontSize="12" fontWeight="900" fill="#78350F">+4</text>
      </svg>
    );
  }
  if (kind === "phantom-cloak") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M12 34 L12 20 C12 12 16 7 22 7 C28 7 32 12 32 20 L32 34 L27 30 L22 34 L17 30 Z" fill="#A78BFA" fillOpacity="0.88" stroke="#F5F3FF" strokeWidth="1.8" />
        <circle cx="18.5" cy="19" r="2.2" fill="#0F172A" />
        <circle cx="25.5" cy="19" r="2.2" fill="#0F172A" />
      </svg>
    );
  }
  if (kind === "mega-mushroom") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M8 24 C8 12 15 7 22 7 C29 7 36 12 36 24 Z" fill="#F59E0B" stroke="#FEF08A" strokeWidth="1.8" />
        <circle cx="17" cy="16" r="3" fill="#EF4444" /><circle cx="27" cy="16" r="3" fill="#EF4444" />
        <rect x="15" y="24" width="14" height="12" rx="4" fill="#FEF3C7" stroke="#F59E0B" strokeWidth="1.6" />
      </svg>
    );
  }
  if (kind === "boomerang") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M10 13 C18 8 30 10 34 22 C35 28 32 34 27 35 C28 28 26 22 18 19 C14 18 11 16 10 13 Z" fill="#38BDF8" stroke="#E0F2FE" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === "frost-nova") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 6 V38 M6 22 H38 M11 11 L33 33 M33 11 L11 33" stroke="#67E8F9" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="22" cy="22" r="5.5" fill="#ECFEFF" stroke="#06B6D4" strokeWidth="1.8" />
      </svg>
    );
  }
  if (kind === "nitro-vortex") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M11 30 C16 18 26 12 35 14 M9 22 C15 12 24 8 33 10 M14 36 C20 26 28 22 36 23" fill="none" stroke="#34D399" strokeWidth="2.8" strokeLinecap="round" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <polygon points="25,4 10,23 20,23 16,40 34,19 23.5,19" fill="#FACC15" stroke="#E9D5FF" strokeWidth="2" />
    </svg>
  );
}

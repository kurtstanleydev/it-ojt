"use client";

import { useId } from "react";
import type { KartItemKind } from "@/lib/world/vehicles/kart-items";

export const ITEM_FRAME_TONE: Record<KartItemKind, { ring: string; glow: string; pill: string; touch: string }> = {
  nitro: {
    ring: "border-orange-400/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(251,146,60,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-orange-400/75 bg-orange-950/92 text-orange-100",
    touch: "border-orange-400/90 bg-zinc-950/92 text-orange-200 shadow-[0_0_0_1px_rgba(251,146,60,0.22)]",
  },
  banana: {
    ring: "border-yellow-300/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(250,204,21,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-yellow-400/75 bg-amber-950/92 text-yellow-100",
    touch: "border-yellow-400/90 bg-zinc-950/92 text-yellow-200 shadow-[0_0_0_1px_rgba(250,204,21,0.22)]",
  },
  shell: {
    ring: "border-rose-400/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(251,113,133,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-rose-400/75 bg-rose-950/92 text-rose-100",
    touch: "border-rose-400/90 bg-zinc-950/92 text-rose-200 shadow-[0_0_0_1px_rgba(251,113,133,0.22)]",
  },
  shield: {
    ring: "border-sky-300/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(56,189,248,0.45),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-sky-400/75 bg-sky-950/92 text-sky-100",
    touch: "border-sky-400/90 bg-zinc-950/92 text-sky-200 shadow-[0_0_0_1px_rgba(56,189,248,0.22)]",
  },
  zap: {
    ring: "border-purple-400/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(192,132,252,0.48),inset_0_1px_0_rgba(255,255,255,0.22)]",
    pill: "border-purple-400/75 bg-purple-950/92 text-purple-100",
    touch: "border-purple-400/90 bg-zinc-950/92 text-purple-200 shadow-[0_0_0_1px_rgba(192,132,252,0.22)]",
  },
  star: {
    ring: "border-amber-300/95 bg-zinc-950/92",
    glow: "shadow-[0_0_24px_rgba(250,204,21,0.58),inset_0_1px_0_rgba(255,255,255,0.3)]",
    pill: "border-amber-300/80 bg-amber-950/92 text-amber-100",
    touch: "border-amber-300/95 bg-zinc-950/92 text-amber-200 shadow-[0_0_0_1px_rgba(250,204,21,0.35)]",
  },
  "blue-shell": {
    ring: "border-cyan-300/95 bg-zinc-950/92",
    glow: "shadow-[0_0_24px_rgba(6,182,212,0.55),inset_0_1px_0_rgba(255,255,255,0.28)]",
    pill: "border-cyan-400/80 bg-cyan-950/92 text-cyan-100",
    touch: "border-cyan-400/90 bg-zinc-950/92 text-cyan-200 shadow-[0_0_0_1px_rgba(6,182,212,0.3)]",
  },
  "oil-bomb": {
    ring: "border-slate-400/90 bg-zinc-950/92",
    glow: "shadow-[0_0_20px_rgba(148,163,184,0.4),inset_0_1px_0_rgba(255,255,255,0.2)]",
    pill: "border-slate-400/75 bg-slate-900/95 text-slate-100",
    touch: "border-slate-400/85 bg-zinc-950/92 text-slate-200 shadow-[0_0_0_1px_rgba(148,163,184,0.24)]",
  },
  magnet: {
    ring: "border-fuchsia-400/95 bg-zinc-950/92",
    glow: "shadow-[0_0_22px_rgba(232,121,249,0.48),inset_0_1px_0_rgba(255,255,255,0.24)]",
    pill: "border-fuchsia-400/75 bg-fuchsia-950/92 text-fuchsia-100",
    touch: "border-fuchsia-400/90 bg-zinc-950/92 text-fuchsia-200 shadow-[0_0_0_1px_rgba(232,121,249,0.25)]",
  },
};

/** Bold crafted arcade SVG art for all 9 Karting GP power items + empty rainbow `?` cube. */
export function KartPowerItemArt({ kind, className }: { kind: KartItemKind | "empty"; className?: string }) {
  const gradId = useId();
  if (kind === "empty") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <defs>
          <linearGradient id={gradId} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#00E5FF" stopOpacity="0.82" />
            <stop offset="32%" stopColor="#6366F1" stopOpacity="0.72" />
            <stop offset="66%" stopColor="#EC4899" stopOpacity="0.76" />
            <stop offset="100%" stopColor="#FACC15" stopOpacity="0.84" />
          </linearGradient>
        </defs>
        <g transform="translate(22 22) rotate(45) translate(-12.5 -12.5)">
          <rect x="0" y="0" width="25" height="25" rx="4.5" fill={`url(#${gradId})`} stroke="#FFFFFF" strokeOpacity="0.9" strokeWidth="1.9" />
          <path d="M3 4 L21 4 L12.5 12.5 Z" fill="#FFFFFF" fillOpacity="0.28" />
        </g>
        <text x="22" y="27.5" textAnchor="middle" fontSize="18.5" fontWeight="900" fill="#FFFFFF" stroke="#0F172A" strokeWidth="0.75" fontFamily="ui-sans-serif, system-ui, sans-serif">
          ?
        </text>
      </svg>
    );
  }
  if (kind === "nitro") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 4 C29 12 34 18 33 27 C32 34 27 39 22 40 C17 39 12 34 11 27 C10 18 15 12 22 4 Z" fill="#F97316" stroke="#FFEDD5" strokeWidth="1.8" strokeLinejoin="round" />
        <path d="M22 13 C26.5 18.5 29 22.5 28 28.5 C27 33 24.5 36 22 36.5 C19.5 36 17 33 16 28.5 C15 22.5 17.5 18.5 22 13 Z" fill="#FACC15" />
        <path d="M22 21 C24.5 24 25.5 27 24.8 30.5 C24.2 33 23 34.5 22 34.8 C21 34.5 19.8 33 19.2 30.5 C18.5 27 19.5 24 22 21 Z" fill="#FFFBEB" />
      </svg>
    );
  }
  if (kind === "banana") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M22 7 C24.5 7 26 9 25.5 12 C28 19 34 24 37 28 C32 31 27 29 24 25 C22 31 18 35 12 36 C12 30 15 25 18 22 C13 24 9 27 7 29 C8 22 15 18 18.5 12 C18 9 19.5 7 22 7 Z" fill="#FACC15" stroke="#FEF9C3" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="20" y="5" width="4" height="4.5" rx="1.2" fill="#78350F" />
        <path d="M23 15 C25 19 28 23 32 26" stroke="#FEF08A" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (kind === "shell") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <ellipse cx="22" cy="28" rx="15" ry="7.5" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1.4" />
        <path d="M9 26 C9 14 14.5 8 22 8 C29.5 8 35 14 35 26 C31 28.5 13 28.5 9 26 Z" fill="#EF4444" stroke="#FECDD3" strokeWidth="1.6" />
        <polygon points="22,12 27.5,16 25.5,22 18.5,22 16.5,16" fill="#DC2626" stroke="#FCA5A5" strokeWidth="1.2" />
        <ellipse cx="17.5" cy="14" rx="3.2" ry="1.8" transform="rotate(-24 17.5 14)" fill="#FFFFFF" fillOpacity="0.55" />
      </svg>
    );
  }
  if (kind === "blue-shell") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M4 18 L12 16 L11 23 Z M40 18 L32 16 L33 23 Z" fill="#F8FAFC" stroke="#BAE6FD" strokeWidth="1" />
        <ellipse cx="22" cy="30" rx="14" ry="6.5" fill="#F8FAFC" stroke="#7DD3FC" strokeWidth="1.4" />
        <path d="M10 28 C10 16 15 11 22 11 C29 11 34 16 34 28 C30 30 14 30 10 28 Z" fill="#0284C7" stroke="#BAE6FD" strokeWidth="1.6" />
        <polygon points="22,4 25,12 19,12" fill="#FFFFFF" />
        <polygon points="13,10 17,15 12,17" fill="#FFFFFF" />
        <polygon points="31,10 32,17 27,15" fill="#FFFFFF" />
      </svg>
    );
  }
  if (kind === "star") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <polygon
          points="22,4 27.4,15.2 39.6,16.8 30.8,25.4 32.9,37.6 22,31.8 11.1,37.6 13.2,25.4 4.4,16.8 16.6,15.2"
          fill="#FACC15"
          stroke="#FEF9C3"
          strokeWidth="2"
          strokeLinejoin="round"
        />
        <circle cx="18.5" cy="20" r="1.8" fill="#0F172A" />
        <circle cx="25.5" cy="20" r="1.8" fill="#0F172A" />
      </svg>
    );
  }
  if (kind === "oil-bomb") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <ellipse cx="22" cy="34" rx="16" ry="5.5" fill="#1E293B" stroke="#94A3B8" strokeWidth="1.4" />
        <path d="M22 7 C27 16 32 22 32 27 C32 32.5 27.5 36 22 36 C16.5 36 12 32.5 12 27 C12 22 17 16 22 7 Z" fill="#0F172A" stroke="#CBD5E1" strokeWidth="1.8" />
        <path d="M18 22 C16.5 25 17 29 19.5 31" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (kind === "magnet") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <path d="M11 10 V24 A11 11 0 0 0 33 24 V10 H26 V24 A4 4 0 0 1 18 24 V10 Z" fill="#EC4899" stroke="#FBCFE8" strokeWidth="1.6" strokeLinejoin="round" />
        <rect x="11" y="9" width="7" height="6" rx="1" fill="#E2E8F0" />
        <rect x="26" y="9" width="7" height="6" rx="1" fill="#E2E8F0" />
        <path d="M19 6 L22 3 L25 6" stroke="#38BDF8" strokeWidth="2" strokeLinecap="round" fill="none" />
      </svg>
    );
  }
  if (kind === "shield") {
    return (
      <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
        <circle cx="22" cy="22" r="15.5" fill="#0EA5E9" fillOpacity="0.28" stroke="#38BDF8" strokeWidth="2.2" />
        <polygon points="22,9 32.5,15 32.5,29 22,35 11.5,29 11.5,15" fill="#38BDF8" fillOpacity="0.48" stroke="#E0F2FE" strokeWidth="1.8" strokeLinejoin="round" />
        <circle cx="22" cy="22" r="5" fill="#E0F2FE" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 44 44" className={className} aria-hidden="true">
      <polygon points="25,4 10,23 20,23 16,40 34,19 23.5,19" fill="#FACC15" stroke="#E9D5FF" strokeWidth="2" strokeLinejoin="round" />
      <polygon points="23.5,10 15,21 21.5,21 19,32 29,21 22.5,21" fill="#FEF9C3" />
    </svg>
  );
}

"use client";

import type { FpsBuyItemId, FpsWeaponId } from "@/lib/world/fps/fps-types";

interface IconProps {
  className?: string;
}

/** Crisp tactical SVG silhouettes for every FPS weapon and equipment item. */
export function FpsWeaponIcon({
  weapon,
  className = "h-4 w-8",
}: {
  weapon: FpsWeaponId | FpsBuyItemId | "hegrenade" | "flashbang";
  className?: string;
}) {
  switch (weapon) {
    case "ak47":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M2 14l8-4h16l3-2h11l2 2h16v2.5H43l-1 1.5h-5l1.8 7.5-3.2.8-2.2-8.3H23l-2.5 5H17l1.5-5H12l-9 3.8z" />
          <rect x="48" y="7" width="2" height="3.5" />
          <rect x="31" y="7.5" width="7" height="1.8" opacity="0.7" />
        </svg>
      );
    case "m4a1":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M2 9h8v6H2zm8 1.5h13v-3h9v3h14v-1h16v3.5H46v1H36l1 7h-3.2l-1.2-7H23l-2 5h-3l1.2-5H10z" />
          <rect x="24" y="6" width="6" height="2" opacity="0.85" />
        </svg>
      );
    case "mp5":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6 10h8v4H6zm8-1h28v2h10v2.5H42v1.5h-5l1.5 6.5-3 .7-1.6-7.2H25l-1.8 5H20l1.2-5H14z" />
          <rect x="44" y="7.5" width="2.2" height="2.5" />
        </svg>
      );
    case "shotgun":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M2 15l10-5h48v2.5H43v2H31v-2H21l-3 4h-3l2-4h-5l-9 5z" />
          <rect x="33" y="13" width="13" height="2.6" rx="0.6" opacity="0.85" />
        </svg>
      );
    case "awp":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M1 11h11l3-1.5h22v1h24v2.2H63v1.3h-4v-1H37v1.5h-5v5h-3.5v-5H20l-2 4.5h-3.5l1.5-4.5H12L1 15z" />
          <path d="M20 5.5h15v2.8H20zm15-.6h3.5v4H35z" opacity="0.9" />
          <rect x="24" y="8.2" width="1.8" height="1.6" />
          <rect x="31" y="8.2" width="1.8" height="1.6" />
        </svg>
      );
    case "famas":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M4 11h14V7h22v4h6v1h14v2H46v1H33l-1.5 5h-3l1-5H19l-1 6h-3.2l.8-6H4z" />
          <rect x="21" y="9" width="16" height="2" fill="#09090B" opacity="0.6" />
        </svg>
      );
    case "p90":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M8 10h24V8h10v2h8v1h6v2.2h-6v2.3H34l-3 3.5H12l-4-2.5z" />
          <rect x="14" y="13" width="6" height="2.4" rx="1" fill="#09090B" opacity="0.65" />
          <rect x="24" y="13" width="5" height="2.4" rx="1" fill="#09090B" opacity="0.65" />
        </svg>
      );
    case "scout":
      return (
        <svg viewBox="0 0 64 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M2 12l10-2h22v1h26v1.8H34v1.4h-7v3.8h-3v-3.8h-9l-2 3.8H9.5l1.5-3.8H2z" />
          <path d="M22 6.5h13v2.2H22z" opacity="0.9" />
          <rect x="25" y="8.7" width="1.6" height="1.3" />
          <rect x="31" y="8.7" width="1.6" height="1.3" />
        </svg>
      );
    case "usp":
      return (
        <svg viewBox="0 0 54 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M6 7h20v4.5H16l-1.2 2.2H12l-2 6.8H6.2l2.2-8H6z" />
          <rect x="26" y="7.5" width="21" height="3.6" rx="1" opacity="0.9" />
        </svg>
      );
    case "deagle":
      return (
        <svg viewBox="0 0 44 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M8 6h28v5.5H20l-1.5 2.5H16l-2.5 7.5H8.5l2.5-9H8z" />
          <rect x="19" y="11.5" width="4" height="2.5" opacity="0.65" />
        </svg>
      );
    case "knife":
      return (
        <svg viewBox="0 0 48 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M5 13h11v-3h2v6h-2v-1H5zm13-3h21l6 2.2-5 3.3H18z" />
        </svg>
      );
    case "hegrenade":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M10 3h5l2 2-1.5 1.2L14 5h-1v2.2A6.2 6.2 0 0 1 18 13.3C18 17 15.3 20 12 20s-6-3-6-6.7A6.2 6.2 0 0 1 11 7.2V5h-1V3z" />
          <path d="M8.5 11.5h7M8.2 15h7.6" stroke="#09090B" strokeWidth="1.2" opacity="0.6" />
        </svg>
      );
    case "flashbang":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M9 3h6v2h-1.5v2h2.5v12a2 2 0 0 1-2 2h-4a2 2 0 0 1-2-2V7h2.5V5H9z" />
          <path d="M9 11h6v2H9zm0 4h6v1.5H9z" fill="#09090B" opacity="0.55" />
        </svg>
      );
    case "armor":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M12 2L4 5.5v5.8c0 5 3.4 9.6 8 10.7 4.6-1.1 8-5.7 8-10.7V5.5L12 2zm0 3.2l5 2.2v3.9c0 3.5-2.2 6.8-5 7.8-2.8-1-5-4.3-5-7.8V7.4l5-2.2z" />
        </svg>
      );
    case "ammo":
      return (
        <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
          <path d="M5 9c0-2.5 1.5-5 2-5s2 2.5 2 5v10H5V9zm5 0c0-2.5 1.5-5 2-5s2 2.5 2 5v10h-4V9zm5 0c0-2.5 1.5-5 2-5s2 2.5 2 5v10h-4V9z" />
        </svg>
      );
  }
}

export function FpsFireIcon({ className = "h-7 w-7" }: IconProps) {
  return (
    <svg viewBox="0 0 28 28" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" className={className} aria-hidden="true">
      <circle cx="14" cy="14" r="7.5" />
      <path d="M14 2.5v4.5M14 21v4.5M2.5 14H7M21 14h4.5" />
      <circle cx="14" cy="14" r="2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FpsScopeIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" />
      <path d="M12 3.5v4M12 16.5v4M3.5 12h4M16.5 12h4" />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FpsReloadIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M20 12a8 8 0 1 1-2.3-5.6L20 8.5" />
      <path d="M20 3.5v5h-5" />
    </svg>
  );
}

export function FpsCrouchIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <circle cx="13.5" cy="5.5" r="2.2" />
      <path d="M9.5 10.5l3.5-1.5 4 2.2-1.2 2-2.6-1.2-1.8 2.8 3.6 2.2v4h-2.4v-2.6L9 16.2l-1.5 4.8H5l2.2-7.2 2.3-3.3z" />
    </svg>
  );
}

export function FpsJumpIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <path d="M12 19V6" />
      <path d="M6.5 11.5L12 6l5.5 5.5" />
      <path d="M7 21h10" opacity="0.65" />
    </svg>
  );
}

export function FpsSprintIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 3L6 13.5h5.2L9.8 21 18 10.5h-5.2L13.5 3z" />
    </svg>
  );
}

export function FpsHealthIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6V3z" />
    </svg>
  );
}

export function FpsHeadshotIcon({ className = "h-3.5 w-3.5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="7.5" />
      <path d="M12 2v4M12 18v4M2 12h4M18 12h4" />
      <circle cx="12" cy="12" r="2.2" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function FpsBuyCrateIcon({ className = "h-4 w-4" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <path d="M3 10h18M9 10v9M15 10v9" opacity="0.7" />
      <path d="M8 5V3.5h8V5" />
    </svg>
  );
}

/** Iconic Classic CS 1.6 green Buy Zone shopping-cart indicator. */
export function FpsBuyZoneCartIcon({ className = "h-5 w-5" }: IconProps) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <circle cx="9" cy="19.5" r="1.6" fill="currentColor" stroke="none" />
      <circle cx="17.5" cy="19.5" r="1.6" fill="currentColor" stroke="none" />
      <path d="M2.5 4.5h3l2.2 10.2h10.8l2.2-7.2H6.4" />
    </svg>
  );
}

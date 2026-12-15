"use client";

/**
 * Precision mechanical motorsport vector icons for motorcycle touch pedals & controls.
 * Designed for high-contrast readability on dark machined gunmetal surfaces.
 */

export function BrakeRotorIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <circle cx="12" cy="12" r="8.5" stroke="currentColor" strokeWidth="1.75" />
      <circle cx="12" cy="12" r="3.4" stroke="currentColor" strokeWidth="1.5" />
      <circle cx="12" cy="6.2" r="0.85" fill="currentColor" />
      <circle cx="16.1" cy="7.9" r="0.85" fill="currentColor" />
      <circle cx="17.8" cy="12" r="0.85" fill="currentColor" />
      <circle cx="16.1" cy="16.1" r="0.85" fill="currentColor" />
      <circle cx="12" cy="17.8" r="0.85" fill="currentColor" />
      <circle cx="7.9" cy="16.1" r="0.85" fill="currentColor" />
      <path
        d="M5.2 6.8A8.7 8.7 0 0 1 11 3.5h1.2v3.3H10.8a5.4 5.4 0 0 0-3.2 2.1L5.2 6.8Z"
        fill="currentColor"
        fillOpacity="0.9"
      />
    </svg>
  );
}

export function ThrottleChevronIcon({
  reverse = false,
  className,
}: {
  reverse?: boolean;
  className?: string;
}) {
  return (
    <svg
      viewBox="0 0 24 28"
      fill="none"
      className={className}
      style={reverse ? { transform: "rotate(180deg)" } : undefined}
      aria-hidden="true"
    >
      <path
        d="M5.5 11.5L12 5l6.5 6.5"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M5.5 18L12 11.5L18.5 18"
        stroke="currentColor"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
        strokeOpacity="0.72"
      />
      <path
        d="M7.5 23.5h9"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeOpacity="0.45"
      />
    </svg>
  );
}

export function DriftSlideIcon({ className }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      <path
        d="M4 18.5c2.2-1.6 4.4-4 5.6-7.2 1-2.6 2.8-4.5 6.2-5.3"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <path
        d="M8.5 19.5c2-1.4 3.8-3.4 4.9-6.2.8-2 2.2-3.4 4.8-4.1"
        stroke="currentColor"
        strokeWidth="1.6"
        strokeLinecap="round"
        strokeDasharray="2.5 2.5"
        strokeOpacity="0.75"
      />
      <path
        d="M14.5 3.8L18.6 6l-2.4 3.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function SteerChevronIcon({
  dir,
  className,
}: {
  dir: "left" | "right";
  className?: string;
}) {
  return (
    <svg viewBox="0 0 24 24" fill="none" className={className} aria-hidden="true">
      {dir === "left" ? (
        <>
          <path
            d="M15.5 5.5L8.5 12l7 6.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M19.5 8.5L15.5 12l4 3.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.45"
          />
        </>
      ) : (
        <>
          <path
            d="M8.5 5.5l7 6.5-7 6.5"
            stroke="currentColor"
            strokeWidth="2.4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M4.5 8.5L8.5 12l-4 3.5"
            stroke="currentColor"
            strokeWidth="1.8"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeOpacity="0.45"
          />
        </>
      )}
    </svg>
  );
}

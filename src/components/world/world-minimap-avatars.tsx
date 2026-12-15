"use client";

import { memo, useId, useMemo, type KeyboardEvent, type MouseEvent } from "react";

export interface MinimapAvatarMarker {
  readonly id: string;
  readonly firstName: string;
  readonly avatarUrl: string | null;
  readonly shirtColor: string;
  readonly x: number;
  readonly y: number;
  readonly isSelf: boolean;
}

export interface WorldCityMapAvatarPinsProps {
  markers: readonly MinimapAvatarMarker[];
  detailed?: boolean;
  onSelectMember?: (wx: number, wy: number) => void;
}

function getAvatarInitials(firstName: string): string {
  const cleaned = firstName.trim();
  if (!cleaned) return "?";
  const parts = cleaned.split(/[\s-]+/).filter(Boolean);
  if (parts.length >= 2) return `${parts[0]?.[0] ?? ""}${parts[1]?.[0] ?? ""}`.toUpperCase();
  return cleaned.slice(0, 1).toUpperCase();
}

export const WorldCityMapAvatarPins = memo(function WorldCityMapAvatarPins({
  markers,
  detailed = false,
  onSelectMember,
}: WorldCityMapAvatarPinsProps) {
  const rawId = useId();
  const idPrefix = useMemo(() => `map-av-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`, [rawId]);

  // Paint teammates first so self stays visible on top when pins overlap.
  const orderedMarkers = useMemo(() => {
    const others: MinimapAvatarMarker[] = [];
    const selfList: MinimapAvatarMarker[] = [];
    for (const m of markers) (m.isSelf ? selfList : others).push(m);
    return [...others, ...selfList];
  }, [markers]);

  if (orderedMarkers.length === 0) return null;

  return (
    <g aria-label="Online teammates on city map">
      <defs>
        {orderedMarkers.map((m, idx) => {
          const r = detailed ? (m.isSelf ? 190 : 155) : (m.isSelf ? 275 : 225);
          return (
            <clipPath key={`clip-${m.id}`} id={`${idPrefix}-${idx}`}>
              <circle cx={m.x} cy={m.y} r={r - 16} />
            </clipPath>
          );
        })}
      </defs>

      {orderedMarkers.map((m, idx) => {
        const r = detailed ? (m.isSelf ? 190 : 155) : (m.isSelf ? 275 : 225);
        const innerR = r - 16;
        const clipId = `${idPrefix}-${idx}`;
        const interactive = Boolean(detailed && !m.isSelf && onSelectMember);
        const rawLabel = (m.firstName || (m.isSelf ? "You" : "Intern")).trim();
        const label = rawLabel.length <= 12 ? rawLabel : `${rawLabel.slice(0, 11)}…`;
        const pillW = Math.max(360, Math.min(880, label.length * 76 + 150));
        const pillH = 168;
        const pillY = m.y + r + 38;

        const handleClick = (e: MouseEvent<SVGGElement>) => {
          if (!interactive || !onSelectMember) return;
          e.stopPropagation();
          onSelectMember(m.x, m.y);
        };

        const handleKeyDown = (e: KeyboardEvent<SVGGElement>) => {
          if (!interactive || !onSelectMember) return;
          if (e.key === "Enter" || e.key === " ") {
            e.stopPropagation();
            e.preventDefault();
            onSelectMember(m.x, m.y);
          }
        };

        return (
          <g
            key={m.id}
            onClick={interactive ? handleClick : undefined}
            onKeyDown={interactive ? handleKeyDown : undefined}
            role={interactive ? "button" : undefined}
            tabIndex={interactive ? 0 : undefined}
            aria-label={interactive ? `Walk to ${m.firstName}` : undefined}
            className={interactive ? "cursor-pointer focus:outline-none" : "pointer-events-none"}
          >
            <title>{m.isSelf ? `${m.firstName} (You)` : `Walk to ${m.firstName}`}</title>

            {m.isSelf ? (
              <>
                <circle cx={m.x} cy={m.y} r={r + 100} className="fill-primary/22 animate-pulse motion-reduce:animate-none" />
                <circle cx={m.x} cy={m.y} r={r + 44} className="fill-primary/32" />
              </>
            ) : null}

            <circle cx={m.x} cy={m.y} r={r} fill={m.shirtColor || "#2563EB"} />

            {/* Always render initials underneath so slow/offline avatar images never leave blank circles */}
            <text
              x={m.x}
              y={m.y}
              textAnchor="middle"
              dominantBaseline="central"
              fill="#FFFFFF"
              fontSize={Math.round(r * 0.92)}
              fontWeight="700"
              className="font-sans select-none"
            >
              {getAvatarInitials(m.firstName)}
            </text>

            {m.avatarUrl ? (
              <image
                href={m.avatarUrl}
                x={m.x - innerR}
                y={m.y - innerR}
                width={innerR * 2}
                height={innerR * 2}
                preserveAspectRatio="xMidYMid slice"
                clipPath={`url(#${clipId})`}
              />
            ) : null}

            <circle cx={m.x} cy={m.y} r={r + 16} fill="none" stroke="#FFFFFF" strokeWidth={detailed ? (m.isSelf ? 24 : 18) : (m.isSelf ? 34 : 26)} />
            <circle cx={m.x} cy={m.y} r={r} fill="none" strokeWidth={detailed ? (m.isSelf ? 32 : 24) : (m.isSelf ? 44 : 34)} className={m.isSelf ? "stroke-primary" : "stroke-emerald-500"} />

            {detailed ? (
              <g className="pointer-events-none">
                <rect x={m.x - pillW / 2} y={pillY} width={pillW} height={pillH} rx={pillH / 2} strokeWidth={m.isSelf ? 0 : 18} className={m.isSelf ? "fill-primary" : "fill-surface/95 stroke-border"} />
                <text x={m.x} y={pillY + pillH / 2} textAnchor="middle" dominantBaseline="central" fontSize="102" fontWeight="700" className={m.isSelf ? "fill-primary-foreground font-mono" : "fill-foreground font-mono"}>
                  {label}
                </text>
              </g>
            ) : null}
          </g>
        );
      })}
    </g>
  );
});

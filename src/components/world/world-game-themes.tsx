"use client";

export type GameThemeId =
  | "pickleball"
  | "badminton"
  | "karting"
  | "basketball"
  | "boxing"
  | "uno"
  | "ttt";

export interface GameThemeSpec {
  id: GameThemeId;
  venueLabel: string;
  headerBg: string;
  headerBorder: string;
  accentBarHex: string;
  activePillClass: string;
  ctaClass: string;
  inviteDotClass: string;
  cardRingClass: string;
}

export const GAME_THEME_SPECS: Record<GameThemeId, GameThemeSpec> = {
  pickleball: {
    id: "pickleball",
    venueLabel: "Resort Club",
    headerBg: "bg-[#0F5D5A]",
    headerBorder: "border-[#EC6B82]/45",
    accentBarHex: "#EC6B82",
    activePillClass: "bg-[#E11D48] text-white shadow-xs",
    ctaClass: "bg-[#E11D48] text-white hover:bg-[#BE123C]",
    inviteDotClass: "bg-[#F43F5E]",
    cardRingClass: "border-[#E11D48]/30 dark:border-[#FB7185]/30",
  },
  badminton: {
    id: "badminton",
    venueLabel: "Racket Rivals",
    headerBg: "bg-[#064E3B]",
    headerBorder: "border-[#38BDF8]/40",
    accentBarHex: "#10B981",
    activePillClass: "bg-[#059669] text-white shadow-xs",
    ctaClass: "bg-[#059669] text-white hover:bg-[#047857]",
    inviteDotClass: "bg-[#10B981]",
    cardRingClass: "border-[#059669]/30 dark:border-[#34D399]/30",
  },
  karting: {
    id: "karting",
    venueLabel: "1.1km GP Circuit",
    headerBg: "bg-[#16171C]",
    headerBorder: "border-[#DC2626]/55",
    accentBarHex: "#DC2626",
    activePillClass: "bg-[#DC2626] text-white shadow-xs",
    ctaClass: "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
    inviteDotClass: "bg-[#EF4444]",
    cardRingClass: "border-[#DC2626]/30 dark:border-[#F87171]/30",
  },
  basketball: {
    id: "basketball",
    venueLabel: "OJT Streetball",
    headerBg: "bg-[#7C2D12]",
    headerBorder: "border-[#FB923C]/45",
    accentBarHex: "#EA580C",
    activePillClass: "bg-[#EA580C] text-white shadow-xs",
    ctaClass: "bg-[#EA580C] text-white hover:bg-[#C2410C]",
    inviteDotClass: "bg-[#F97316]",
    cardRingClass: "border-[#EA580C]/30 dark:border-[#FB923C]/30",
  },
  boxing: {
    id: "boxing",
    venueLabel: "Moby Gym Ring",
    headerBg: "bg-[#6D1318]",
    headerBorder: "border-[#F59E0B]/45",
    accentBarHex: "#DC2626",
    activePillClass: "bg-[#DC2626] text-white shadow-xs",
    ctaClass: "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
    inviteDotClass: "bg-[#F59E0B]",
    cardRingClass: "border-[#DC2626]/30 dark:border-[#F87171]/30",
  },
  uno: {
    id: "uno",
    venueLabel: "Playroom Table",
    headerBg: "bg-[#14532D]",
    headerBorder: "border-[#FACC15]/45",
    accentBarHex: "#DC2626",
    activePillClass: "bg-[#DC2626] text-white shadow-xs",
    ctaClass: "bg-[#DC2626] text-white hover:bg-[#B91C1C]",
    inviteDotClass: "bg-[#FACC15]",
    cardRingClass: "border-[#16A34A]/35 dark:border-[#4ADE80]/30",
  },
  ttt: {
    id: "ttt",
    venueLabel: "Playroom Board",
    headerBg: "bg-[#1E293B]",
    headerBorder: "border-[#38BDF8]/40",
    accentBarHex: "#2563EB",
    activePillClass: "bg-[#2563EB] text-white shadow-xs",
    ctaClass: "bg-[#2563EB] text-white hover:bg-[#1D4ED8]",
    inviteDotClass: "bg-[#38BDF8]",
    cardRingClass: "border-[#2563EB]/30 dark:border-[#60A5FA]/30",
  },
};

/**
 * Bespoke architectural vector header graphics for each /world mini-game.
 * Clean geometric craft matching each in-world 3D venue—zero gradient slop or generic icons.
 */
export function GameThemeHeaderArt({
  theme,
  className = "right-12",
}: {
  theme: GameThemeId;
  className?: string;
}) {
  const baseCls = `pointer-events-none absolute inset-y-0 h-full w-[176px] select-none opacity-95 ${className}`;

  if (theme === "pickleball") {
    return (
      <svg viewBox="0 0 176 76" fill="none" aria-hidden="true" className={baseCls}>
        {/* Coastal court apron + Coral-Pink Kitchen + Net + Perforated Ball & Paddle */}
        <path d="M22 10H168V66H10L22 10Z" fill="#0F766E" fillOpacity="0.6" />
        <path d="M62 10H122V66H54L62 10Z" fill="#EC6B82" fillOpacity="0.86" />
        <path d="M22 10H168M10 66H168M62 10L54 66M122 10V66" stroke="#FFFFFF" strokeOpacity="0.68" strokeWidth="1.4" />
        <path d="M92 8V68" stroke="#FFFFFF" strokeWidth="1.9" strokeDasharray="3 2" />
        {/* Stylized Paddle */}
        <g transform="translate(132 18) rotate(14)">
          <rect x="0" y="0" width="21" height="27" rx="6.5" fill="#F472B6" stroke="#FFFFFF" strokeWidth="1.5" />
          <rect x="0" y="11.5" width="21" height="4" fill="#FFFFFF" fillOpacity="0.88" />
          <rect x="8" y="27" width="5" height="12" rx="2" fill="#1E293B" />
        </g>
        {/* Perforated Pickleball */}
        <g transform="translate(108 42)">
          <circle cx="0" cy="0" r="9.5" fill="#D9F99D" stroke="#365314" strokeWidth="1.2" />
          <circle cx="-3.5" cy="-2.5" r="1.4" fill="#4D7C0F" />
          <circle cx="3" cy="-3" r="1.4" fill="#4D7C0F" />
          <circle cx="0" cy="2.5" r="1.4" fill="#4D7C0F" />
          <circle cx="4.2" cy="2.2" r="1.2" fill="#4D7C0F" />
        </g>
      </svg>
    );
  }

  if (theme === "badminton") {
    return (
      <svg viewBox="0 0 176 76" fill="none" aria-hidden="true" className={baseCls}>
        {/* Tournament court markings + Cyan glass rebound rail + Feathered Shuttlecock */}
        <path d="M22 12H168V64H10L22 12Z" fill="#047857" fillOpacity="0.58" />
        <path d="M22 12H168M10 64H168M94 12V64M18 25H168M13 51H168" stroke="#FFFFFF" strokeOpacity="0.46" strokeWidth="1.3" />
        <path d="M22 12H168" stroke="#38BDF8" strokeWidth="2.4" />
        <path d="M10 64H168" stroke="#38BDF8" strokeWidth="2.4" />
        <path d="M74 47Q104 27 132 33" stroke="#38BDF8" strokeOpacity="0.82" strokeWidth="2" strokeDasharray="4 3" />
        <g transform="translate(138 35) rotate(-26)">
          <path d="M0 0L18 -11L21 0L18 11Z" fill="#F8FAFC" stroke="#CBD5E1" strokeWidth="1" />
          <path d="M4 -2.5L18 -6M4 2.5L18 6M5 0H20" stroke="#94A3B8" strokeWidth="0.9" />
          <rect x="-1" y="-5" width="3.2" height="10" rx="1" fill="#EF4444" />
          <circle cx="-3.5" cy="0" r="5" fill="#FEF3C7" stroke="#D97706" strokeWidth="1" />
        </g>
      </svg>
    );
  }

  if (theme === "karting") {
    return (
      <svg viewBox="0 0 176 76" fill="none" aria-hidden="true" className={baseCls}>
        {/* Checkered Start-Finish Strip */}
        <g opacity="0.22" fill="#FFFFFF">
          {[0, 1, 2, 3, 4].map((row) =>
            [0, 1, 2].map((col) =>
              (row + col) % 2 === 0 ? (
                <rect key={`${row}-${col}`} x={136 + col * 11} y={8 + row * 11} width="11" height="11" />
              ) : null,
            ),
          )}
        </g>
        {/* 5-Light F1 Start Gantry */}
        <rect x="46" y="14" width="78" height="16" rx="4" fill="#09090B" stroke="#3F3F46" strokeWidth="1.2" />
        {[0, 1, 2, 3, 4].map((i) => (
          <circle key={i} cx={57.5 + i * 13.7} cy="22" r="4" fill={i < 3 ? "#EF4444" : "#3F3F46"} />
        ))}
        {/* Apex Red & White Curb */}
        <g transform="translate(24 64)">
          {[0, 1, 2, 3, 4, 5, 6, 7].map((i) => (
            <rect key={i} x={i * 18} y="0" width="18" height="6" fill={i % 2 === 0 ? "#DC2626" : "#F8FAFC"} />
          ))}
        </g>
        {/* Racing Chevrons */}
        <path d="M62 49L72 43L62 37M74 49L84 43L74 37M86 49L96 43L86 37" stroke="#38BDF8" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
    );
  }

  if (theme === "basketball") {
    return (
      <svg viewBox="0 0 176 76" fill="none" aria-hidden="true" className={baseCls}>
        <path d="M10 16H172M10 32H172M10 48H172M10 64H172" stroke="#FDBA74" strokeOpacity="0.16" strokeWidth="1" />
        <path d="M66 76A64 64 0 0 1 172 20" stroke="#FFEDD5" strokeOpacity="0.5" strokeWidth="1.6" />
        <rect x="108" y="20" width="62" height="36" fill="#EA580C" fillOpacity="0.34" stroke="#FFEDD5" strokeOpacity="0.55" strokeWidth="1.4" />
        <g transform="translate(138 38)">
          <circle cx="0" cy="0" r="18" fill="#EA580C" stroke="#431407" strokeWidth="1.6" />
          <path d="M-18 0H18M0 -18V18" stroke="#431407" strokeWidth="1.4" />
          <path d="M-12 -13.5Q-3 0 -12 13.5M12 -13.5Q3 0 12 13.5" stroke="#431407" strokeWidth="1.4" fill="none" />
        </g>
      </svg>
    );
  }

  if (theme === "boxing") {
    return (
      <svg viewBox="0 0 176 76" fill="none" aria-hidden="true" className={baseCls}>
        <path d="M18 20H168" stroke="#EF4444" strokeWidth="2.4" strokeOpacity="0.9" />
        <path d="M12 38H168" stroke="#F8FAFC" strokeWidth="2.4" strokeOpacity="0.85" />
        <path d="M8 56H168" stroke="#2563EB" strokeWidth="2.4" strokeOpacity="0.9" />
        <rect x="150" y="9" width="12" height="58" rx="4" fill="#18181B" stroke="#F59E0B" strokeWidth="1.6" />
        <g transform="translate(114 38)">
          <circle cx="0" cy="0" r="15" fill="#F59E0B" stroke="#78350F" strokeWidth="1.6" />
          <circle cx="0" cy="0" r="6" fill="#FEF3C7" stroke="#92400E" strokeWidth="1.2" />
          <circle cx="0" cy="0" r="2.2" fill="#78350F" />
        </g>
      </svg>
    );
  }

  if (theme === "uno") {
    return (
      <svg viewBox="0 0 176 76" fill="none" aria-hidden="true" className={baseCls}>
        {[
          { x: 64, y: 18, rot: -18, fill: "#EF4444", label: "+2" },
          { x: 84, y: 12, rot: -6, fill: "#2563EB", label: "7" },
          { x: 104, y: 12, rot: 7, fill: "#16A34A", label: "R" },
          { x: 122, y: 18, rot: 19, fill: "#EAB308", label: "W" },
        ].map((c) => (
          <g key={c.fill} transform={`translate(${c.x} ${c.y}) rotate(${c.rot})`}>
            <rect x="0" y="0" width="28" height="42" rx="5" fill={c.fill} stroke="#FFFFFF" strokeWidth="2" />
            <ellipse cx="14" cy="21" rx="9" ry="14" transform="rotate(24 14 21)" fill="#FFFFFF" fillOpacity="0.22" />
            <text
              x="14"
              y="26"
              textAnchor="middle"
              fill="#FFFFFF"
              fontSize="12"
              fontWeight="800"
              fontFamily="system-ui, sans-serif"
            >
              {c.label}
            </text>
          </g>
        ))}
      </svg>
    );
  }

  // ttt: Crisp 3x3 Board with Coral X, Sky O, and Emerald Winning Strike
  return (
    <svg viewBox="0 0 176 76" fill="none" aria-hidden="true" className={baseCls}>
      <g transform="translate(100 10)">
        <path d="M20 2V54M40 2V54M2 20H58M2 38H58" stroke="#94A3B8" strokeOpacity="0.5" strokeWidth="1.6" strokeLinecap="round" />
        <path d="M6 6L15 15M15 6L6 15" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M25 24L35 34M35 24L25 34" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M45 43L54 52M54 43L45 52" stroke="#FB7185" strokeWidth="2.4" strokeLinecap="round" />
        <circle cx="49.5" cy="10.5" r="5" stroke="#38BDF8" strokeWidth="2.2" />
        <circle cx="10.5" cy="47.5" r="5" stroke="#38BDF8" strokeWidth="2.2" />
        <path d="M4 4L56 54" stroke="#34D399" strokeOpacity="0.88" strokeWidth="2" strokeLinecap="round" />
      </g>
    </svg>
  );
}

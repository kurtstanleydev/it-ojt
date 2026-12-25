export type PeryaColorId = "red" | "blue" | "yellow" | "green" | "white" | "pink";
export type PeryaStake = 10 | 25 | 50 | 100;

export interface PeryaColorSpec {
  readonly id: PeryaColorId;
  readonly label: string;
  readonly tagalog: string;
  readonly hex: string;
  readonly textDark?: boolean;
}

export const PERYA_COLORS: readonly PeryaColorSpec[] = [
  { id: "red", label: "Red", tagalog: "Pula", hex: "#E11D48" },
  { id: "blue", label: "Blue", tagalog: "Asul", hex: "#2563EB" },
  { id: "yellow", label: "Yellow", tagalog: "Dilaw", hex: "#FACC15", textDark: true },
  { id: "green", label: "Green", tagalog: "Berde", hex: "#16A34A" },
  { id: "white", label: "White", tagalog: "Puti", hex: "#F8FAFC", textDark: true },
  { id: "pink", label: "Pink", tagalog: "Rosas", hex: "#EC4899" },
];

export const PERYA_COLOR_BY_ID = new Map<PeryaColorId, PeryaColorSpec>(
  PERYA_COLORS.map((c) => [c.id, c]),
);

export const PERYA_STAKES: readonly PeryaStake[] = [10, 25, 50, 100];

/** Verified open NE Plaza promenade spot (south of North Blvd, north of Basketball Court). */
export const PERYA_CORNER_POS = { x: 1970, y: 1365 } as const;

export interface PeryaColorOutcome {
  readonly betColor: PeryaColorId;
  readonly betPesos: PeryaStake;
  readonly dice: readonly [PeryaColorId, PeryaColorId, PeryaColorId];
  readonly matches: number;
  readonly netDelta: number;
  readonly totalReturn: number;
  readonly xpAwarded: number;
}

export function rollPeryaColorGame(
  betColor: PeryaColorId,
  betPesos: PeryaStake,
  rng: () => number = Math.random,
): PeryaColorOutcome {
  const pick = (): PeryaColorId => {
    const idx = Math.floor(Math.max(0, Math.min(0.999999, rng())) * PERYA_COLORS.length);
    return PERYA_COLORS[idx]!.id;
  };
  const dice: [PeryaColorId, PeryaColorId, PeryaColorId] = [pick(), pick(), pick()];
  const matches = dice.filter((c) => c === betColor).length;
  const netDelta = matches === 0 ? -betPesos : betPesos * matches;
  const totalReturn = matches === 0 ? 0 : betPesos * (matches + 1);
  const xpAwarded = matches > 0 ? 10 + matches * 8 : 4;
  return { betColor, betPesos, dice, matches, netDelta, totalReturn, xpAwarded };
}

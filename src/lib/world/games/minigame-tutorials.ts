export type WorldMinigameTutorialId =
  | "basketball-kuroko"
  | "basketball-fullcourt"
  | "boxing"
  | "uno"
  | "ttt"
  | "gym";

export interface MinigameControlEntry {
  readonly action: string;
  readonly keys: string;
  readonly touch: string;
}

export interface PracticeDrillStep {
  readonly id: string;
  readonly title: string;
  readonly instruction: string;
  readonly keys: string;
  readonly touch: string;
  readonly targetCount: number;
}

export interface MinigameTutorialSpec {
  readonly id: WorldMinigameTutorialId;
  readonly title: string;
  readonly subtitle: string;
  readonly goal: string;
  readonly rules: readonly string[];
  readonly controls: readonly MinigameControlEntry[];
  readonly drills: readonly PracticeDrillStep[];
  readonly proTip: string;
}

export interface MinigamePracticeState {
  readonly id: WorldMinigameTutorialId;
  readonly isFirstTime: boolean;
  readonly stepIndex: number;
  readonly stepProgress: number;
  readonly allDone: boolean;
}

export const MINIGAME_TUTORIAL_STORAGE_KEY = "it-ojt:minigame-tutorials-v1";

export const MINIGAME_TUTORIALS: Record<
  WorldMinigameTutorialId,
  MinigameTutorialSpec
> = {
  "basketball-kuroko": {
    id: "basketball-kuroko",
    title: "Kuroko 1v1 Arcade Duel",
    subtitle: "First to 21 · Generation of Miracles Half-Court",
    goal: "Outscore Rival #7 to 21 points using green-release shots, ankle-breaking crossovers, and The Zone.",
    rules: [
      "After a steal or rebound, dribble outside the yellow 3PT arc first (CLEAR 3PT) before scoring.",
      "Hold SHOOT / SPACE until the white bar hits the bright green sweet spot, then release for a guaranteed GREEN swish!",
      "Fill your ZONE gauge to 100% by scoring, stealing, or blocking — press Z to unlock super speed & range.",
    ],
    controls: [
      { action: "Move / Sprint", keys: "WASD + SHIFT", touch: "Left Stick (push far to sprint)" },
      { action: "Shoot / Dunk / Block / Board", keys: "HOLD SPACE", touch: "Hold SHOOT / BLOCK button" },
      { action: "Crossover / Steal", keys: "Q", touch: "Tap CROSS / STEAL" },
      { action: "Pump Fake", keys: "E", touch: "Tap FAKE" },
      { action: "Enter The Zone", keys: "Z (at 100%)", touch: "Tap ZONE pill" },
      { action: "Switch Style / Camera", keys: "1–5  ·  C Cam", touch: "Top Style Icon · TV/2K" },
    ],
    drills: [
      {
        id: "move",
        title: "Dribble & Footwork",
        instruction: "Move around the half-court to feel the controls.",
        keys: "WASD / Arrows",
        touch: "Drag Left Stick",
        targetCount: 1,
      },
      {
        id: "skill",
        title: "Crossover or Pump Fake",
        instruction: "Trigger a Crossover or Pump Fake to shake Rival #7.",
        keys: "Q or E",
        touch: "Tap CROSS or FAKE",
        targetCount: 1,
      },
      {
        id: "shoot",
        title: "Take a Shot",
        instruction: "Hold Shoot until the meter hits GREEN, then release!",
        keys: "HOLD SPACE",
        touch: "Hold & Release SHOOT",
        targetCount: 1,
      },
      {
        id: "zone",
        title: "Enter The Zone!",
        instruction: "Your ZONE bar is charged to 100% — unleash it now!",
        keys: "Press Z",
        touch: "Tap glowing ZONE",
        targetCount: 1,
      },
    ],
    proTip: "Use Pump Fake (E) to make Rival #7 jump, then blow past with Crossover (Q) for a free paint dunk!",
  },
  "basketball-fullcourt": {
    id: "basketball-fullcourt",
    title: "OJT Full-Court Basketball",
    subtitle: "1v1 / 2v2 / 3v3 · Solo vs AI or Online Team PvP",
    goal: "Work with your squad to score buckets across the full court before the game clock expires.",
    rules: [
      "Offense: Move into space, Pass (Q) to open teammates, Drive (SHIFT/E) to the rim, and hold Shoot (SPACE) to release in the green arc.",
      "Defense: Switch (Q) to the closest defender, Steal (SHIFT/E) on ball handlers, and jump to Block (SPACE) shots.",
      "Watch the 24-second shot clock — attack the rim for high-percentage layups and rim-hanging dunks!",
    ],
    controls: [
      { action: "Move Player", keys: "WASD / Arrows", touch: "Left Virtual Stick" },
      { action: "Shoot / Dunk / Block", keys: "HOLD SPACE", touch: "Hold SHOOT / Tap BLOCK" },
      { action: "Pass / Switch Defender", keys: "Q", touch: "Tap PASS / SWITCH" },
      { action: "Drive Burst / Steal", keys: "SHIFT or E", touch: "Hold DRIVE / Tap STEAL" },
    ],
    drills: [
      {
        id: "move",
        title: "Move Up the Court",
        instruction: "Dribble across the hardwood toward the hoop.",
        keys: "WASD / Arrows",
        touch: "Drag Left Stick",
        targetCount: 1,
      },
      {
        id: "drive",
        title: "Turbo Drive Burst",
        instruction: "Hold Drive to accelerate past defenders.",
        keys: "Hold SHIFT or E",
        touch: "Hold DRIVE button",
        targetCount: 1,
      },
      {
        id: "pass",
        title: "Pass / Switch",
        instruction: "Tap Pass to move the ball (or switch on defense).",
        keys: "Tap Q",
        touch: "Tap PASS button",
        targetCount: 1,
      },
      {
        id: "shoot",
        title: "Shoot or Dunk",
        instruction: "Hold Shoot and release inside the green sweet spot!",
        keys: "HOLD SPACE",
        touch: "Hold & Release SHOOT",
        targetCount: 1,
      },
    ],
    proTip: "In 2v2 and 3v3, drive into the paint to draw defenders, then tap Q to kick out for a wide-open three!",
  },
  boxing: {
    id: "boxing",
    title: "Moby Gym Boxing Ring",
    subtitle: "1v1 Footwork, Combos, Guard & Slip Counters",
    goal: "Drop your opponent's HP bar to zero before time runs out to win the round.",
    rules: [
      "Control distance with A/D footwork — punches whiff if you swing from out of range.",
      "Hold Guard (S) to block incoming combos, or time a Slip (W) right as a punch lands for a golden COUNTER opening!",
      "Landing punches and clean slips builds your cyan SPECIAL bar — hit SPACE at 100% for a devastating Super Uppercut.",
    ],
    controls: [
      { action: "Footwork (Left / Right)", keys: "A / D  or  ← / →", touch: "Drag Left L | R Pad" },
      { action: "Jab / Cross / Power Hook", keys: "J  ·  K  ·  L", touch: "Tap JAB / CRS / HOOK" },
      { action: "High Guard (Hold)", keys: "Hold S / ↓", touch: "Hold GRD button" },
      { action: "Slip Dodge (Counter)", keys: "W / ↑", touch: "Tap SLIP" },
      { action: "Super Uppercut", keys: "SPACE (at 100%)", touch: "Tap glowing SPC" },
    ],
    drills: [
      {
        id: "move",
        title: "Ring Footwork",
        instruction: "Step forward or back to control boxing range.",
        keys: "A / D  or  ← / →",
        touch: "Drag L | R Pad",
        targetCount: 1,
      },
      {
        id: "punch",
        title: "Throw a 3-Punch Combo",
        instruction: "Throw 3 punches — mix Jab, Cross, and Power Hook!",
        keys: "J · K · L",
        touch: "Tap JAB / CRS / HOOK",
        targetCount: 3,
      },
      {
        id: "defend",
        title: "Guard or Slip Dodge",
        instruction: "Raise your High Guard or Slip dodge a strike.",
        keys: "S (Guard) or W (Slip)",
        touch: "Hold GRD or Tap SLIP",
        targetCount: 1,
      },
      {
        id: "special",
        title: "Unleash Super Uppercut!",
        instruction: "Your SPECIAL bar is full — smash it for a knockout blow!",
        keys: "Press SPACE",
        touch: "Tap glowing SPC",
        targetCount: 1,
      },
    ],
    proTip: "Don't hold Guard forever — heavy Hooks crush guard! Mix quick Jabs (J) into Cross (K) and Slip (W) counter-punches.",
  },
  uno: {
    id: "uno",
    title: "Playroom UNO Tabletop",
    subtitle: "2–4 Players · Classic 7 or Turbo 5 Hand",
    goal: "Be the first player at the table to play every card in your hand.",
    rules: [
      "On your turn, play any highlighted card that matches the center card's Color, Number, or Symbol — or drop a Wild anytime.",
      "If you have no matching card, tap the Draw Pile on the upper-left to draw.",
      "When you are down to 2 cards (or 1 card), smash the glowing UNO! button before anyone catches you (+2 penalty)!",
    ],
    controls: [
      { action: "Play a Card", keys: "Click highlighted card", touch: "Tap highlighted card" },
      { action: "Draw from Deck", keys: "Click Draw Pile (top-left)", touch: "Tap Draw Pile (top-left)" },
      { action: "Choose Wild Color", keys: "Pick from Color Wheel", touch: "Tap Color Wheel slice" },
      { action: "Shout UNO / Catch Rival", keys: "Click UNO! / CATCH!", touch: "Tap pulsing UNO! / CATCH!" },
    ],
    drills: [
      {
        id: "play",
        title: "Play a Matching Card",
        instruction: "Tap any glowing card in your hand (or Draw if none match).",
        keys: "Click glowing card",
        touch: "Tap glowing card",
        targetCount: 1,
      },
      {
        id: "draw",
        title: "Use the Draw Pile",
        instruction: "On your turn, tap the Draw Pile on the top-left to draw a card.",
        keys: "Click top-left deck",
        touch: "Tap top-left deck",
        targetCount: 1,
      },
      {
        id: "uno",
        title: "Practice Shouting UNO!",
        instruction: "Tap the UNO button on the bottom-right so you know where it lives.",
        keys: "Click UNO button",
        touch: "Tap UNO button",
        targetCount: 1,
      },
    ],
    proTip: "Watch opponents with 1 card left — if they forgot to shout UNO, hit CATCH! to force them to draw 2 cards.",
  },
  ttt: {
    id: "ttt",
    title: "Playroom Tic-Tac-Toe",
    subtitle: "Classic 3×3 or Infinity 3-Piece (No Draws!)",
    goal: "Line up 3 of your marks (X or O) horizontally, vertically, or diagonally.",
    rules: [
      "Classic 3×3: Standard rules — claim 3 in a row before your opponent blocks you.",
      "Infinity 3-Piece: Each player can only keep 3 marks on the board at once! Placing a 4th mark erases your oldest glowing mark.",
      "Play instant Solo vs Bot matches or open a live 1v1 PvP table for teammates in the Playroom.",
    ],
    controls: [
      { action: "Place Mark (X / O)", keys: "Click any open tile", touch: "Tap any open tile" },
      { action: "Spot Vanishing Mark", keys: "Dashed amber outline", touch: "Dashed amber outline" },
      { action: "Switch Rules / Rematch", keys: "Top Mode · Rematch", touch: "Top Mode · Rematch" },
    ],
    drills: [
      {
        id: "place",
        title: "Place 3 Live Moves",
        instruction: "Tap open tiles to place your X and feel the Bot counter-moves!",
        keys: "Click open squares",
        touch: "Tap open squares",
        targetCount: 3,
      },
    ],
    proTip: "In Infinity 3-Piece mode, watch which of your opponent's marks has the dashed amber ring — it disappears on their very next turn!",
  },
  gym: {
    id: "gym",
    title: "Moby Gym Workout",
    subtitle: "Interactive Strength & Cardio Mini-Games",
    goal: "Hit the target timing zone or rhythm cues before the timer expires to earn an S-Rank badge.",
    rules: [
      "Timing & Pace Bars: Tap SPACE (or the bottom button) while the moving marker is inside the green target zone.",
      "Hold & Release: Hold SPACE / button to build tension, then release cleanly inside the green zone.",
      "Rhythm, Sprint & Heavy Bag: Follow the highlighted Left (A), Center (SPACE), or Right (D) cues cleanly for streak bonuses!",
    ],
    controls: [
      { action: "Primary Action / Hold", keys: "SPACE or ENTER", touch: "Tap / Hold center button" },
      { action: "Left / Right Cues & Balance", keys: "A / D  or  ← / →", touch: "Tap / Hold LEFT / RIGHT" },
      { action: "Exit Station", keys: "ESC", touch: "Tap X (top-right)" },
    ],
    drills: [
      {
        id: "rep",
        title: "Score 2 Practice Reps",
        instruction: "Try the live workout gauge — timer is paused while you practice!",
        keys: "SPACE / A / D",
        touch: "Tap / Hold bottom buttons",
        targetCount: 2,
      },
    ],
    proTip: "Watch the feedback text above the bar — chaining consecutive PERFECT reps multiplies your final rank score!",
  },
};

export function createPracticeState(
  id: WorldMinigameTutorialId,
  isFirstTime: boolean,
): MinigamePracticeState {
  return {
    id,
    isFirstTime,
    stepIndex: 0,
    stepProgress: 0,
    allDone: MINIGAME_TUTORIALS[id].drills.length === 0,
  };
}

export function advancePracticeDrill(
  state: MinigamePracticeState,
  actionId: string,
  amount = 1,
): { next: MinigamePracticeState; stepCompleted: boolean; allCompleted: boolean } {
  if (state.allDone) {
    return { next: state, stepCompleted: false, allCompleted: false };
  }
  const drills = MINIGAME_TUTORIALS[state.id].drills;
  const current = drills[state.stepIndex];
  if (!current || current.id !== actionId) {
    return { next: state, stepCompleted: false, allCompleted: false };
  }
  const nextProg = state.stepProgress + amount;
  if (nextProg < current.targetCount) {
    return {
      next: { ...state, stepProgress: nextProg },
      stepCompleted: false,
      allCompleted: false,
    };
  }
  const nextIdx = state.stepIndex + 1;
  const allDone = nextIdx >= drills.length;
  return {
    next: {
      ...state,
      stepIndex: allDone ? drills.length - 1 : nextIdx,
      stepProgress: allDone ? current.targetCount : 0,
      allDone,
    },
    stepCompleted: true,
    allCompleted: allDone,
  };
}

interface TutorialStorageMap {
  seen: Partial<Record<WorldMinigameTutorialId, boolean>>;
}

function readStorageMap(): TutorialStorageMap {
  if (typeof window === "undefined") return { seen: {} };
  try {
    const raw = window.localStorage.getItem(MINIGAME_TUTORIAL_STORAGE_KEY);
    if (!raw) return { seen: {} };
    const parsed = JSON.parse(raw) as Partial<TutorialStorageMap>;
    if (parsed && typeof parsed === "object" && parsed.seen && typeof parsed.seen === "object") {
      return { seen: parsed.seen };
    }
  } catch {
    // Ignore storage read errors.
  }
  return { seen: {} };
}

function writeStorageMap(map: TutorialStorageMap): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(MINIGAME_TUTORIAL_STORAGE_KEY, JSON.stringify(map));
  } catch {
    // Ignore storage write errors.
  }
}

export function shouldAutoShowMinigameTutorial(id: WorldMinigameTutorialId): boolean {
  const map = readStorageMap();
  return map.seen[id] !== true;
}

export function setMinigameTutorialAutoShow(
  id: WorldMinigameTutorialId,
  showNextTime: boolean,
): void {
  const map = readStorageMap();
  map.seen[id] = !showNextTime;
  writeStorageMap(map);
}

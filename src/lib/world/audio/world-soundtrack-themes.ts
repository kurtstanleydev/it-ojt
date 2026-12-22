import type { ResolvedSkyPhase } from "@/lib/world/types";

export type SoundtrackLeadVoice = "marimba" | "celesta" | "flute";

export interface SoundtrackBar {
  readonly bass: number;
  readonly chord: readonly number[];
  readonly arp: readonly [number, number, number, number];
  readonly melodyA: readonly [number | null, number | null, number | null, number | null];
  readonly melodyB: readonly [number | null, number | null, number | null, number | null];
  readonly accent?: number | null;
}

export interface SoundtrackPhaseTheme {
  readonly id: ResolvedSkyPhase;
  readonly beatSec: number;
  readonly leadVoice: SoundtrackLeadVoice;
  readonly rhodesAmp: number;
  readonly guitarAmp: number;
  readonly leadAmp: number;
  readonly bassAmp: number;
  readonly shakerAmp: number;
  readonly bars: readonly SoundtrackBar[];
}

/**
 * Animal Crossing-inspired hourly/phase island soundtracks:
 * - `dawn`  (6 AM Morning Dew — G major, breezy 102 BPM, acoustic guitar + celesta)
 * - `day`   (2 PM Sunny Stroll — F major bossa-folk, upbeat 96 BPM, guitar + marimba)
 * - `uwian` (5 PM Golden Hour — D major9, warm 84 BPM, Rhodes + mellow flute + guitar)
 * - `night` (10 PM Starry Town — C major7, serene 72 BPM, dreamy Rhodes + celesta lullaby)
 */
export const SOUNDTRACK_THEMES: Record<ResolvedSkyPhase, SoundtrackPhaseTheme> = {
  dawn: {
    id: "dawn",
    beatSec: 0.588,
    leadVoice: "celesta",
    rhodesAmp: 0.036,
    guitarAmp: 0.056,
    leadAmp: 0.044,
    bassAmp: 0.068,
    shakerAmp: 0.022,
    bars: [
      { bass: 98.0, chord: [196.0, 246.94, 293.66, 369.99], arp: [293.66, 369.99, 440.0, 587.33], melodyA: [587.33, null, 659.25, 739.99], melodyB: [783.99, 739.99, 659.25, null], accent: 987.77 }, // Gmaj7
      { bass: 82.41, chord: [164.81, 246.94, 293.66, 392.0], arp: [246.94, 293.66, 392.0, 493.88], melodyA: [659.25, null, 587.33, null], melodyB: [659.25, 587.33, 493.88, null] }, // Em7
      { bass: 130.81, chord: [196.0, 246.94, 261.63, 329.63], arp: [261.63, 329.63, 392.0, 493.88], melodyA: [587.33, 659.25, 783.99, null], melodyB: [523.25, null, 659.25, 587.33] }, // Cmaj7
      { bass: 146.83, chord: [220.0, 261.63, 293.66, 369.99], arp: [293.66, 369.99, 440.0, 523.25], melodyA: [739.99, null, 659.25, 587.33], melodyB: [587.33, null, 440.0, null] }, // D9
      { bass: 123.47, chord: [185.0, 246.94, 293.66, 369.99], arp: [246.94, 293.66, 369.99, 493.88], melodyA: [783.99, null, 739.99, 659.25], melodyB: [659.25, 739.99, 783.99, null], accent: 1174.66 }, // Bm7
      { bass: 110.0, chord: [196.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 523.25], melodyA: [587.33, 523.25, 493.88, null], melodyB: [659.25, null, 587.33, 523.25] }, // Am9
      { bass: 130.81, chord: [196.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 493.88], melodyA: [523.25, null, 587.33, 659.25], melodyB: [587.33, null, 659.25, 783.99] }, // Cadd9
      { bass: 146.83, chord: [220.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 493.88], melodyA: [659.25, null, 587.33, null], melodyB: [739.99, null, 587.33, null] }, // D11
    ],
  },
  day: {
    id: "day",
    beatSec: 0.625,
    leadVoice: "marimba",
    rhodesAmp: 0.04,
    guitarAmp: 0.06,
    leadAmp: 0.056,
    bassAmp: 0.078,
    shakerAmp: 0.028,
    bars: [
      { bass: 87.31, chord: [174.61, 220.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 440.0], melodyA: [523.25, null, 587.33, 659.25], melodyB: [659.25, 587.33, 523.25, null], accent: 880.0 }, // Fmaj9
      { bass: 82.41, chord: [164.81, 246.94, 293.66, 392.0], arp: [246.94, 293.66, 392.0, 493.88], melodyA: [587.33, null, 493.88, null], melodyB: [587.33, null, 659.25, 587.33] }, // Em7
      { bass: 146.83, chord: [220.0, 261.63, 329.63, 349.23], arp: [261.63, 329.63, 349.23, 440.0], melodyA: [523.25, 440.0, 523.25, 587.33], melodyB: [440.0, null, 523.25, null] }, // Dm9
      { bass: 130.81, chord: [196.0, 246.94, 293.66, 329.63], arp: [246.94, 293.66, 329.63, 392.0], melodyA: [659.25, null, 523.25, null], melodyB: [587.33, 523.25, 440.0, null] }, // Cmaj9
      { bass: 116.54, chord: [174.61, 220.0, 293.66, 349.23], arp: [220.0, 293.66, 349.23, 440.0], melodyA: [587.33, null, 698.46, 659.25], melodyB: [587.33, 523.25, 587.33, null], accent: 1046.5 }, // Bbmaj7
      { bass: 110.0, chord: [196.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 523.25], melodyA: [523.25, null, 440.0, null], melodyB: [659.25, null, 523.25, 440.0] }, // Am7
      { bass: 98.0, chord: [174.61, 220.0, 233.08, 293.66], arp: [220.0, 233.08, 293.66, 349.23], melodyA: [440.0, 523.25, 587.33, null], melodyB: [587.33, null, 523.25, 440.0] }, // Gm9
      { bass: 130.81, chord: [220.0, 233.08, 293.66, 329.63], arp: [233.08, 293.66, 329.63, 440.0], melodyA: [523.25, null, 440.0, 392.0], melodyB: [440.0, null, 523.25, null] }, // C13
    ],
  },
  uwian: {
    id: "uwian",
    beatSec: 0.714,
    leadVoice: "flute",
    rhodesAmp: 0.048,
    guitarAmp: 0.052,
    leadAmp: 0.042,
    bassAmp: 0.072,
    shakerAmp: 0.018,
    bars: [
      { bass: 146.83, chord: [220.0, 277.18, 329.63, 369.99], arp: [277.18, 329.63, 369.99, 440.0], melodyA: [587.33, null, 554.37, 493.88], melodyB: [659.25, null, 587.33, null], accent: 880.0 }, // Dmaj9
      { bass: 123.47, chord: [185.0, 246.94, 293.66, 369.99], arp: [246.94, 293.66, 369.99, 440.0], melodyA: [440.0, null, 493.88, null], melodyB: [554.37, 493.88, 440.0, null] }, // Bm7
      { bass: 98.0, chord: [196.0, 246.94, 293.66, 369.99], arp: [246.94, 293.66, 369.99, 493.88], melodyA: [493.88, 554.37, 587.33, null], melodyB: [587.33, null, 659.25, 587.33] }, // Gmaj7
      { bass: 110.0, chord: [196.0, 246.94, 277.18, 329.63], arp: [246.94, 277.18, 329.63, 440.0], melodyA: [554.37, null, 440.0, null], melodyB: [493.88, null, 440.0, null] }, // A9
      { bass: 92.5, chord: [185.0, 220.0, 277.18, 329.63], arp: [220.0, 277.18, 329.63, 440.0], melodyA: [587.33, null, 659.25, 739.99], melodyB: [659.25, 587.33, 554.37, null] }, // F#m7
      { bass: 123.47, chord: [185.0, 220.0, 293.66, 329.63], arp: [220.0, 293.66, 329.63, 440.0], melodyA: [554.37, null, 493.88, null], melodyB: [493.88, null, 587.33, 493.88] }, // Bm11
      { bass: 82.41, chord: [164.81, 246.94, 293.66, 369.99], arp: [246.94, 293.66, 369.99, 440.0], melodyA: [493.88, null, 440.0, 369.99], melodyB: [440.0, 493.88, 554.37, null] }, // Em9
      { bass: 110.0, chord: [196.0, 246.94, 293.66, 329.63], arp: [246.94, 293.66, 329.63, 440.0], melodyA: [440.0, null, 493.88, null], melodyB: [554.37, null, 440.0, null] }, // A13sus4
    ],
  },
  night: {
    id: "night",
    beatSec: 0.82,
    leadVoice: "celesta",
    rhodesAmp: 0.042,
    guitarAmp: 0.04,
    leadAmp: 0.044,
    bassAmp: 0.06,
    shakerAmp: 0,
    bars: [
      { bass: 130.81, chord: [196.0, 246.94, 293.66, 329.63], arp: [246.94, 293.66, 329.63, 392.0], melodyA: [523.25, null, 659.25, null], melodyB: [587.33, null, 523.25, null], accent: 987.77 }, // Cmaj9
      { bass: 110.0, chord: [196.0, 246.94, 261.63, 329.63], arp: [246.94, 261.63, 329.63, 392.0], melodyA: [493.88, null, 440.0, null], melodyB: [523.25, null, 440.0, null] }, // Am9
      { bass: 87.31, chord: [174.61, 220.0, 261.63, 329.63], arp: [220.0, 261.63, 329.63, 440.0], melodyA: [523.25, null, 587.33, null], melodyB: [659.25, null, 523.25, null] }, // Fmaj7
      { bass: 98.0, chord: [196.0, 246.94, 293.66, 349.23], arp: [246.94, 293.66, 349.23, 392.0], melodyA: [493.88, null, 392.0, null], melodyB: [587.33, null, 493.88, null] }, // G7add6
      { bass: 82.41, chord: [164.81, 246.94, 293.66, 392.0], arp: [246.94, 293.66, 392.0, 493.88], melodyA: [659.25, null, 587.33, null], melodyB: [493.88, null, 587.33, null] }, // Em7
      { bass: 110.0, chord: [196.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 523.25], melodyA: [523.25, null, 493.88, null], melodyB: [523.25, null, 440.0, null] }, // Am7
      { bass: 146.83, chord: [174.61, 220.0, 261.63, 329.63], arp: [220.0, 261.63, 329.63, 392.0], melodyA: [440.0, null, 523.25, null], melodyB: [587.33, null, 523.25, null] }, // Dm9
      { bass: 98.0, chord: [174.61, 220.0, 246.94, 329.63], arp: [220.0, 246.94, 329.63, 392.0], melodyA: [493.88, null, 440.0, null], melodyB: [523.25, null, 392.0, null] }, // G13
    ],
  },
};

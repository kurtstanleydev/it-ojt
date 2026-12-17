import type { ResolvedSkyPhase, WorldSoundscape } from "@/lib/world/types";

interface ActiveTrackHandle {
  readonly mode: WorldSoundscape;
  readonly ctx: AudioContext;
  readonly masterGain: GainNode;
  stop: () => void;
}

let activeTrack: ActiveTrackHandle | null = null;
let currentPhase: ResolvedSkyPhase = "day";
let isDucked = false;

export function setSoundtrackSkyPhase(phase: ResolvedSkyPhase): void {
  currentPhase = phase;
}

/** Smoothly ducks ambient soundtrack by ~-5 dB during vehicle rides & active mini-games. */
export function setSoundtrackDuck(ducked: boolean): void {
  isDucked = ducked;
  if (!activeTrack) return;
  const now = activeTrack.ctx.currentTime;
  activeTrack.masterGain.gain.setTargetAtTime(ducked ? 0.54 : 1.0, now, 0.22);
}

/** Warm Fender Rhodes pad with soft bell tine — cozy harmonic bed. */
function playRhodesChord(
  ctx: AudioContext,
  dest: AudioNode,
  notes: readonly number[],
  now: number,
  dur: number,
  gainAmp: number,
): void {
  for (let i = 0; i < notes.length; i += 1) {
    const freq = notes[i]!;
    const stagger = i * 0.026;
    const body = ctx.createOscillator();
    const tine = ctx.createOscillator();
    const g = ctx.createGain();
    body.type = "sine";
    tine.type = "triangle";
    body.frequency.setValueAtTime(freq, now + stagger);
    tine.frequency.setValueAtTime(freq * 2.001, now + stagger);

    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.14, now + stagger);
    tineGain.gain.exponentialRampToValueAtTime(0.001, now + stagger + 0.36);

    g.gain.setValueAtTime(0.0001, now + stagger);
    g.gain.linearRampToValueAtTime(gainAmp, now + stagger + 0.11);
    g.gain.exponentialRampToValueAtTime(0.0001, now + stagger + dur);

    body.connect(g);
    tine.connect(tineGain);
    tineGain.connect(g);
    g.connect(dest);
    body.start(now + stagger);
    tine.start(now + stagger);
    body.stop(now + stagger + dur + 0.06);
    tine.stop(now + stagger + 0.42);
  }
}

/** Cozy Animal Crossing nylon guitar / ukulele pluck (warm low-passed triangle + body sine). */
function playAcousticPluck(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  now: number,
  dur: number,
  amp: number,
): void {
  const osc = ctx.createOscillator();
  const body = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();

  osc.type = "triangle";
  body.type = "sine";
  osc.frequency.setValueAtTime(freq, now);
  body.frequency.setValueAtTime(freq * 0.5, now);

  filter.type = "lowpass";
  filter.frequency.setValueAtTime(Math.min(2600, freq * 4.5), now);
  filter.frequency.exponentialRampToValueAtTime(Math.max(420, freq * 1.4), now + dur * 0.85);
  filter.Q.value = 0.7;

  const bodyGain = ctx.createGain();
  bodyGain.gain.value = 0.28;

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(amp, now + 0.012);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  osc.connect(filter);
  body.connect(bodyGain);
  bodyGain.connect(filter);
  filter.connect(g);
  g.connect(dest);

  osc.start(now);
  body.start(now);
  osc.stop(now + dur + 0.04);
  body.stop(now + dur + 0.04);
}

/** Wooden marimba / kalimba melody note with soft mallet transient. */
function playMarimbaNote(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  now: number,
  dur: number,
  amp: number,
): void {
  const fund = ctx.createOscillator();
  const knock = ctx.createOscillator();
  const knockGain = ctx.createGain();
  const g = ctx.createGain();

  fund.type = "sine";
  knock.type = "sine";
  fund.frequency.setValueAtTime(freq, now);
  knock.frequency.setValueAtTime(freq * 3.98, now);

  knockGain.gain.setValueAtTime(0.22, now);
  knockGain.gain.exponentialRampToValueAtTime(0.0008, now + 0.045);

  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(amp, now + 0.008);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);

  fund.connect(g);
  knock.connect(knockGain);
  knockGain.connect(g);
  g.connect(dest);

  fund.start(now);
  knock.start(now);
  fund.stop(now + dur + 0.03);
  knock.stop(now + 0.06);
}

function playBassPluck(
  ctx: AudioContext,
  dest: AudioNode,
  freq: number,
  now: number,
  dur: number,
  amp = 0.025,
): void {
  const osc = ctx.createOscillator();
  const filter = ctx.createBiquadFilter();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  filter.type = "lowpass";
  filter.frequency.value = 340;
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(amp, now + 0.028);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(filter);
  filter.connect(g);
  g.connect(dest);
  osc.start(now);
  osc.stop(now + dur + 0.04);
}

function playSoftBrush(
  ctx: AudioContext,
  dest: AudioNode,
  noise: AudioBuffer,
  now: number,
  bandHz: number,
  amp: number,
  dur: number,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.setValueAtTime(bandHz, now);
  f.Q.setValueAtTime(1.4, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(amp, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(now);
  src.stop(now + dur + 0.02);
}

/** Gentle tropical songbird double-chirp for sunny/dawn island ambience. */
function playSoftBirdChirp(ctx: AudioContext, dest: AudioNode, now: number): void {
  const base = 1850 + Math.random() * 520;
  for (const offset of [0, 0.14]) {
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = "sine";
    osc.frequency.setValueAtTime(base, now + offset);
    osc.frequency.exponentialRampToValueAtTime(base * 1.24, now + offset + 0.055);
    osc.frequency.exponentialRampToValueAtTime(base * 0.94, now + offset + 0.11);
    g.gain.setValueAtTime(0.0001, now + offset);
    g.gain.linearRampToValueAtTime(0.0055, now + offset + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, now + offset + 0.12);
    osc.connect(g);
    g.connect(dest);
    osc.start(now + offset);
    osc.stop(now + offset + 0.13);
  }
}

/** Warm wooden sunset wind-chime flutter. */
function playWindChime(ctx: AudioContext, dest: AudioNode, now: number): void {
  const notes = [1046.5, 1174.66, 1318.51, 1567.98];
  for (let i = 0; i < 3; i += 1) {
    const freq = notes[(Math.floor(Math.random() * notes.length) + i) % notes.length]!;
    playMarimbaNote(ctx, dest, freq, now + i * 0.13, 0.85, 0.005);
  }
}

/**
 * Cozy procedural Philippine Island soundtrack & living ambience:
 * - `lofi`: Animal Crossing-inspired hourly acoustic guitar, Rhodes, wooden marimba/kalimba melody,
 *           upright bass, soft brush groove & time-of-day nature accents (birdsong / wind chimes / crickets)
 * - `rain`: Dual-band warm tropical monsoon wash + eave droplets
 * - `campfire`: Warm wood fire bed + ember crackles + tropical evening crickets
 */
export function startWorldSoundtrack(
  mode: WorldSoundscape,
  ctx: AudioContext,
  noise: AudioBuffer,
): void {
  if (activeTrack?.mode === mode) return;
  stopWorldSoundtrack();
  if (mode === "off") return;

  const masterGain = ctx.createGain();
  masterGain.gain.value = isDucked ? 0.54 : 1.0;
  masterGain.connect(ctx.destination);

  const bedSrc = ctx.createBufferSource();
  bedSrc.buffer = noise;
  bedSrc.loop = true;

  const bedFilter = ctx.createBiquadFilter();
  const bedGain = ctx.createGain();
  const waveLfo = ctx.createOscillator();
  const waveDepth = ctx.createGain();

  const intervals: number[] = [];

  if (mode === "rain") {
    bedFilter.type = "lowpass";
    bedFilter.frequency.value = 780;
    bedGain.gain.value = 0.042;
    waveLfo.frequency.value = 0.1;
    waveDepth.gain.value = 0.011;
    intervals.push(
      window.setInterval(() => {
        if (ctx.state !== "running") return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(760 + Math.random() * 520, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
        g.gain.setValueAtTime(0.011, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
      }, 1500),
    );
  } else if (mode === "campfire") {
    bedFilter.type = "bandpass";
    bedFilter.frequency.value = 320;
    bedFilter.Q.value = 0.65;
    bedGain.gain.value = 0.044;
    waveLfo.frequency.value = 0.13;
    waveDepth.gain.value = 0.013;
    intervals.push(
      window.setInterval(() => {
        if (ctx.state !== "running") return;
        const now = ctx.currentTime;
        if (Math.random() < 0.62) {
          playSoftBrush(ctx, masterGain, noise, now, 2500 + Math.random() * 1400, 0.022, 0.036);
        } else {
          for (const d of [0, 0.075, 0.15]) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(4050 + Math.random() * 240, now + d);
            g.gain.setValueAtTime(0.0055, now + d);
            g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.044);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(now + d);
            osc.stop(now + d + 0.05);
          }
        }
      }, 1300),
    );
  } else {
    // Animal Crossing-inspired Cozy Acoustic Island BGM + warm coastal breeze hush
    bedFilter.type = "lowpass";
    bedFilter.frequency.value = 290;
    bedGain.gain.value = 0.015;
    waveLfo.frequency.value = 0.11;
    waveDepth.gain.value = 0.007;

    // Warm sunlit F-major / D-minor island bossa-folk 8-bar loop
    const progression: ReadonlyArray<{
      bass: number;
      chord: readonly number[];
      arp: readonly [number, number, number, number];
      melodyA: readonly [number | null, number | null, number | null, number | null];
      melodyB: readonly [number | null, number | null, number | null, number | null];
    }> = [
      { bass: 87.31, chord: [174.61, 220.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 440.0], melodyA: [523.25, null, 587.33, 659.25], melodyB: [659.25, 587.33, 523.25, null] }, // Fmaj9
      { bass: 82.41, chord: [164.81, 246.94, 293.66, 392.0], arp: [246.94, 293.66, 392.0, 493.88], melodyA: [587.33, null, 493.88, null], melodyB: [587.33, null, 659.25, 587.33] }, // Em7
      { bass: 146.83, chord: [220.0, 261.63, 329.63, 349.23], arp: [261.63, 329.63, 349.23, 440.0], melodyA: [523.25, 440.0, 523.25, 587.33], melodyB: [440.0, null, 523.25, null] }, // Dm9
      { bass: 130.81, chord: [196.0, 246.94, 293.66, 329.63], arp: [246.94, 293.66, 329.63, 392.0], melodyA: [659.25, null, 523.25, null], melodyB: [587.33, 523.25, 440.0, null] }, // Cmaj9
      { bass: 116.54, chord: [174.61, 220.0, 293.66, 349.23], arp: [220.0, 293.66, 349.23, 440.0], melodyA: [587.33, null, 698.46, 659.25], melodyB: [587.33, 523.25, 587.33, null] }, // Bbmaj7
      { bass: 110.0, chord: [196.0, 261.63, 329.63, 392.0], arp: [261.63, 329.63, 392.0, 523.25], melodyA: [523.25, null, 440.0, null], melodyB: [659.25, null, 523.25, 440.0] }, // Am7
      { bass: 98.0, chord: [174.61, 220.0, 233.08, 293.66], arp: [220.0, 233.08, 293.66, 349.23], melodyA: [440.0, 523.25, 587.33, null], melodyB: [587.33, null, 523.25, 440.0] }, // Gm9
      { bass: 130.81, chord: [220.0, 233.08, 293.66, 329.63], arp: [233.08, 293.66, 329.63, 440.0], melodyA: [523.25, null, 440.0, 392.0], melodyB: [440.0, null, 523.25, null] }, // C13
    ];

    let step = 0;
    const playBeat = () => {
      if (ctx.state !== "running") return;
      const now = ctx.currentTime;
      const barIndex = Math.floor(step / 4);
      const bar = progression[barIndex % progression.length]!;
      const beatInBar = step % 4;
      const usePhraseB = Math.floor(barIndex / progression.length) % 2 === 1;
      const isNight = currentPhase === "night";
      const isUwian = currentPhase === "uwian";
      const isDawn = currentPhase === "dawn";

      // 1. Warm Rhodes pad + upright bass on beat 0
      if (beatInBar === 0) {
        playRhodesChord(
          ctx,
          masterGain,
          bar.chord,
          now,
          2.65,
          isNight ? 0.0095 : isUwian ? 0.012 : 0.011,
        );
        playBassPluck(ctx, masterGain, bar.bass, now, 0.95, isNight ? 0.019 : 0.024);
      } else if (beatInBar === 2) {
        playBassPluck(ctx, masterGain, bar.bass * 1.5, now, 0.65, isNight ? 0.014 : 0.019);
      }

      // 2. Cozy nylon guitar / ukulele arpeggio pluck every beat (humanized micro-offset)
      const arpNote = bar.arp[beatInBar]!;
      const humanDelay = beatInBar % 2 === 1 ? 0.018 : 0;
      if (!isNight || beatInBar % 2 === 0) {
        playAcousticPluck(
          ctx,
          masterGain,
          arpNote,
          now + humanDelay,
          isNight ? 1.1 : 0.72,
          isNight ? 0.011 : 0.015,
        );
      }

      // 3. Wooden marimba / kalimba melody (lullaby cadence at night)
      const melodyNote = (usePhraseB ? bar.melodyB : bar.melodyA)[beatInBar];
      if (typeof melodyNote === "number" && (!isNight || beatInBar === 0 || beatInBar === 2)) {
        playMarimbaNote(
          ctx,
          masterGain,
          melodyNote,
          now + 0.03,
          isNight ? 1.15 : 0.78,
          isNight ? 0.011 : 0.015,
        );
      }

      // 4. Whisper-soft shaker/brush groove on off-beats (omitted at night for serene calm)
      if (!isNight && (beatInBar === 1 || beatInBar === 3)) {
        playSoftBrush(
          ctx,
          masterGain,
          noise,
          now + 0.015,
          beatInBar === 1 ? 3400 : 2300,
          beatInBar === 1 ? 0.0085 : 0.011,
          0.055,
        );
      }

      // 5. Occasional organic time-of-day nature accents
      if (step > 0 && step % 14 === 6) {
        if (isDawn || currentPhase === "day") {
          playSoftBirdChirp(ctx, masterGain, now + 0.2);
        } else if (isUwian) {
          playWindChime(ctx, masterGain, now + 0.18);
        } else if (isNight) {
          for (const d of [0, 0.08, 0.16]) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(3980 + Math.random() * 180, now + d);
            g.gain.setValueAtTime(0.0038, now + d);
            g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.045);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(now + d);
            osc.stop(now + d + 0.055);
          }
        }
      }

      step += 1;
    };

    playBeat();
    intervals.push(window.setInterval(playBeat, 680));
  }

  waveLfo.connect(waveDepth);
  waveDepth.connect(bedGain.gain);
  bedSrc.connect(bedFilter);
  bedFilter.connect(bedGain);
  bedGain.connect(masterGain);
  bedSrc.start();
  waveLfo.start();

  activeTrack = {
    mode,
    ctx,
    masterGain,
    stop() {
      for (const id of intervals) window.clearInterval(id);
      try {
        bedSrc.stop();
        waveLfo.stop();
        bedSrc.disconnect();
        waveLfo.disconnect();
        waveDepth.disconnect();
        bedFilter.disconnect();
        bedGain.disconnect();
        masterGain.disconnect();
      } catch {
        // Ignore already-stopped nodes.
      }
    },
  };
}

export function stopWorldSoundtrack(): void {
  activeTrack?.stop();
  activeTrack = null;
}

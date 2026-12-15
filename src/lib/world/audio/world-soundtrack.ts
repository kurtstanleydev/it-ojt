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
    const stagger = i * 0.022;
    // Warm Fender Rhodes = mellow sine body + subtle detuned triangle bell tine
    const body = ctx.createOscillator();
    const tine = ctx.createOscillator();
    const g = ctx.createGain();
    body.type = "sine";
    tine.type = "triangle";
    body.frequency.setValueAtTime(freq, now + stagger);
    tine.frequency.setValueAtTime(freq * 2.002, now + stagger);

    const tineGain = ctx.createGain();
    tineGain.gain.setValueAtTime(0.18, now + stagger);
    tineGain.gain.exponentialRampToValueAtTime(0.001, now + stagger + 0.42);

    g.gain.setValueAtTime(0.0001, now + stagger);
    g.gain.linearRampToValueAtTime(gainAmp, now + stagger + 0.09);
    g.gain.exponentialRampToValueAtTime(0.0001, now + stagger + dur);

    body.connect(g);
    tine.connect(tineGain);
    tineGain.connect(g);
    g.connect(dest);
    body.start(now + stagger);
    tine.start(now + stagger);
    body.stop(now + stagger + dur + 0.05);
    tine.stop(now + stagger + 0.48);
  }
}

function playBassPluck(ctx: AudioContext, dest: AudioNode, freq: number, now: number, dur: number): void {
  const osc = ctx.createOscillator();
  const g = ctx.createGain();
  osc.type = "triangle";
  osc.frequency.setValueAtTime(freq, now);
  g.gain.setValueAtTime(0.0001, now);
  g.gain.linearRampToValueAtTime(0.028, now + 0.025);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  osc.connect(g);
  g.connect(dest);
  osc.start(now);
  osc.stop(now + dur + 0.04);
}

function playSoftBrush(
  ctx: AudioContext,
  dest: AudioNode,
  noise: AudioBuffer,
  now: number,
  highpassHz: number,
  amp: number,
  dur: number,
): void {
  const src = ctx.createBufferSource();
  src.buffer = noise;
  const f = ctx.createBiquadFilter();
  f.type = "bandpass";
  f.frequency.setValueAtTime(highpassHz, now);
  f.Q.setValueAtTime(1.2, now);
  const g = ctx.createGain();
  g.gain.setValueAtTime(amp, now);
  g.gain.exponentialRampToValueAtTime(0.0001, now + dur);
  src.connect(f);
  f.connect(g);
  g.connect(dest);
  src.start(now);
  src.stop(now + dur + 0.02);
}

/**
 * Starts the upgraded multi-layer procedural Philippine Island soundtrack & living ambience:
 * - `lofi`: Lush 8-bar Rhodes Bossa/Lo-Fi chord progression + upright bass + soft brush groove + coastal wave hush
 * - `rain`: Dual-band warm tropical monsoon wash + subtle distant rolling thunder + eave droplets
 * - `campfire`: Warm wood fire bed + ember crackles + tropical evening crickets + calm bay waves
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
    bedFilter.frequency.value = 820;
    bedGain.gain.value = 0.044;
    // Gentle rolling storm swells + occasional roof-eave droplets
    waveLfo.frequency.value = 0.11;
    waveDepth.gain.value = 0.012;
    intervals.push(
      window.setInterval(() => {
        if (ctx.state !== "running") return;
        const now = ctx.currentTime;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(760 + Math.random() * 520, now);
        osc.frequency.exponentialRampToValueAtTime(420, now + 0.06);
        g.gain.setValueAtTime(0.012, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.075);
        osc.connect(g);
        g.connect(masterGain);
        osc.start(now);
        osc.stop(now + 0.08);
      }, 1450),
    );
  } else if (mode === "campfire") {
    bedFilter.type = "bandpass";
    bedFilter.frequency.value = 340;
    bedFilter.Q.value = 0.65;
    bedGain.gain.value = 0.048;
    waveLfo.frequency.value = 0.14;
    waveDepth.gain.value = 0.014;
    // Organic wood crackle pops + tropical dusk/night cricket trill
    intervals.push(
      window.setInterval(() => {
        if (ctx.state !== "running") return;
        const now = ctx.currentTime;
        if (Math.random() < 0.6) {
          playSoftBrush(ctx, masterGain, noise, now, 2600 + Math.random() * 1400, 0.026, 0.035);
        } else {
          for (const d of [0, 0.07, 0.14]) {
            const osc = ctx.createOscillator();
            const g = ctx.createGain();
            osc.type = "sine";
            osc.frequency.setValueAtTime(4100 + Math.random() * 250, now + d);
            g.gain.setValueAtTime(0.006, now + d);
            g.gain.exponentialRampToValueAtTime(0.0001, now + d + 0.042);
            osc.connect(g);
            g.connect(masterGain);
            osc.start(now + d);
            osc.stop(now + d + 0.05);
          }
        }
      }, 1250),
    );
  } else {
    // Living Island Lo-Fi / Manila City-Bossa Soundtrack + gentle ocean wave hush
    bedFilter.type = "lowpass";
    bedFilter.frequency.value = 310;
    bedGain.gain.value = 0.018;
    waveLfo.frequency.value = 0.12;
    waveDepth.gain.value = 0.008;

    const progression: ReadonlyArray<{ bass: number; chord: readonly number[]; melody: number }> = [
      { bass: 130.81, chord: [261.63, 329.63, 392.0, 493.88, 587.33], melody: 659.25 }, // Cmaj9
      { bass: 110.0, chord: [220.0, 261.63, 329.63, 392.0, 493.88], melody: 587.33 }, // Am9
      { bass: 146.83, chord: [261.63, 329.63, 349.23, 440.0], melody: 523.25 }, // Dm9
      { bass: 98.0, chord: [246.94, 329.63, 349.23, 440.0], melody: 493.88 }, // G13
      { bass: 164.81, chord: [246.94, 293.66, 392.0, 493.88], melody: 587.33 }, // Em7
      { bass: 110.0, chord: [220.0, 277.18, 349.23, 392.0], melody: 523.25 }, // A7#5
      { bass: 146.83, chord: [261.63, 329.63, 349.23, 440.0], melody: 659.25 }, // Dm9
      { bass: 98.0, chord: [246.94, 293.66, 349.23, 440.0], melody: 587.33 }, // G9
    ];

    let step = 0;
    const playBeat = () => {
      if (ctx.state !== "running") return;
      const now = ctx.currentTime;
      const bar = progression[Math.floor(step / 4) % progression.length]!;
      const beatInBar = step % 4;
      const isNight = currentPhase === "night";
      const isUwian = currentPhase === "uwian";

      if (beatInBar === 0) {
        playRhodesChord(ctx, masterGain, bar.chord, now, 2.7, isNight ? 0.011 : isUwian ? 0.014 : 0.013);
        playBassPluck(ctx, masterGain, bar.bass, now, 0.9);
      } else if (beatInBar === 1) {
        playSoftBrush(ctx, masterGain, noise, now, 3200, 0.011, 0.06);
      } else if (beatInBar === 2) {
        playBassPluck(ctx, masterGain, bar.bass * 1.5, now, 0.6);
        if (!isNight || step % 8 === 2) {
          playRhodesChord(ctx, masterGain, [bar.melody], now + 0.08, 0.9, 0.009);
        }
      } else {
        playSoftBrush(ctx, masterGain, noise, now, 2100, 0.015, 0.085);
      }
      step += 1;
    };

    playBeat();
    intervals.push(window.setInterval(playBeat, 760));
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

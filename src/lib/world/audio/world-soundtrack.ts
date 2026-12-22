import { getAudioBus } from "@/lib/world/audio/audio-mixer";
import { SOUNDTRACK_THEMES } from "@/lib/world/audio/world-soundtrack-themes";
import {
  connectPanned,
  playAcousticPluck,
  playBassPluck,
  playCricketChirp,
  playIslandBirdChirp,
  playLeadVoice,
  playRhodesChord,
  playSoftBrush,
  playWindChime,
} from "@/lib/world/audio/world-soundtrack-voices";
import type { ResolvedSkyPhase, WorldSoundscape } from "@/lib/world/types";

interface ActiveTrackHandle {
  readonly mode: WorldSoundscape;
  readonly ctx: AudioContext;
  readonly musicDuckGain: GainNode;
  stop: () => void;
}

let activeTrack: ActiveTrackHandle | null = null;
let currentPhase: ResolvedSkyPhase = "day";
let isDucked = false;

export function setSoundtrackSkyPhase(phase: ResolvedSkyPhase): void {
  currentPhase = phase;
}

/** Smoothly ducks music by ~-5 dB during vehicles & mini-games while keeping ambience alive. */
export function setSoundtrackDuck(ducked: boolean): void {
  isDucked = ducked;
  if (!activeTrack) return;
  const now = activeTrack.ctx.currentTime;
  activeTrack.musicDuckGain.gain.setTargetAtTime(ducked ? 0.52 : 1.0, now, 0.22);
}

/**
 * Animal Crossing-inspired hourly/phase island soundtrack & lush living ambience:
 * - Routed cleanly through `audio-mixer.ts` (`music` & `ambience` buses + master compressor)
 * - Warm stereo slap/room delay send so nylon guitar, Rhodes, marimba & celesta sound studio-mixed
 * - Lookahead Web Audio beat scheduler for rock-solid timing during 3D movement
 */
export function startWorldSoundtrack(
  mode: WorldSoundscape,
  ctx: AudioContext,
  noise: AudioBuffer,
): void {
  if (activeTrack?.mode === mode) return;
  stopWorldSoundtrack();
  if (mode === "off") return;

  const musicBus = getAudioBus(ctx, "music");
  const ambienceBus = getAudioBus(ctx, "ambience");

  // Music ducking + cozy room-delay reverb send
  const musicDuckGain = ctx.createGain();
  musicDuckGain.gain.value = isDucked ? 0.52 : 1.0;
  musicDuckGain.connect(musicBus);

  const musicIn = ctx.createGain();
  musicIn.gain.value = 1.0;
  musicIn.connect(musicDuckGain);

  const echoDelay = ctx.createDelay(0.6);
  echoDelay.delayTime.value = 0.24;
  const echoFilter = ctx.createBiquadFilter();
  echoFilter.type = "lowpass";
  echoFilter.frequency.value = 1850;
  const echoFeedback = ctx.createGain();
  echoFeedback.gain.value = 0.24;
  const echoWet = ctx.createGain();
  echoWet.gain.value = 0.26;
  musicIn.connect(echoDelay);
  echoDelay.connect(echoFilter);
  echoFilter.connect(echoFeedback);
  echoFeedback.connect(echoDelay);
  echoFilter.connect(echoWet);
  echoWet.connect(musicDuckGain);

  // Dual-layer continuous ambient noise bed (ocean swell / rain / campfire + breeze)
  const bedSrc = ctx.createBufferSource();
  bedSrc.buffer = noise;
  bedSrc.loop = true;
  const bedFilter = ctx.createBiquadFilter();
  const bedGain = ctx.createGain();
  const waveLfo = ctx.createOscillator();
  const waveDepth = ctx.createGain();

  const breezeFilter = ctx.createBiquadFilter();
  const breezeGain = ctx.createGain();
  const breezeLfo = ctx.createOscillator();
  const breezeDepth = ctx.createGain();

  const intervals: number[] = [];

  if (mode === "rain") {
    bedFilter.type = "lowpass";
    bedFilter.frequency.value = 1150;
    bedGain.gain.value = 0.135;
    waveLfo.frequency.value = 0.09;
    waveDepth.gain.value = 0.036;

    breezeFilter.type = "bandpass";
    breezeFilter.frequency.value = 3100;
    breezeFilter.Q.value = 0.7;
    breezeGain.gain.value = 0.042;
    breezeLfo.frequency.value = 0.15;
    breezeDepth.gain.value = 0.014;

    intervals.push(
      window.setInterval(() => {
        if (ctx.state !== "running") return;
        const now = ctx.currentTime;
        const pan = (Math.random() - 0.5) * 1.4;
        const osc = ctx.createOscillator();
        const g = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(780 + Math.random() * 580, now);
        osc.frequency.exponentialRampToValueAtTime(410, now + 0.065);
        g.gain.setValueAtTime(0.036, now);
        g.gain.exponentialRampToValueAtTime(0.0001, now + 0.08);
        osc.connect(g);
        connectPanned(ctx, g, ambienceBus, pan);
        osc.start(now);
        osc.stop(now + 0.09);
      }, 950),
    );
  } else if (mode === "campfire") {
    bedFilter.type = "bandpass";
    bedFilter.frequency.value = 350;
    bedFilter.Q.value = 0.65;
    bedGain.gain.value = 0.14;
    waveLfo.frequency.value = 0.14;
    waveDepth.gain.value = 0.042;

    breezeFilter.type = "lowpass";
    breezeFilter.frequency.value = 260;
    breezeGain.gain.value = 0.04;
    breezeLfo.frequency.value = 0.08;
    breezeDepth.gain.value = 0.015;

    intervals.push(
      window.setInterval(() => {
        if (ctx.state !== "running") return;
        const now = ctx.currentTime;
        if (Math.random() < 0.65) {
          playSoftBrush(ctx, ambienceBus, noise, now, 2400 + Math.random() * 1500, 0.068, 0.04, (Math.random() - 0.5) * 0.8);
        } else {
          playCricketChirp(ctx, ambienceBus, now, 0.02);
        }
      }, 920),
    );
  } else {
    bedFilter.type = "lowpass";
    bedFilter.frequency.value = 390;
    bedGain.gain.value = 0.075;
    waveLfo.frequency.value = 0.11;
    waveDepth.gain.value = 0.032;

    breezeFilter.type = "bandpass";
    breezeFilter.frequency.value = 920;
    breezeFilter.Q.value = 0.8;
    breezeGain.gain.value = 0.03;
    breezeLfo.frequency.value = 0.07;
    breezeDepth.gain.value = 0.014;
  }

  const musicScale = mode === "lofi" ? 1.0 : 0.58;
  let step = 0;
  let nextBeatTime = ctx.currentTime + 0.06;

  const scheduleBeat = (at: number) => {
    const theme = SOUNDTRACK_THEMES[currentPhase];
    const barIndex = Math.floor(step / 4);
    const bar = theme.bars[barIndex % theme.bars.length]!;
    const beatInBar = step % 4;
    const usePhraseB = Math.floor(barIndex / theme.bars.length) % 2 === 1;

    if (beatInBar === 0) {
      playRhodesChord(ctx, musicIn, bar.chord, at, theme.beatSec * 3.85, theme.rhodesAmp * musicScale);
      playBassPluck(ctx, musicIn, bar.bass, at, theme.beatSec * 1.4, theme.bassAmp * musicScale);
    } else if (beatInBar === 2) {
      playBassPluck(ctx, musicIn, bar.bass * 1.5, at, theme.beatSec * 1.05, theme.bassAmp * 0.78 * musicScale);
    }

    const arpNote = bar.arp[beatInBar]!;
    const humanOffset = beatInBar % 2 === 1 ? 0.016 : 0;
    if (currentPhase !== "night" || beatInBar % 2 === 0) {
      playAcousticPluck(
        ctx,
        musicIn,
        arpNote,
        at + humanOffset,
        theme.beatSec * (currentPhase === "night" ? 1.6 : 1.15),
        theme.guitarAmp * musicScale,
        beatInBar % 2 === 0 ? -0.22 : 0.14,
      );
    }

    const melodyNote = (usePhraseB ? bar.melodyB : bar.melodyA)[beatInBar];
    if (typeof melodyNote === "number") {
      playLeadVoice(
        ctx,
        musicIn,
        theme.leadVoice,
        melodyNote,
        at + 0.025,
        theme.beatSec * (currentPhase === "night" ? 1.55 : 1.18),
        theme.leadAmp * musicScale,
        0.18,
      );
    }

    if (beatInBar === 0 && typeof bar.accent === "number" && usePhraseB) {
      playLeadVoice(ctx, musicIn, "celesta", bar.accent, at + theme.beatSec * 0.5, 1.1, theme.leadAmp * 0.55 * musicScale, -0.28);
    }

    if (mode === "lofi" && theme.shakerAmp > 0 && (beatInBar === 1 || beatInBar === 3)) {
      playSoftBrush(
        ctx,
        musicIn,
        noise,
        at + 0.012,
        beatInBar === 1 ? 3600 : 2400,
        theme.shakerAmp * (beatInBar === 1 ? 0.85 : 1.05),
        0.052,
        beatInBar === 1 ? 0.25 : -0.2,
      );
    }

    if (mode === "lofi" && step > 0 && step % 7 === 3) {
      if (currentPhase === "dawn" || currentPhase === "day") playIslandBirdChirp(ctx, ambienceBus, at + 0.16);
      else if (currentPhase === "uwian") playWindChime(ctx, ambienceBus, at + 0.14);
      else playCricketChirp(ctx, ambienceBus, at + 0.12, 0.017);
    }

    step += 1;
  };

  const pumpScheduler = () => {
    if (ctx.state !== "running") return;
    const now = ctx.currentTime;
    if (nextBeatTime < now - 0.5) nextBeatTime = now + 0.04;
    while (nextBeatTime < now + 0.26) {
      scheduleBeat(nextBeatTime);
      nextBeatTime += SOUNDTRACK_THEMES[currentPhase].beatSec;
    }
  };
  pumpScheduler();
  intervals.push(window.setInterval(pumpScheduler, 90));

  waveLfo.connect(waveDepth);
  waveDepth.connect(bedGain.gain);
  bedSrc.connect(bedFilter);
  bedFilter.connect(bedGain);
  bedGain.connect(ambienceBus);

  breezeLfo.connect(breezeDepth);
  breezeDepth.connect(breezeGain.gain);
  bedSrc.connect(breezeFilter);
  breezeFilter.connect(breezeGain);
  breezeGain.connect(ambienceBus);

  bedSrc.start();
  waveLfo.start();
  breezeLfo.start();

  activeTrack = {
    mode,
    ctx,
    musicDuckGain,
    stop() {
      for (const id of intervals) window.clearInterval(id);
      try {
        bedSrc.stop(); waveLfo.stop(); breezeLfo.stop();
        bedSrc.disconnect(); waveLfo.disconnect(); waveDepth.disconnect();
        bedFilter.disconnect(); bedGain.disconnect();
        breezeLfo.disconnect(); breezeDepth.disconnect(); breezeFilter.disconnect(); breezeGain.disconnect();
        musicIn.disconnect(); echoDelay.disconnect(); echoFilter.disconnect();
        echoFeedback.disconnect(); echoWet.disconnect(); musicDuckGain.disconnect();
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

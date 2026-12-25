import {
  buildLiveMotoSynth,
  resolveMotoAudioTier,
  setMotoWorkletParam,
  type LiveMotoSynth,
} from "@/lib/world/audio/moto-audio-graph";
import { ACOUSTIC_PROFILES } from "@/lib/world/audio/moto-audio-profiles";
import {
  closeMotoAudioCtx,
  ensureMotoAudioCtx,
  playMotoClutchClackSfx,
  playMotoDecelPopSfx,
  playMotoHornSfx,
  playMotoHumpThumpSfx,
  playMotoShiftPopSfx,
  playMotoStarterSfx,
  playMotoVvaClickSfx,
  playSignalTickSfx,
  playTireSkidSfx,
} from "@/lib/world/audio/moto-audio-sfx";
import {
  ensureMotoWorkletLoaded,
  isMotoWorkletReady,
} from "@/lib/world/audio/moto-audio-worklet";
import type { MotorcycleModelId } from "@/lib/world/outdoors/motorcycle-specs";
import type { MotoExhaustUpgradeId } from "@/lib/world/progression/world-shop-catalog";
import type { WorldGraphicsQuality } from "@/lib/world/types";

let activeExhaustUpgrade: MotoExhaustUpgradeId = "stock";

/** Live Prestige Exhaust upgrade hook (audibly deepens/brightens exhaust & Bomba rev-bombs!). */
export function setMotoExhaustUpgrade(tier: MotoExhaustUpgradeId): void {
  activeExhaustUpgrade = tier;
}

export {
  playMotoClutchClackSfx,
  playMotoDecelPopSfx,
  playMotoHornSfx,
  playMotoHumpThumpSfx,
  playMotoShiftPopSfx,
  playMotoStarterSfx,
  playMotoVvaClickSfx,
  playSignalTickSfx,
  playTireSkidSfx,
};

export interface MotoAudioUpdateParams {
  model: MotorcycleModelId;
  rpm: number;
  redlineRpm: number;
  speedKph: number;
  throttle: number;
  vvaActive: boolean;
  issStandby: boolean;
  yShiftLevel?: number;
  driftIntensity?: number;
  engineLoad?: number;
  clutchEngaged?: number;
  yecvtActuatorSpeed?: number;
  ignitionCut?: boolean;
  isFirstPerson?: boolean;
  quality?: WorldGraphicsQuality;
  muted?: boolean;
}

let synth: LiveMotoSynth | null = null;

/**
 * Starts or updates continuous physically modeled 4-stroke motorcycle audio
 * (AudioWorklet combustion + digital exhaust waveguide + canister IR + transmission & POV layers).
 */
export function updateMotoAudio(params: MotoAudioUpdateParams): void {
  if (params.muted) {
    stopMotoAudio();
    return;
  }
  const ctx = ensureMotoAudioCtx();
  if (!ctx || ctx.state !== "running") return;

  const prof = ACOUSTIC_PROFILES[params.model];
  const tierKey = resolveMotoAudioTier(params.quality);

  if (tierKey !== "potato" && !isMotoWorkletReady(ctx)) {
    void ensureMotoWorkletLoaded(ctx);
  }
  const workletNowReady = tierKey !== "potato" && isMotoWorkletReady(ctx);

  if (
    !synth ||
    synth.ctx !== ctx ||
    synth.model !== params.model ||
    synth.tierKey !== tierKey ||
    (workletNowReady && !synth.usingWorklet)
  ) {
    stopMotoAudio();
    synth = buildLiveMotoSynth(ctx, params.model, prof, tierKey);
  }

  const now = ctx.currentTime;
  const drift = Math.max(0, Math.min(1, params.driftIntensity ?? 0));
  const absKph = Math.abs(params.speedKph);
  const speedNorm = Math.min(1, absKph / 135);
  const isFp = Boolean(params.isFirstPerson);

  const screechVol = drift > 0.14 && absKph > 16 ? drift * 0.085 : 0.0001;
  synth.driftBp1.frequency.setTargetAtTime(940 + absKph * 3.4, now, 0.04);
  synth.driftBp2.frequency.setTargetAtTime(1740 + absKph * 5.2, now, 0.04);
  synth.driftGain.gain.setTargetAtTime(screechVol, now, 0.035);

  if (synth.windGain && synth.windFilter) {
    const windVol = isFp && absKph > 18 ? Math.min(0.055, speedNorm * speedNorm * 0.062) : 0.0001;
    synth.windFilter.frequency.setTargetAtTime(240 + speedNorm * 680, now, 0.06);
    synth.windGain.gain.setTargetAtTime(windVol, now, 0.06);
  }

  if (params.issStandby || params.rpm < 350) {
    synth.masterGain.gain.setTargetAtTime(0.0001, now, 0.06);
    synth.gearWhineGain.gain.setTargetAtTime(0.0001, now, 0.05);
    synth.mechGain.gain.setTargetAtTime(0.0001, now, 0.05);
    synth.intakeGain.gain.setTargetAtTime(0.0001, now, 0.05);
    if (synth.servoGain) synth.servoGain.gain.setTargetAtTime(0.0001, now, 0.05);
    return;
  }

  const rpmNorm = Math.max(0, Math.min(1, params.rpm / Math.max(1000, params.redlineRpm)));
  const engineLoad = params.engineLoad ?? (params.throttle > 0.08 ? params.throttle : 0);
  const posLoad = Math.max(0, engineLoad);
  const overrun = Math.max(0, -engineLoad);
  const vva = params.vvaActive ? 1 : 0;
  const yShift = params.yShiftLevel ?? 0;
  const actuator = Math.max(0, Math.min(1, params.yecvtActuatorSpeed ?? 0));
  const cut = params.ignitionCut ? 1 : 0;

  const exhaustPulseBoost = activeExhaustUpgrade === "akra" ? 0.34 : activeExhaustUpgrade === "daeng" ? 0.2 : 0;
  const exhaustCutoffMult = activeExhaustUpgrade === "akra" ? 1.28 : activeExhaustUpgrade === "daeng" ? 1.16 : 1.0;
  const exhaustVolMult = activeExhaustUpgrade === "akra" ? 1.18 : activeExhaustUpgrade === "daeng" ? 1.11 : 1.0;

  if (synth.workletNode) {
    const wn = synth.workletNode;
    setMotoWorkletParam(wn, "rpm", params.rpm, now, 0.018);
    setMotoWorkletParam(wn, "throttle", params.throttle, now, 0.025);
    setMotoWorkletParam(wn, "engineLoad", engineLoad, now, 0.03);
    setMotoWorkletParam(wn, "vvaBlend", vva, now, 0.045);
    setMotoWorkletParam(wn, "ignitionCut", cut, now, 0.004);
    setMotoWorkletParam(
      wn,
      "pulseSharpness",
      prof.pulseSharpness + vva * prof.vvaPulseBoost + exhaustPulseBoost,
      now,
      0.045,
    );
  } else if (synth.fallback) {
    const firingHz = Math.max(11, params.rpm / 120);
    synth.fallback.combustionOsc.frequency.setTargetAtTime(firingHz, now, 0.022);
    synth.fallback.subPulseOsc.frequency.setTargetAtTime(Math.max(24, firingHz * 2), now, 0.022);
    synth.fallback.thumpLfo.frequency.setTargetAtTime(firingHz, now, 0.022);
    synth.fallback.thumpDepth.gain.setTargetAtTime(0.38 - rpmNorm * 0.24, now, 0.04);
    const drive = cut ? 0.05 : 0.48 + posLoad * 0.92 + vva * 0.3;
    synth.fallback.driveGain.gain.setTargetAtTime(drive, now, 0.02);
  }

  // High-RPM acoustic polish: smoothly tame upper-band harshness & piercing whine on sustained max-gear cruise
  const highRpmTame = Math.max(0, (rpmNorm - 0.8) / 0.2);

  // Exhaust lowpass opens dramatically with RPM, positive load & VVA cam engagement, with warm top-end ceiling
  const rawCutoff =
    prof.lowpassBase +
    rpmNorm * prof.lowpassSpan +
    posLoad * (prof.lowpassSpan * 0.4) +
    vva * prof.vvaCutoffBoost -
    overrun * 140;
  const cutoff = rawCutoff * exhaustCutoffMult * (1 - highRpmTame * 0.16);
  synth.lowpass.frequency.setTargetAtTime(Math.max(190, cutoff), now, 0.04);

  // POV balance: 1st-person cockpit hears balanced intake & mechanical layer without piercing whine
  const mechPovMult = isFp ? 1.14 : 0.95;
  const intakePovMult = isFp ? 1.24 : 0.92;
  const exhaustPovMult = isFp ? 0.92 : 1.04;

  // Transmission gear whine layer (tamed at sustained top speed so highway cruising stays smooth)
  const isManual = prof.transmissionKind === "manual-6";
  const gearHz = isManual
    ? prof.gearWhineBaseHz + Math.min(0.88, rpmNorm) * prof.gearWhineSpanHz
    : prof.gearWhineBaseHz + speedNorm * prof.gearWhineSpanHz + yShift * 190;
  const gearActive = isManual ? 0.25 + rpmNorm * 0.7 : speedNorm > 0.025 ? 0.22 + speedNorm * 0.72 : 0;
  const gearVol =
    gearActive > 0
      ? prof.gearWhineGain * gearActive * (1 - highRpmTame * 0.36) * (1 + overrun * 0.4 + yShift * 0.16) * mechPovMult
      : 0.0001;
  synth.gearWhineOsc.frequency.setTargetAtTime(gearHz, now, 0.035);
  synth.gearWhineFilter.frequency.setTargetAtTime(gearHz * 1.15, now, 0.035);
  synth.gearWhineGain.gain.setTargetAtTime(Math.max(0.0001, gearVol), now, 0.045);

  // YECVT brushless electric actuator servo whine (NMAX 155 Turbo / Tech MAX)
  if (synth.servoOsc && synth.servoHarmOsc && synth.servoGain) {
    const servoHz = 980 + speedNorm * 680 + yShift * 260 + actuator * 520;
    const servoVol =
      prof.servoWhineGain *
      (actuator * 0.95 + (speedNorm > 0.04 ? (0.14 + yShift * 0.16) * speedNorm : 0)) *
      mechPovMult;
    synth.servoOsc.frequency.setTargetAtTime(servoHz, now, 0.03);
    synth.servoHarmOsc.frequency.setTargetAtTime(servoHz * 1.5, now, 0.03);
    synth.servoGain.gain.setTargetAtTime(Math.max(0.0001, servoVol), now, 0.035);
  }

  // V-belt/fan whir (CVT/YECVT) vs roller chain/sprocket whir (R15M)
  const mechFreq = isManual
    ? prof.beltOrChainHz + speedNorm * 1150
    : prof.beltOrChainHz + rpmNorm * 520;
  const mechActive = isManual
    ? speedNorm > 0.03
      ? speedNorm * (0.45 + (1 - posLoad) * 0.35)
      : 0
    : 0.18 + rpmNorm * 0.65 + (params.clutchEngaged ?? 0) * 0.25;
  synth.mechFilter.frequency.setTargetAtTime(mechFreq, now, 0.04);
  synth.mechGain.gain.setTargetAtTime(
    Math.max(0.0001, prof.beltOrChainGain * mechActive * mechPovMult),
    now,
    0.045,
  );

  // Airbox intake induction howl
  synth.intakeFilter.frequency.setTargetAtTime(
    prof.intakeHz + rpmNorm * 980 + vva * 440,
    now,
    0.04,
  );
  const intakeVol =
    prof.intakeGain *
    (0.12 + params.throttle * 0.82) *
    (vva ? prof.vvaIntakeBoost : 0.42 + rpmNorm * 0.48) *
    (1 - highRpmTame * 0.18) *
    intakePovMult;
  synth.intakeGain.gain.setTargetAtTime(Math.max(0.0001, intakeVol), now, 0.04);

  const vol =
    prof.baseVol *
    exhaustVolMult *
    (0.56 + posLoad * 0.48 + overrun * 0.24 + Math.min(0.32, rpmNorm * 0.36) + vva * 0.08) *
    exhaustPovMult;
  synth.masterGain.gain.setTargetAtTime(vol, now, 0.04);
}

function safeStop(node: AudioScheduledSourceNode | null | undefined): void {
  if (!node) return;
  try {
    node.stop();
  } catch {
    // Ignore already-stopped nodes.
  }
  try {
    node.disconnect();
  } catch {
    // Ignore disconnected nodes.
  }
}

function safeDisconnect(node: AudioNode | null | undefined): void {
  if (!node) return;
  try {
    node.disconnect();
  } catch {
    // Ignore disconnected nodes.
  }
}

export function stopMotoAudio(): void {
  if (!synth) return;
  const active = synth;
  synth = null;

  if (active.workletNode) {
    try {
      active.workletNode.port.postMessage("stop");
    } catch {
      // Ignore closed worklet port.
    }
    safeDisconnect(active.workletNode);
  }
  if (active.fallback) {
    safeStop(active.fallback.combustionOsc);
    safeStop(active.fallback.subPulseOsc);
    safeStop(active.fallback.thumpLfo);
  }
  safeStop(active.gearWhineOsc);
  safeStop(active.servoOsc);
  safeStop(active.servoHarmOsc);
  safeStop(active.mechNoise);
  safeStop(active.intakeNoise);
  safeStop(active.windNoise);
  safeDisconnect(active.windGain);
  safeStop(active.driftNoise);
  safeDisconnect(active.masterGain);
  safeDisconnect(active.safetyLimiter);
  safeDisconnect(active.driftGain);
}

export function releaseMotoAudioContext(): void {
  stopMotoAudio();
  closeMotoAudioCtx();
}

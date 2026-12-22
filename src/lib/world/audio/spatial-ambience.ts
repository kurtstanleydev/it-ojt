import { getAudioBus } from "@/lib/world/audio/audio-mixer";
import { CAMPFIRE_POS, WISHING_POND_POS } from "@/lib/world/layout";
import { to3dX, to3dZ } from "@/lib/world/three-room";

export interface SpatialTrafficSource {
  readonly x3d: number;
  readonly z3d: number;
  readonly vx3d: number;
  readonly vz3d: number;
  readonly moving: boolean;
}

export interface SpatialAmbienceInput {
  readonly listenerX3d: number;
  readonly listenerZ3d: number;
  readonly listenerYaw: number;
  readonly isInterior: boolean;
  readonly isRidingVehicle: boolean;
  readonly traffic?: SpatialTrafficSource | null;
}

export interface SpatialAmbienceMix {
  readonly fountainGain: number;
  readonly fountainPan: number;
  readonly campfireGain: number;
  readonly campfirePan: number;
  readonly oceanGain: number;
  readonly oceanPan: number;
  readonly trafficGain: number;
  readonly trafficPan: number;
  readonly trafficDoppler: number;
}

const FOUNTAIN_X3 = to3dX(WISHING_POND_POS.x);
const FOUNTAIN_Z3 = to3dZ(WISHING_POND_POS.y);
const CAMPFIRE_X3 = to3dX(CAMPFIRE_POS.x);
const CAMPFIRE_Z3 = to3dZ(CAMPFIRE_POS.y);

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function panToSource(
  dx: number,
  dz: number,
  rightX: number,
  rightZ: number,
): number {
  const dist = Math.hypot(dx, dz);
  if (dist < 0.25) return 0;
  return clamp(((dx * rightX + dz * rightZ) / dist) * 0.82, -0.82, 0.82);
}

/**
 * Pure spatial attenuation + stereo pan + realistic Doppler pitch calculator.
 * Runs at ~10Hz with zero Web Audio dependencies so it is 100% deterministically testable.
 */
export function computeSpatialAmbienceMix(input: SpatialAmbienceInput): SpatialAmbienceMix {
  if (input.isInterior) {
    return {
      fountainGain: 0,
      fountainPan: 0,
      campfireGain: 0,
      campfirePan: 0,
      oceanGain: 0,
      oceanPan: 0,
      trafficGain: 0,
      trafficPan: 0,
      trafficDoppler: 1,
    };
  }

  // Listener right vector perpendicular to camera/orbit yaw facing (-sin(yaw), -cos(yaw))
  const rightX = Math.cos(input.listenerYaw);
  const rightZ = -Math.sin(input.listenerYaw);

  const fDx = FOUNTAIN_X3 - input.listenerX3d;
  const fDz = FOUNTAIN_Z3 - input.listenerZ3d;
  const fDist = Math.hypot(fDx, fDz);
  const fountainNorm = clamp(1 - fDist / 22, 0, 1);
  const fountainGain = fountainNorm * fountainNorm * 0.088;
  const fountainPan = panToSource(fDx, fDz, rightX, rightZ);

  const cDx = CAMPFIRE_X3 - input.listenerX3d;
  const cDz = CAMPFIRE_Z3 - input.listenerZ3d;
  const cDist = Math.hypot(cDx, cDz);
  const campfireNorm = clamp(1 - cDist / 18, 0, 1);
  const campfireGain = campfireNorm * campfireNorm * 0.11;
  const campfirePan = panToSource(cDx, cDz, rightX, rightZ);

  // Tropical coastline surf swells gently across the island and intensifies near beaches
  const distToCoastX = Math.max(0, 111 - Math.abs(input.listenerX3d));
  const distToCoastZ = Math.max(0, 79 - Math.abs(input.listenerZ3d - 7.5));
  const distToCoast = Math.min(distToCoastX, distToCoastZ);
  const oceanNorm = clamp(1 - distToCoast / 48, 0, 1);
  const oceanGain = 0.014 + oceanNorm * oceanNorm * 0.095;
  const coastDirX = distToCoastX <= distToCoastZ ? Math.sign(input.listenerX3d) : 0;
  const coastDirZ = distToCoastZ < distToCoastX ? Math.sign(input.listenerZ3d - 7.5) : 0;
  const oceanPan = panToSource(coastDirX * 10, coastDirZ * 10, rightX, rightZ);

  let trafficGain = 0;
  let trafficPan = 0;
  let trafficDoppler = 1;
  const tr = input.traffic;
  if (tr && tr.moving && !input.isRidingVehicle) {
    const tDx = tr.x3d - input.listenerX3d;
    const tDz = tr.z3d - input.listenerZ3d;
    const tDist = Math.hypot(tDx, tDz);
    if (tDist < 24) {
      const tNorm = clamp(1 - tDist / 24, 0, 1);
      trafficGain = tNorm * tNorm * 0.055;
      trafficPan = panToSource(tDx, tDz, rightX, rightZ);
      // Radial closing speed (+ when approaching listener -> pitch rises; - when receding -> pitch drops)
      const invDist = tDist > 0.2 ? 1 / tDist : 0;
      const radialApproach = -(tDx * tr.vx3d + tDz * tr.vz3d) * invDist;
      trafficDoppler = clamp(1 / Math.max(0.5, 1 - radialApproach / 95), 0.84, 1.22);
    }
  }

  return {
    fountainGain,
    fountainPan,
    campfireGain,
    campfirePan,
    oceanGain,
    oceanPan,
    trafficGain,
    trafficPan,
    trafficDoppler,
  };
}

interface SpatialRig {
  readonly ctx: AudioContext;
  readonly noiseSrc: AudioBufferSourceNode;
  readonly fountainGain: GainNode;
  readonly fountainPan: StereoPannerNode | null;
  readonly campfireGain: GainNode;
  readonly campfirePan: StereoPannerNode | null;
  readonly oceanGain: GainNode;
  readonly oceanPan: StereoPannerNode | null;
  readonly trafficOsc: OscillatorNode;
  readonly trafficGain: GainNode;
  readonly trafficPan: StereoPannerNode | null;
  stop: () => void;
}

let activeRig: SpatialRig | null = null;

function createSpatialRig(ctx: AudioContext, noise: AudioBuffer): SpatialRig {
  const dest = getAudioBus(ctx, "ambience");
  const noiseSrc = ctx.createBufferSource();
  noiseSrc.buffer = noise;
  noiseSrc.loop = true;

  const makeBranch = (type: BiquadFilterType, freq: number, q: number) => {
    const filter = ctx.createBiquadFilter();
    filter.type = type;
    filter.frequency.value = freq;
    filter.Q.value = q;
    const gain = ctx.createGain();
    gain.gain.value = 0.0001;
    const pan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
    noiseSrc.connect(filter);
    filter.connect(gain);
    if (pan) {
      gain.connect(pan);
      pan.connect(dest);
    } else {
      gain.connect(dest);
    }
    return { filter, gain, pan };
  };

  const fountain = makeBranch("bandpass", 1350, 0.9);
  const campfire = makeBranch("bandpass", 420, 0.8);
  const ocean = makeBranch("lowpass", 360, 0.65);

  const trafficOsc = ctx.createOscillator();
  trafficOsc.type = "triangle";
  trafficOsc.frequency.value = 78;
  const trafficFilter = ctx.createBiquadFilter();
  trafficFilter.type = "lowpass";
  trafficFilter.frequency.value = 185;
  const trafficGain = ctx.createGain();
  trafficGain.gain.value = 0.0001;
  const trafficPan = typeof ctx.createStereoPanner === "function" ? ctx.createStereoPanner() : null;
  trafficOsc.connect(trafficFilter);
  trafficFilter.connect(trafficGain);
  if (trafficPan) {
    trafficGain.connect(trafficPan);
    trafficPan.connect(dest);
  } else {
    trafficGain.connect(dest);
  }

  noiseSrc.start();
  trafficOsc.start();

  return {
    ctx,
    noiseSrc,
    fountainGain: fountain.gain,
    fountainPan: fountain.pan,
    campfireGain: campfire.gain,
    campfirePan: campfire.pan,
    oceanGain: ocean.gain,
    oceanPan: ocean.pan,
    trafficOsc,
    trafficGain,
    trafficPan,
    stop() {
      try {
        noiseSrc.stop();
        trafficOsc.stop();
        noiseSrc.disconnect();
        trafficOsc.disconnect();
        fountain.filter.disconnect();
        fountain.gain.disconnect();
        fountain.pan?.disconnect();
        campfire.filter.disconnect();
        campfire.gain.disconnect();
        campfire.pan?.disconnect();
        ocean.filter.disconnect();
        ocean.gain.disconnect();
        ocean.pan?.disconnect();
        trafficFilter.disconnect();
        trafficGain.disconnect();
        trafficPan?.disconnect();
      } catch {
        // Ignore already-stopped nodes.
      }
    },
  };
}

/** Updates spatial fountain, campfire, ocean surf & passing traffic Doppler nodes smoothly. */
export function applySpatialAmbienceAudio(
  ctx: AudioContext,
  noise: AudioBuffer,
  mix: SpatialAmbienceMix,
): void {
  if (ctx.state !== "running") return;
  const totalAudible =
    mix.fountainGain + mix.campfireGain + mix.oceanGain + mix.trafficGain;
  if (!activeRig) {
    if (totalAudible < 0.0008) return;
    activeRig = createSpatialRig(ctx, noise);
  } else if (activeRig.ctx !== ctx) {
    activeRig.stop();
    activeRig = createSpatialRig(ctx, noise);
  }

  const now = ctx.currentTime;
  const ramp = 0.09;
  activeRig.fountainGain.gain.setTargetAtTime(Math.max(0.0001, mix.fountainGain), now, ramp);
  activeRig.fountainPan?.pan.setTargetAtTime(mix.fountainPan, now, ramp);
  activeRig.campfireGain.gain.setTargetAtTime(Math.max(0.0001, mix.campfireGain), now, ramp);
  activeRig.campfirePan?.pan.setTargetAtTime(mix.campfirePan, now, ramp);
  activeRig.oceanGain.gain.setTargetAtTime(Math.max(0.0001, mix.oceanGain), now, ramp);
  activeRig.oceanPan?.pan.setTargetAtTime(mix.oceanPan, now, ramp);
  activeRig.trafficGain.gain.setTargetAtTime(Math.max(0.0001, mix.trafficGain), now, ramp);
  activeRig.trafficPan?.pan.setTargetAtTime(mix.trafficPan, now, ramp);
  activeRig.trafficOsc.frequency.setTargetAtTime(78 * mix.trafficDoppler, now, ramp);
}

export function stopSpatialAmbienceAudio(): void {
  activeRig?.stop();
  activeRig = null;
}

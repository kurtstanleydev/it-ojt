import type * as THREE from "three";
import { optimizeStaticSubtree } from "@/lib/world/engine/scene-optimizer";
import { softBox } from "@/lib/world/model-geometry";
import { makeCanvasTexture } from "@/lib/world/textures/texture-helpers";
import { enableInstancedFrustumCulling } from "@/lib/world/three-utils";
import type { WorldGraphicsQuality } from "@/lib/world/types";

export const ARENA_PAD_W = 18.4;
export const ARENA_PAD_L = 27.6;

export interface ProArenaHoopRig {
  group: THREE.Group;
  rimPivot: THREE.Group;
  net: THREE.Mesh;
}

export interface ArenaCrowdHandles {
  update: (nowSec: number, cheerEnergy: number, quality: WorldGraphicsQuality, reducedMotion: boolean) => void;
  setQuality: (quality: WorldGraphicsQuality) => void;
}

/**
 * 1:1 Pro Hardwood Arena Court Texture mapped onto ARENA_PAD_W (18.4m) × ARENA_PAD_L (27.6m).
 * Every painted line (baselines ±12.0m, rims ±10.85m, keys ±7.2m, 3PT radius 5.8m) matches physics 1:1.
 */
export function createProArenaCourtTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  const W = 1024;
  const H = 1536;
  const toPxX = (x: number) => ((x + ARENA_PAD_W * 0.5) / ARENA_PAD_W) * W;
  const toPxZ = (z: number) => ((z + ARENA_PAD_L * 0.5) / ARENA_PAD_L) * H;
  const scaleX = W / ARENA_PAD_W;
  const scaleZ = H / ARENA_PAD_L;

  return makeCanvasTexture(three, W, H, (ctx) => {
    // Deep Navy & Championship Gold outer apron
    ctx.fillStyle = "#1E3A8A";
    ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = "#F5B700";
    ctx.lineWidth = 10;
    ctx.strokeRect(12, 12, W - 24, H - 24);

    // Playable maple hardwood floor (x: -7.4..+7.4, z: -12.0..+12.0)
    const x0 = toPxX(-7.4);
    const x1 = toPxX(7.4);
    const z0 = toPxZ(-12.0);
    const z1 = toPxZ(12.0);
    const pw = x1 - x0;
    const ph = z1 - z0;
    ctx.fillStyle = "#DFA663";
    ctx.fillRect(x0, z0, pw, ph);

    // Varnished maple planks
    const plankW = 22;
    const tones = ["#E5B272", "#DAA05C", "#E2AC6B", "#D59853", "#E9B97D"];
    let col = 0;
    for (let x = x0; x < x1; x += plankW) {
      const w = Math.min(plankW, x1 - x);
      let y = z0 + ((col * 47) % 110) - 110;
      let seg = col;
      while (y < z1) {
        const segH = 115 + ((seg * 37) % 85);
        const y0 = Math.max(z0, y);
        const y1 = Math.min(z1, y + segH);
        if (y1 > y0) {
          ctx.fillStyle = tones[(col + seg) % tones.length]!;
          ctx.fillRect(x, y0, w, y1 - y0);
          ctx.fillStyle = "rgba(120, 68, 22, 0.13)";
          ctx.fillRect(x, y0, w, 1.5);
        }
        y += segH;
        seg += 1;
      }
      ctx.fillStyle = "rgba(120, 68, 22, 0.11)";
      ctx.fillRect(x, z0, 1.5, ph);
      col += 1;
    }

    // Glossy overhead court light sheen
    const sheen = ctx.createRadialGradient(W / 2, H / 2, 60, W / 2, H / 2, 680);
    sheen.addColorStop(0, "rgba(255, 250, 232, 0.16)");
    sheen.addColorStop(1, "rgba(60, 30, 5, 0.08)");
    ctx.fillStyle = sheen;
    ctx.fillRect(x0, z0, pw, ph);

    // Painted Keys (x: -2.4..+2.4, z: -12.0..-7.2 and +7.2..+12.0)
    const kx0 = toPxX(-2.4);
    const kw = toPxX(2.4) - kx0;
    const kh = toPxZ(-7.2) - z0;
    ctx.fillStyle = "#EAB32E";
    ctx.fillRect(kx0, z0, kw, kh);
    ctx.fillRect(kx0, z1 - kh, kw, kh);

    // Center Court Medallion ("OJT ARENA")
    const cx = toPxX(0);
    const cy = toPxZ(0);
    const cRad = 1.85 * scaleX;
    ctx.fillStyle = "#1D4ED8";
    ctx.beginPath(); ctx.arc(cx, cy, cRad, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#F5BA2E";
    ctx.beginPath(); ctx.arc(cx, cy, cRad * 0.85, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#1E3A8A";
    ctx.beginPath(); ctx.arc(cx, cy, cRad * 0.72, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "900 38px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("OJT", cx, cy - 16);
    ctx.fillStyle = "#FACC15";
    ctx.font = "800 22px 'JetBrains Mono', monospace";
    ctx.fillText("ARENA", cx, cy + 20);

    // Crisp Court Lines
    ctx.strokeStyle = "#F8FAFC";
    ctx.lineWidth = 7;
    ctx.strokeRect(x0, z0, pw, ph);
    ctx.beginPath(); ctx.moveTo(x0, cy); ctx.lineTo(x1, cy); ctx.stroke();
    ctx.beginPath(); ctx.arc(cx, cy, cRad, 0, Math.PI * 2); ctx.stroke();

    // Keys, Free-Throw Circles, Restricted Arcs & 3PT Arcs (centered at exact rim z = ±10.85m!)
    const arcR = 5.8 * scaleZ;
    const cornerL = toPxX(-6.2);
    const cornerR = toPxX(6.2);
    for (const end of [-1, 1] as const) {
      const baseZ = end < 0 ? z0 : z1;
      const ftZ = toPxZ(end * 7.2);
      const rimZ = toPxZ(end * 10.85);
      ctx.strokeStyle = "#1D4ED8";
      ctx.lineWidth = 7;
      ctx.strokeRect(kx0, end < 0 ? z0 : ftZ, kw, kh);
      // Authentic NBA Paint Lane Hash Marks (4 per side)
      for (let h = 1; h <= 4; h += 1) {
        const hz = toPxZ(end * (10.85 - h * 0.82));
        ctx.beginPath(); ctx.moveTo(kx0 - 16, hz); ctx.lineTo(kx0, hz); ctx.stroke();
        ctx.beginPath(); ctx.moveTo(kx0 + kw, hz); ctx.lineTo(kx0 + kw + 16, hz); ctx.stroke();
      }
      ctx.beginPath(); ctx.arc(cx, ftZ, 1.8 * scaleX, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.arc(cx, rimZ, 1.25 * scaleX, end < 0 ? 0 : Math.PI, end < 0 ? Math.PI : Math.PI * 2); ctx.stroke();

      // 3-Point Line (straight corners at x = ±6.2m + 5.8m radius arc centered on rim!)
      const cornerBreakDz = Math.sqrt(Math.max(0.1, 5.8 * 5.8 - 6.2 * 6.2 * 0.72));
      const breakZ = toPxZ(end * (10.85 - cornerBreakDz * 0.35));
      ctx.strokeStyle = "#F8FAFC";
      ctx.lineWidth = 8;
      ctx.beginPath();
      ctx.moveTo(cornerL, baseZ);
      ctx.lineTo(cornerL, breakZ);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(cornerR, baseZ);
      ctx.lineTo(cornerR, breakZ);
      ctx.stroke();
      ctx.beginPath();
      if (end < 0) ctx.arc(cx, rimZ, arcR, 0.14 * Math.PI, 0.86 * Math.PI);
      else ctx.arc(cx, rimZ, arcR, 1.14 * Math.PI, 1.86 * Math.PI);
      ctx.stroke();
    }

    // Apron Baseline Text
    ctx.fillStyle = "#FACC15";
    ctx.font = "900 28px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center"; ctx.textBaseline = "middle";
    ctx.fillText("OJT  CHAMPS  ARENA", W / 2, z0 * 0.5);
    ctx.save();
    ctx.translate(W / 2, z1 + (H - z1) * 0.5);
    ctx.rotate(Math.PI);
    ctx.fillText("OJT  CHAMPS  ARENA", 0, 0);
    ctx.restore();
  }, { anisotropy });
}

function createLedRibbonTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 1024, 96, (ctx) => {
    ctx.fillStyle = "#090E1A";
    ctx.fillRect(0, 0, 1024, 96);
    ctx.fillStyle = "#2563EB";
    ctx.fillRect(0, 0, 1024, 10);
    ctx.fillStyle = "#F59E0B";
    ctx.fillRect(0, 86, 1024, 10);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "900 32px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OJT CHAMPS ARENA   ·   PRO COURT LIVE   ·   GAME NIGHT", 512, 49, 980);
  }, { anisotropy });
}

function createJumbotronTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 512, 256, (ctx) => {
    ctx.fillStyle = "#070B14";
    ctx.fillRect(0, 0, 512, 256);
    ctx.strokeStyle = "#38BDF8";
    ctx.lineWidth = 8;
    ctx.strokeRect(8, 8, 496, 240);
    ctx.fillStyle = "#1E3A8A";
    ctx.fillRect(16, 16, 480, 56);
    ctx.fillStyle = "#FACC15";
    ctx.font = "900 30px 'Plus Jakarta Sans', system-ui, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("OJT CHAMPS ARENA", 256, 44, 460);
    ctx.fillStyle = "#38BDF8";
    ctx.font = "900 44px 'JetBrains Mono', monospace";
    ctx.fillText("BLUE", 128, 138);
    ctx.fillStyle = "#F8FAFC";
    ctx.font = "900 34px 'JetBrains Mono', monospace";
    ctx.fillText("VS", 256, 138);
    ctx.fillStyle = "#F87171";
    ctx.font = "900 44px 'JetBrains Mono', monospace";
    ctx.fillText("RED", 384, 138);
    ctx.fillStyle = "#94A3B8";
    ctx.font = "700 22px 'JetBrains Mono', monospace";
    ctx.fillText("PRO FULL-COURT · LIVE", 256, 208);
  }, { anisotropy });
}

export function createArenaShotClockTexture(three: typeof THREE, anisotropy: number): THREE.CanvasTexture {
  return makeCanvasTexture(three, 128, 80, (ctx) => {
    ctx.fillStyle = "#090D16";
    ctx.fillRect(0, 0, 128, 80);
    ctx.strokeStyle = "#334155";
    ctx.lineWidth = 4;
    ctx.strokeRect(3, 3, 122, 74);
    ctx.fillStyle = "#EF4444";
    ctx.font = "900 48px ui-monospace, SFMono-Regular, monospace";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("24", 64, 44);
  }, { anisotropy });
}

/**
 * Full-scale regulation hydraulic hoop (3.05m rim height, 1.0m overhang from local origin).
 * Caller MUST position & rotate `group` BEFORE calling `optimizeStaticSubtree`!
 */
export function buildProArenaHoop(
  three: typeof THREE,
  padColor: string,
  boardMat: THREE.Material,
  rimMat: THREE.Material,
  netMat: THREE.Material,
  shotClockMat: THREE.Material,
): ProArenaHoopRig {
  const group = new three.Group();
  const darkIron = new three.MeshLambertMaterial({ color: "#1E293B" });
  const padMat = new three.MeshLambertMaterial({ color: padColor });
  const whiteMat = new three.MeshLambertMaterial({ color: "#F8FAFC" });
  const ledEdgeMat = new three.MeshBasicMaterial({ color: "#EF4444" });

  const basePlinth = new three.Mesh(softBox(three, 1.02, 0.72, 1.48, 0.06), padMat);
  basePlinth.position.set(0, 0.36, -0.42);
  basePlinth.castShadow = true;

  const mast = new three.Mesh(softBox(three, 0.28, 3.15, 0.3, 0.03), darkIron);
  mast.position.set(0, 1.88, -0.2);
  mast.castShadow = true;

  const mastPad = new three.Mesh(softBox(three, 0.44, 1.65, 0.42, 0.06), padMat);
  mastPad.position.set(0, 1.05, -0.04);

  const boom = new three.Mesh(softBox(three, 0.22, 0.22, 1.12, 0.025), darkIron);
  boom.position.set(0, 3.34, 0.26);
  boom.rotation.x = 0.12;

  const brace = new three.Mesh(new three.CylinderGeometry(0.045, 0.045, 1.24, 8), darkIron);
  brace.position.set(0, 2.76, 0.22);
  brace.rotation.x = -0.64;

  const bz = 0.72;
  const by = 3.44;
  const backboard = new three.Mesh(new three.BoxGeometry(1.82, 1.08, 0.05), boardMat);
  backboard.position.set(0, by, bz);

  const fTop = new three.Mesh(new three.BoxGeometry(1.88, 0.06, 0.08), whiteMat); fTop.position.set(0, by + 0.54, bz);
  const fBot = new three.Mesh(new three.BoxGeometry(1.88, 0.08, 0.09), padMat); fBot.position.set(0, by - 0.54, bz);
  const fSideGeo = new three.BoxGeometry(0.06, 1.08, 0.08);
  const fL = new three.Mesh(fSideGeo, whiteMat); fL.position.set(-0.91, by, bz);
  const fR = new three.Mesh(fSideGeo, whiteMat); fR.position.set(0.91, by, bz);

  const ledTop = new three.Mesh(new three.BoxGeometry(1.76, 0.022, 0.02), ledEdgeMat); ledTop.position.set(0, by + 0.5, bz + 0.032);
  const sqTop = new three.Mesh(new three.BoxGeometry(0.58, 0.038, 0.015), whiteMat); sqTop.position.set(0, 3.44, bz + 0.03);
  const sqBot = new three.Mesh(new three.BoxGeometry(0.58, 0.038, 0.015), whiteMat); sqBot.position.set(0, 3.01, bz + 0.03);
  const sqSideGeo = new three.BoxGeometry(0.038, 0.44, 0.015);
  const sqL = new three.Mesh(sqSideGeo, whiteMat); sqL.position.set(-0.27, 3.225, bz + 0.03);
  const sqR = new three.Mesh(sqSideGeo, whiteMat); sqR.position.set(0.27, 3.225, bz + 0.03);

  const clockPost = new three.Mesh(new three.BoxGeometry(0.1, 0.26, 0.1), darkIron); clockPost.position.set(0, by + 0.68, bz - 0.04);
  const clockBox = new three.Mesh(softBox(three, 0.64, 0.4, 0.22, 0.03), darkIron); clockBox.position.set(0, by + 0.96, bz - 0.04);
  const clockFace = new three.Mesh(new three.PlaneGeometry(0.54, 0.32), shotClockMat); clockFace.position.set(0, by + 0.96, bz + 0.075);

  group.add(
    basePlinth, mast, mastPad, boom, brace, backboard,
    fTop, fBot, fL, fR, ledTop, sqTop, sqBot, sqL, sqR,
    clockPost, clockBox, clockFace,
  );

  // Breakaway Rim + Net (rim center at local y = 3.05, z = 1.00)
  const rimPivot = new three.Group();
  rimPivot.position.set(0, 3.05, bz + 0.04);
  const flange = new three.Mesh(new three.BoxGeometry(0.16, 0.12, 0.07), rimMat); flange.position.set(0, -0.02, 0.01);
  const rim = new three.Mesh(new three.TorusGeometry(0.24, 0.025, 10, 24), rimMat); rim.rotation.x = Math.PI / 2; rim.position.set(0, 0, 0.24);
  const net = new three.Mesh(new three.CylinderGeometry(0.23, 0.135, 0.46, 14, 4, true), netMat); net.position.set(0, -0.23, 0.24);
  rimPivot.add(flange, rim, net);
  group.add(rimPivot);

  return { group, rimPivot, net };
}

/**
 * Builds the cohesive illuminated Pro Championship Stadium Bowl surrounding the hardwood.
 * LED ribbons sit cleanly on the lower-bowl fascia (y = 1.25m) above benches so zero text clips!
 */
export function buildArenaStadiumBowl(
  three: typeof THREE,
  root: THREE.Group,
  quality: WorldGraphicsQuality,
  anisotropy: number,
): ArenaCrowdHandles {
  const staticBowl = new three.Group();
  const concourseMat = new three.MeshLambertMaterial({ color: "#1B2335" });
  const riserMat = new three.MeshLambertMaterial({ color: "#222B3E" });
  const seatBlueMat = new three.MeshLambertMaterial({ color: "#1E3A8A" });
  const seatSlateMat = new three.MeshLambertMaterial({ color: "#28354E" });
  const wallMat = new three.MeshLambertMaterial({ color: "#192234" });
  const railMat = new three.MeshLambertMaterial({ color: "#475569" });
  const benchMat = new three.MeshLambertMaterial({ color: "#293548" });
  const lampGlowMat = new three.MeshBasicMaterial({ color: "#FFFDF5" });
  const accentStripMat = new three.MeshBasicMaterial({ color: "#38BDF8" });

  // Concourse surround
  const concourse = new three.Mesh(new three.PlaneGeometry(68, 78), concourseMat);
  concourse.rotation.x = -Math.PI / 2;
  concourse.position.y = -0.02;
  concourse.receiveShadow = true;
  staticBowl.add(concourse);

  // Midcourt Scorer's Table & Team Benches (West Sideline, x = -9.6, cleanly BELOW the fascia ribbon!)
  const scorerTable = new three.Mesh(softBox(three, 0.85, 0.78, 4.8, 0.04), wallMat);
  scorerTable.position.set(-9.65, 0.39, 0);
  staticBowl.add(scorerTable);
  for (const bz of [-6.4, 6.4]) {
    const bench = new three.Mesh(softBox(three, 0.68, 0.44, 5.4, 0.03), benchMat);
    bench.position.set(-9.75, 0.22, bz);
    const back = new three.Mesh(softBox(three, 0.12, 0.44, 5.4, 0.02), bz < 0 ? seatBlueMat : seatSlateMat);
    back.position.set(-10.05, 0.58, bz);
    staticBowl.add(bench, back);
  }

  // Elevated Courtside LED Sponsor Fascia Ribbons (y = 1.28m, completely unobstructed!)
  const ribbonTex = createLedRibbonTexture(three, anisotropy);
  const ribbonMat = new three.MeshBasicMaterial({ map: ribbonTex });
  const sideRibbonGeo = new three.BoxGeometry(0.18, 0.72, 27.2);
  const westRibbon = new three.Mesh(sideRibbonGeo, ribbonMat); westRibbon.position.set(-10.85, 1.28, 0);
  const eastRibbon = new three.Mesh(sideRibbonGeo, ribbonMat); eastRibbon.position.set(10.85, 1.28, 0);
  const endRibbonGeo = new three.BoxGeometry(20.6, 0.72, 0.18);
  const northRibbon = new three.Mesh(endRibbonGeo, ribbonMat); northRibbon.position.set(0, 1.28, -15.05);
  const southRibbon = new three.Mesh(endRibbonGeo, ribbonMat); southRibbon.position.set(0, 1.28, 15.05);
  staticBowl.add(westRibbon, eastRibbon, northRibbon, southRibbon);

  // 4-Sided Tiered Stadium Seating Bowl
  const crowdSlots: Array<{ x: number; y: number; z: number; color: string; phase: number }> = [];
  const fanPalette = ["#334155", "#1E3A8A", "#7F1D1D", "#475569", "#3B4F6B", "#1E293B"];

  for (const side of [-1, 1] as const) {
    for (let tier = 0; tier < 5; tier += 1) {
      const dist = 11.7 + tier * 1.4;
      const h = 1.48 + tier * 0.72;
      const step = new three.Mesh(new three.BoxGeometry(1.36, h, 31.6), riserMat);
      step.position.set(side * dist, h * 0.5, 0);
      const seatRow = new three.Mesh(new three.BoxGeometry(0.66, 0.24, 30.8), tier % 2 === 0 ? seatBlueMat : seatSlateMat);
      seatRow.position.set(side * (dist - 0.16), h + 0.12, 0);
      staticBowl.add(step, seatRow);

      for (let z = -12.6; z <= 12.6; z += 1.8) {
        crowdSlots.push({
          x: side * (dist - 0.18), y: h + 0.42, z: z + ((tier * 5) % 3) * 0.22,
          color: fanPalette[(crowdSlots.length + tier) % fanPalette.length]!,
          phase: crowdSlots.length * 0.67,
        });
      }
    }
    const wall = new three.Mesh(new three.BoxGeometry(0.6, 12.2, 46), wallMat);
    wall.position.set(side * 19.8, 6.1, 0);
    const strip = new three.Mesh(new three.BoxGeometry(0.14, 0.16, 42), accentStripMat);
    strip.position.set(side * 19.4, 7.6, 0);
    staticBowl.add(wall, strip);
  }

  for (const end of [-1, 1] as const) {
    for (let tier = 0; tier < 4; tier += 1) {
      const dist = 15.9 + tier * 1.4;
      const h = 1.48 + tier * 0.72;
      const step = new three.Mesh(new three.BoxGeometry(22.4, h, 1.36), riserMat);
      step.position.set(0, h * 0.5, end * dist);
      const seatRow = new three.Mesh(new three.BoxGeometry(21.6, 0.24, 0.66), end < 0 ? seatBlueMat : seatSlateMat);
      seatRow.position.set(0, h + 0.12, end * (dist - 0.16));
      staticBowl.add(step, seatRow);

      for (let x = -8.4; x <= 8.4; x += 2.1) {
        crowdSlots.push({
          x, y: h + 0.42, z: end * (dist - 0.18),
          color: fanPalette[(crowdSlots.length + tier) % fanPalette.length]!,
          phase: crowdSlots.length * 0.59,
        });
      }
    }
    const wall = new three.Mesh(new three.BoxGeometry(40, 12.2, 0.6), wallMat);
    wall.position.set(0, 6.1, end * 22.8);
    const strip = new three.Mesh(new three.BoxGeometry(36, 0.16, 0.14), accentStripMat);
    strip.position.set(0, 7.6, end * 22.4);
    staticBowl.add(wall, strip);
  }

  // Overhead Roof Trusses + Bright Stadium Light Banks + Center-Hung Jumbotron
  for (const tz of [-11.5, 0, 11.5]) {
    const truss = new three.Mesh(new three.BoxGeometry(39, 0.42, 0.42), railMat);
    truss.position.set(0, 11.8, tz);
    staticBowl.add(truss);
    for (const lx of [-8.5, 0, 8.5]) {
      const pod = new three.Mesh(new three.BoxGeometry(1.8, 0.18, 0.72), lampGlowMat);
      pod.position.set(lx, 11.52, tz);
      staticBowl.add(pod);
    }
  }

  const jumboTex = createJumbotronTexture(three, anisotropy);
  const jumboScreenMat = new three.MeshBasicMaterial({ map: jumboTex });
  const jumboCore = new three.Mesh(softBox(three, 4.6, 2.3, 4.6, 0.12), wallMat);
  jumboCore.position.set(0, 9.8, 0);
  staticBowl.add(jumboCore);
  for (let side = 0; side < 4; side += 1) {
    const a = (side * Math.PI) / 2;
    const screen = new three.Mesh(new three.PlaneGeometry(4.1, 1.95), jumboScreenMat);
    screen.position.set(Math.sin(a) * 2.32, 9.8, Math.cos(a) * 2.32);
    screen.rotation.y = a;
    staticBowl.add(screen);
  }

  root.add(staticBowl);
  optimizeStaticSubtree(three, staticBowl, { disposeReplaced: false });

  // Subtle Seated Spectator Silhouettes (torso + head InstancedMeshes, muted realistic tones)
  const maxCrowd = Math.min(140, crowdSlots.length);
  const torsoGeo = new three.BoxGeometry(0.34, 0.38, 0.22);
  const headGeo = new three.SphereGeometry(0.115, 7, 6);
  const fanMat = new three.MeshLambertMaterial({ color: "#FFFFFF" });
  const headMat = new three.MeshLambertMaterial({ color: "#D6A888" });
  const torsoInst = new three.InstancedMesh(torsoGeo, fanMat, maxCrowd);
  const headInst = new three.InstancedMesh(headGeo, headMat, maxCrowd);
  const dummy = new three.Object3D();
  const cColor = new three.Color();
  for (let i = 0; i < maxCrowd; i += 1) {
    const sl = crowdSlots[i]!;
    dummy.position.set(sl.x, sl.y, sl.z);
    dummy.scale.set(1, 1, 1);
    dummy.updateMatrix();
    torsoInst.setMatrixAt(i, dummy.matrix);
    cColor.set(sl.color);
    torsoInst.setColorAt(i, cColor);
    dummy.position.set(sl.x, sl.y + 0.3, sl.z);
    dummy.updateMatrix();
    headInst.setMatrixAt(i, dummy.matrix);
  }
  torsoInst.instanceMatrix.needsUpdate = true;
  if (torsoInst.instanceColor) torsoInst.instanceColor.needsUpdate = true;
  headInst.instanceMatrix.needsUpdate = true;
  enableInstancedFrustumCulling(torsoInst);
  enableInstancedFrustumCulling(headInst);
  root.add(torsoInst, headInst);

  const resolveCrowdCount = (q: WorldGraphicsQuality) => (q === "high" ? maxCrowd : q === "balanced" ? Math.min(80, maxCrowd) : 0);
  let activeCount = 0;
  function setQuality(q: WorldGraphicsQuality) {
    activeCount = resolveCrowdCount(q);
    torsoInst.count = activeCount; headInst.count = activeCount;
    torsoInst.visible = activeCount > 0; headInst.visible = activeCount > 0;
  }
  setQuality(quality);

  function update(nowSec: number, cheerEnergy: number, q: WorldGraphicsQuality, reducedMotion: boolean) {
    if (resolveCrowdCount(q) !== activeCount) setQuality(q);
    if (activeCount <= 0 || reducedMotion || cheerEnergy <= 0.02) return;
    const amp = cheerEnergy * 0.22;
    const freq = 3.2 + cheerEnergy * 7.2;
    for (let i = 0; i < activeCount; i += 1) {
      const sl = crowdSlots[i]!;
      const hop = Math.abs(Math.sin(nowSec * freq + sl.phase)) * amp;
      dummy.position.set(sl.x, sl.y + hop, sl.z); dummy.scale.set(1, 1, 1); dummy.updateMatrix();
      torsoInst.setMatrixAt(i, dummy.matrix);
      dummy.position.set(sl.x, sl.y + 0.3 + hop, sl.z); dummy.updateMatrix();
      headInst.setMatrixAt(i, dummy.matrix);
    }
    torsoInst.instanceMatrix.needsUpdate = true;
    headInst.instanceMatrix.needsUpdate = true;
  }

  return { update, setQuality };
}

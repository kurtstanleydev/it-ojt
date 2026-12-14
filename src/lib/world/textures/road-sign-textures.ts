import type * as THREE from "three";
import type { RoadSignKind } from "@/lib/world/layout";
import { makeCanvasTexture } from "@/lib/world/three-textures";

/** Realistic dark Philippine asphalt texture with subtle mineral aggregate grain. */
export function createAsphaltRoadTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#363B44";
      ctx.fillRect(0, 0, 256, 256);
      // Subtle aggregate speckles (deterministic pattern -> crisp anti-aliased asphalt!)
      for (let i = 0; i < 1600; i += 1) {
        const x = (i * 73 + 19) % 256;
        const y = (i * 137 + 41) % 256;
        const shade = i % 3 === 0 ? "#474E5A" : i % 3 === 1 ? "#2B2F37" : "#525A66";
        ctx.fillStyle = shade;
        ctx.fillRect(x, y, 2, 2);
      }
      // Subtle tire wear sheen bands
      ctx.fillStyle = "rgba(255,255,255,0.028)";
      ctx.fillRect(0, 44, 256, 32);
      ctx.fillRect(0, 178, 256, 32);
    },
    { repeatX: 1, repeatY: 1, anisotropy },
  );
}

/** Crisp painted white directional lane arrow decal for asphalt lanes. */
export function createLaneArrowTexture(
  three: typeof THREE,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    256,
    (ctx) => {
      ctx.clearRect(0, 0, 128, 256);
      ctx.fillStyle = "rgba(248, 250, 252, 0.88)";
      // Arrow pointing UP (-Y on canvas -> +Z / forward when rotated flat)
      ctx.beginPath();
      ctx.moveTo(64, 18);
      ctx.lineTo(114, 108);
      ctx.lineTo(84, 108);
      ctx.lineTo(84, 238);
      ctx.lineTo(44, 238);
      ctx.lineTo(44, 108);
      ctx.lineTo(14, 108);
      ctx.closePath();
      ctx.fill();
    },
    { anisotropy },
  );
}

/** Authentic Philippine LTO / DPWH road sign graphic textures. */
export function createRoadSignTexture(
  three: typeof THREE,
  kind: RoadSignKind,
  anisotropy: number,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.clearRect(0, 0, 256, 256);
      if (kind === "stop") {
        // Red Octagon STOP sign with crisp white border
        const drawOct = (r: number) => {
          ctx.beginPath();
          for (let i = 0; i < 8; i += 1) {
            const a = (Math.PI / 8) + (i * Math.PI) / 4;
            const px = 128 + Math.cos(a) * r;
            const py = 128 + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
        };
        drawOct(120);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        drawOct(110);
        ctx.fillStyle = "#DC2626";
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 72px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("STOP", 128, 134);
        return;
      }

      if (kind === "speed-30") {
        // DPWH Regulatory Circle: White disc, thick red ring, bold "30" + "KPH"
        ctx.beginPath();
        ctx.arc(128, 128, 118, 0, Math.PI * 2);
        ctx.fillStyle = "#DC2626";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(128, 128, 92, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.fillStyle = "#0F172A";
        ctx.font = "900 96px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("30", 128, 118);
        ctx.font = "800 28px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText("KPH", 128, 182);
        return;
      }

      if (kind === "no-parking") {
        // Red circle-slash over bold "P"
        ctx.beginPath();
        ctx.arc(128, 128, 118, 0, Math.PI * 2);
        ctx.fillStyle = "#DC2626";
        ctx.fill();
        ctx.beginPath();
        ctx.arc(128, 128, 92, 0, Math.PI * 2);
        ctx.fillStyle = "#FFFFFF";
        ctx.fill();
        ctx.fillStyle = "#0F172A";
        ctx.font = "900 124px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("P", 132, 136);
        ctx.strokeStyle = "#DC2626";
        ctx.lineWidth = 22;
        ctx.beginPath();
        ctx.moveTo(52, 52);
        ctx.lineTo(204, 204);
        ctx.stroke();
        return;
      }

      if (kind === "ped-xing") {
        // Blue & white PH Pedestrian Crossing sign
        ctx.fillStyle = "#1D4ED8";
        ctx.fillRect(10, 10, 236, 236);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 12;
        ctx.strokeRect(18, 18, 220, 220);
        // White triangle icon
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.moveTo(128, 42);
        ctx.lineTo(206, 174);
        ctx.lineTo(50, 174);
        ctx.closePath();
        ctx.fill();
        // Walking silhouette
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.arc(128, 86, 12, 0, Math.PI * 2);
        ctx.fill();
        ctx.lineWidth = 10;
        ctx.strokeStyle = "#0F172A";
        ctx.beginPath();
        ctx.moveTo(128, 98);
        ctx.lineTo(124, 134);
        ctx.lineTo(106, 162);
        ctx.moveTo(124, 134);
        ctx.lineTo(146, 162);
        ctx.moveTo(126, 110);
        ctx.lineTo(104, 126);
        ctx.moveTo(126, 110);
        ctx.lineTo(148, 124);
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 32px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("PED XING", 128, 214);
        return;
      }

      if (kind === "keep-right") {
        ctx.fillStyle = "#FFFFFF";
        ctx.fillRect(10, 10, 236, 236);
        ctx.strokeStyle = "#0F172A";
        ctx.lineWidth = 12;
        ctx.strokeRect(18, 18, 220, 220);
        ctx.fillStyle = "#0F172A";
        ctx.font = "900 44px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("KEEP", 128, 76);
        ctx.fillText("RIGHT", 128, 126);
        // Curved right-keep arrow
        ctx.fillStyle = "#1D4ED8";
        ctx.beginPath();
        ctx.moveTo(192, 186);
        ctx.lineTo(138, 148);
        ctx.lineTo(138, 172);
        ctx.lineTo(66, 172);
        ctx.lineTo(66, 200);
        ctx.lineTo(138, 200);
        ctx.lineTo(138, 224);
        ctx.closePath();
        ctx.fill();
        return;
      }

      if (kind === "mc-lane") {
        // MMDA / LTO Green Motorcycle Lane Sign
        ctx.fillStyle = "#15803D";
        ctx.fillRect(10, 10, 236, 236);
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 12;
        ctx.strokeRect(18, 18, 220, 220);
        ctx.fillStyle = "#FACC15";
        ctx.font = "900 54px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("MC", 128, 92);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 46px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText("LANE", 128, 148);
        ctx.font = "800 24px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText("STAY RIGHT", 128, 202);
        return;
      }

      // PUJ LOADING / UNLOADING BAYAN Sign (iconic yellow/blue MMDA jeepney stop sign!)
      ctx.fillStyle = "#1E3A8A";
      ctx.fillRect(10, 10, 236, 236);
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 12;
      ctx.strokeRect(18, 18, 220, 220);
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(24, 24, 208, 68);
      ctx.fillStyle = "#1E3A8A";
      ctx.font = "900 42px ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("PUJ STOP", 128, 72);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 48px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("BAYAN", 128, 148);
      ctx.fillStyle = "#FDE047";
      ctx.font = "800 22px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("LOADING / UNLOADING", 128, 204);
    },
    { anisotropy },
  );
}

import type * as THREE from "three";
import { loadCachedLogoImage, makeCanvasTexture } from "@/lib/world/textures/texture-helpers";

export function createCircularEmblemTexture(
  three: typeof THREE,
  variant: "starsbak" | "jabili" | "moby-gym",
  anisotropy = 4,
): THREE.CanvasTexture {
  const isHiResLogo = variant === "starsbak" || variant === "jabili";
  const dim = isHiResLogo ? 512 : 256;
  const tex = makeCanvasTexture(
    three,
    dim,
    dim,
    (ctx) => {
      if (isHiResLogo) ctx.scale(2, 2);
      const cx = 128;
      const cy = 128;
      if (variant === "moby-gym") {
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.arc(cx, cy, 122, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#F97316";
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.arc(cx, cy, 110, 0, Math.PI * 2);
        ctx.stroke();
        ctx.strokeStyle = "#FB923C";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(cx, cy, 94, 0, Math.PI * 2);
        ctx.stroke();
        // Bold Olympic barbell silhouette across center
        ctx.fillStyle = "#F8FAFC";
        ctx.fillRect(42, cy - 34, 172, 12);
        ctx.fillStyle = "#F97316";
        ctx.fillRect(50, cy - 58, 18, 60);
        ctx.fillRect(188, cy - 58, 18, 60);
        ctx.fillStyle = "#E2E8F0";
        ctx.fillRect(72, cy - 48, 12, 42);
        ctx.fillRect(172, cy - 48, 12, 42);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 46px ui-rounded, ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("MOBY", cx, cy + 34);
        ctx.fillStyle = "#FB923C";
        ctx.font = "800 19px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("24/7 GYM", cx, cy + 72);
        return;
      }
      if (variant === "starsbak") {
        // Signature Starbucks-inspired Siren Emerald circular crest
        ctx.fillStyle = "#00704A";
        ctx.beginPath();
        ctx.arc(cx, cy, 122, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, 110, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 3.5;
        ctx.beginPath();
        ctx.arc(cx, cy, 90, 0, Math.PI * 2);
        ctx.stroke();
        // Crown + star crest
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.moveTo(cx - 42, cy - 26);
        ctx.lineTo(cx - 28, cy - 62);
        ctx.lineTo(cx - 10, cy - 38);
        ctx.lineTo(cx, cy - 72);
        ctx.lineTo(cx + 10, cy - 38);
        ctx.lineTo(cx + 28, cy - 62);
        ctx.lineTo(cx + 42, cy - 26);
        ctx.closePath();
        ctx.fill();
        // Stylized Siren silhouette & flowing twin waves
        ctx.beginPath();
        ctx.arc(cx, cy + 4, 24, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#00704A";
        ctx.beginPath();
        ctx.arc(cx - 7, cy + 2, 3.2, 0, Math.PI * 2);
        ctx.arc(cx + 7, cy + 2, 3.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#00704A";
        ctx.lineWidth = 3.2;
        ctx.beginPath();
        ctx.arc(cx, cy + 9, 8, 0.15 * Math.PI, 0.85 * Math.PI);
        ctx.stroke();
        // Flowing symmetrical side waves
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 8;
        ctx.lineCap = "round";
        for (const dir of [-1, 1]) {
          for (const offset of [0, 16]) {
            ctx.beginPath();
            ctx.moveTo(cx + dir * (28 + offset * 0.5), cy - 8 + offset * 0.5);
            ctx.quadraticCurveTo(
              cx + dir * (66 - offset * 0.4),
              cy + 24,
              cx + dir * (36 + offset * 0.6),
              cy + 68 - offset * 0.4,
            );
            ctx.stroke();
          }
        }
        // Flanking twin 5-point stars on outer band
        ctx.fillStyle = "#FFFFFF";
        for (const sx of [30, 226]) {
          ctx.beginPath();
          for (let i = 0; i < 10; i += 1) {
            const r = i % 2 === 0 ? 11 : 4.5;
            const a = (i * Math.PI) / 5 - Math.PI / 2;
            const px = sx + Math.cos(a) * r;
            const py = cy + Math.sin(a) * r;
            if (i === 0) ctx.moveTo(px, py);
            else ctx.lineTo(px, py);
          }
          ctx.closePath();
          ctx.fill();
        }
        return;
      }

      // Iconic Jollibee-inspired smiling Bee Head circular crest
      ctx.fillStyle = "#E31837";
      ctx.beginPath();
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FFFFFF";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 112, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = "#FFC72C";
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.arc(cx, cy, 102, 0, Math.PI * 2);
      ctx.stroke();
      // Antennae peeking behind chef hat
      ctx.strokeStyle = "#1E1B18";
      ctx.lineWidth = 6;
      ctx.lineCap = "round";
      for (const dir of [-1, 1]) {
        ctx.beginPath();
        ctx.moveTo(cx + dir * 24, cy - 30);
        ctx.lineTo(cx + dir * 48, cy - 68);
        ctx.stroke();
        ctx.fillStyle = "#FFC72C";
        ctx.beginPath();
        ctx.arc(cx + dir * 50, cy - 72, 9, 0, Math.PI * 2);
        ctx.fill();
      }
      // Crisp 3-lobe chef hat
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx, cy - 58, 30, 0, Math.PI * 2);
      ctx.arc(cx - 26, cy - 46, 22, 0, Math.PI * 2);
      ctx.arc(cx + 26, cy - 46, 22, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillRect(cx - 34, cy - 42, 68, 22);
      // Glossy sunny bee face
      ctx.fillStyle = "#FFD43B";
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 56, 0, Math.PI * 2);
      ctx.fill();
      // Expressive eyes with sparkle catchlights
      ctx.fillStyle = "#1E1B18";
      ctx.beginPath();
      ctx.arc(cx - 19, cy + 4, 9, 0, Math.PI * 2);
      ctx.arc(cx + 19, cy + 4, 9, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx - 22, cy + 1, 3.2, 0, Math.PI * 2);
      ctx.arc(cx + 16, cy + 1, 3.2, 0, Math.PI * 2);
      ctx.fill();
      // Rosy cheeks & big joyful smile
      ctx.fillStyle = "#FB7185";
      ctx.beginPath();
      ctx.ellipse(cx - 36, cy + 20, 11, 7, 0, 0, Math.PI * 2);
      ctx.ellipse(cx + 36, cy + 20, 11, 7, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1E1B18";
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(cx, cy + 18, 27, 0.14 * Math.PI, 0.86 * Math.PI);
      ctx.stroke();
      // Crimson bowtie collar accent at base
      ctx.fillStyle = "#E31837";
      ctx.beginPath();
      ctx.moveTo(cx, cy + 72);
      ctx.lineTo(cx - 22, cy + 62);
      ctx.lineTo(cx - 22, cy + 84);
      ctx.closePath();
      ctx.moveTo(cx, cy + 72);
      ctx.lineTo(cx + 22, cy + 62);
      ctx.lineTo(cx + 22, cy + 84);
      ctx.closePath();
      ctx.fill();
    },
    { anisotropy },
  );

  if (isHiResLogo) {
    const logoUrl =
      variant === "jabili"
        ? "/images/world/logos/jabili-logo.webp"
        : "/images/world/logos/starsbak-logo.webp";
    const bgHex = variant === "jabili" ? "#E31837" : "#00704A";
    void loadCachedLogoImage(logoUrl).then((img) => {
      if (!img) return;
      const canvas = tex.image as HTMLCanvasElement | undefined;
      const ctx = canvas?.getContext("2d");
      if (!canvas || !ctx) return;
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.fillStyle = bgHex;
      ctx.fillRect(0, 0, dim, dim);
      ctx.drawImage(img, 0, 0, dim, dim);
      tex.needsUpdate = true;
    });
  }

  return tex;
}

import type * as THREE from "three";

interface CanvasTexOpts {
  repeatX?: number;
  repeatY?: number;
  anisotropy?: number;
  mipmaps?: boolean;
}

function makeCanvasTexture(
  three: typeof THREE,
  width: number,
  height: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
  opts: CanvasTexOpts = {},
): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");
  if (ctx) draw(ctx);

  const tex = new three.CanvasTexture(canvas);
  tex.colorSpace = three.SRGBColorSpace;
  if (opts.repeatX !== undefined && opts.repeatY !== undefined) {
    tex.wrapS = three.RepeatWrapping;
    tex.wrapT = three.RepeatWrapping;
    tex.repeat.set(opts.repeatX, opts.repeatY);
  }
  if (opts.mipmaps === false) {
    tex.generateMipmaps = false;
    tex.minFilter = three.LinearFilter;
  } else {
    tex.minFilter = three.LinearMipmapLinearFilter;
    tex.anisotropy = Math.max(1, Math.min(8, opts.anisotropy ?? 4));
  }
  tex.magFilter = three.LinearFilter;
  tex.needsUpdate = true;
  return tex;
}

/** Draws a shape wrapped seamlessly across tile edges so repeated grass/stone never shows seams. */
function drawWrapped(
  size: number,
  x: number,
  y: number,
  pad: number,
  draw: (ox: number, oy: number) => void,
): void {
  const xs = [0];
  if (x < pad) xs.push(size);
  else if (x > size - pad) xs.push(-size);

  const ys = [0];
  if (y < pad) ys.push(size);
  else if (y > size - pad) ys.push(-size);

  for (const dx of xs) {
    for (const dy of ys) {
      draw(x + dx, y + dy);
    }
  }
}

export function createHoneyOakTexture(
  three: typeof THREE,
  isDarkUi: boolean,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = isDarkUi ? "#C89E73" : "#F0D9B9";
      ctx.fillRect(0, 0, size, size);
      const tints = [
        "rgba(255, 248, 234, 0.22)",
        "rgba(155, 102, 52, 0.08)",
        "rgba(240, 214, 174, 0.16)",
        "rgba(130, 80, 38, 0.1)",
      ];
      for (let row = 0; row < 8; row += 1) {
        const y = row * 32;
        ctx.fillStyle = tints[row % tints.length]!;
        ctx.fillRect(0, y, size, 31);
        ctx.fillStyle = "rgba(122, 74, 34, 0.055)";
        ctx.fillRect(0, y + 7, size, 1.5);
        ctx.fillRect(0, y + 17, size, 1.5);
        ctx.fillRect(0, y + 25, size, 1);
        ctx.fillStyle = "rgba(96, 56, 26, 0.2)";
        ctx.fillRect(0, y + 31, size, 1);
        ctx.fillRect((row * 96 + 38) % size, y, 1.5, 32);
      }
    },
    { repeatX: 7, repeatY: 4, anisotropy },
  );
}

export function createCloverMeadowTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 512;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#76C267";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 36; i += 1) {
        const r = 34 + (i % 4) * 14;
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(96, 178, 86, 0.24)" : "rgba(150, 218, 122, 0.22)";
        drawWrapped(size, (i * 151 + 37) % size, (i * 109 + 53) % size, r + 2, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 56; i += 1) {
        const rot = (i % 6) * 0.45;
        ctx.fillStyle =
          i % 3 === 0 ? "rgba(82, 158, 72, 0.26)" : "rgba(168, 226, 138, 0.28)";
        drawWrapped(size, (i * 89 + 29) % size, (i * 131 + 17) % size, 10, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, 6.5, 4, rot, 0, Math.PI * 2);
          ctx.fill();
        });
      }
      for (let i = 0; i < 12; i += 1) {
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(255, 253, 238, 0.65)" : "rgba(254, 240, 138, 0.6)";
        drawWrapped(size, (i * 197 + 61) % size, (i * 163 + 43) % size, 4, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, 2.2, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 8, repeatY: 6, anisotropy },
  );
}

export function createCobblestoneTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#CBBCA4";
      ctx.fillRect(0, 0, size, size);
      const stones = ["#EFE6D8", "#E6DAC6", "#F4ECE0", "#E0D3BD"];
      const cell = 64;
      for (let row = 0; row < 4; row += 1) {
        const shift = row % 2 === 0 ? 0 : 32;
        for (let col = -1; col <= 4; col += 1) {
          const x = col * cell + shift + 3;
          const y = row * cell + 3;
          const idx = (((row * 5 + col * 3) % stones.length) + stones.length) % stones.length;
          ctx.fillStyle = stones[idx]!;
          ctx.beginPath();
          ctx.roundRect(x, y, cell - 6, cell - 6, 11);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 255, 255, 0.28)";
          ctx.fillRect(x + 8, y + 3, cell - 22, 4);
        }
      }
    },
    { repeatX: 1, repeatY: 1, anisotropy },
  );
}

export function createSoftRadialTexture(
  three: typeof THREE,
  innerColor: string,
  outerColor: string,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    64,
    64,
    (ctx) => {
      const grad = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
      grad.addColorStop(0, innerColor);
      grad.addColorStop(0.55, innerColor.replace(/[\d.]+\)$/, "0.38)"));
      grad.addColorStop(1, outerColor);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 64, 64);
    },
    { mipmaps: false },
  );
}

export function createShopSignTexture(
  three: typeof THREE,
  options: {
    title: string;
    subtitle: string;
    bg: string;
    border: string;
    textColor: string;
    stripeColors?: readonly string[];
    badgeNumber?: string;
    badgeBg?: string;
    anisotropy?: number;
  },
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    192,
    (ctx) => {
      ctx.fillStyle = options.bg;
      ctx.fillRect(0, 0, 512, 192);
      if (options.stripeColors?.length) {
        options.stripeColors.forEach((col, i) => {
          ctx.fillStyle = col;
          ctx.fillRect(0, 10 + i * 12, 512, 12);
        });
      }
      ctx.strokeStyle = options.border;
      ctx.lineWidth = 10;
      ctx.strokeRect(5, 5, 502, 182);

      let textCenterX = 256;
      if (options.badgeNumber) {
        ctx.fillStyle = options.badgeBg ?? "#008163";
        ctx.beginPath();
        ctx.roundRect(22, 54, 96, 114, 14);
        ctx.fill();
        ctx.fillStyle = "#F97316";
        ctx.font = "900 84px ui-rounded, ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(options.badgeNumber, 70, 114);
        textCenterX = 312;
      }

      ctx.fillStyle = options.textColor;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.font = options.badgeNumber
        ? "900 50px ui-rounded, 'SF Pro Rounded', ui-sans-serif, system-ui, sans-serif"
        : "900 62px ui-rounded, 'SF Pro Rounded', ui-sans-serif, system-ui, sans-serif";
      ctx.fillText(options.title, textCenterX, options.stripeColors ? 102 : 84);
      ctx.font = "700 22px ui-monospace, SFMono-Regular, monospace";
      ctx.globalAlpha = 0.92;
      ctx.fillText(options.subtitle, textCenterX, options.stripeColors ? 150 : 142);
    },
    { anisotropy: options.anisotropy },
  );
}

export function createCircularEmblemTexture(
  three: typeof THREE,
  variant: "starsbak" | "jabili" | "moby-gym",
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      const cx = 128;
      const cy = 128;
      if (variant === "moby-gym") {
        ctx.fillStyle = "#0F172A";
        ctx.beginPath();
        ctx.arc(cx, cy, 122, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#F97316";
        ctx.lineWidth = 11;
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
        ctx.fillRect(46, cy - 30, 164, 12);
        ctx.fillStyle = "#F97316";
        ctx.fillRect(54, cy - 52, 16, 56);
        ctx.fillRect(186, cy - 52, 16, 56);
        ctx.fillStyle = "#E2E8F0";
        ctx.fillRect(74, cy - 44, 12, 40);
        ctx.fillRect(170, cy - 44, 12, 40);
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "900 44px ui-rounded, ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText("MOBY", cx, cy + 36);
        ctx.fillStyle = "#FB923C";
        ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText("GYM CLUB", cx, cy + 72);
        return;
      }
      if (variant === "starsbak") {
        ctx.fillStyle = "#00704A";
        ctx.beginPath();
        ctx.arc(cx, cy, 122, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 8;
        ctx.beginPath();
        ctx.arc(cx, cy, 108, 0, Math.PI * 2);
        ctx.stroke();
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.arc(cx, cy, 86, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        for (let i = 0; i < 10; i += 1) {
          const r = i % 2 === 0 ? 34 : 14;
          const a = (i * Math.PI) / 5 - Math.PI / 2;
          const px = cx + Math.cos(a) * r;
          const py = cy - 18 + Math.sin(a) * r;
          if (i === 0) ctx.moveTo(px, py);
          else ctx.lineTo(px, py);
        }
        ctx.closePath();
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 9;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(cx, cy + 44, 34, Math.PI * 1.15, Math.PI * 1.85);
        ctx.stroke();
        for (const sx of [32, 224]) {
          ctx.beginPath();
          ctx.arc(sx, cy, 7, 0, Math.PI * 2);
          ctx.fill();
        }
        return;
      }

      ctx.fillStyle = "#E11D2E";
      ctx.beginPath();
      ctx.arc(cx, cy, 122, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 10;
      ctx.beginPath();
      ctx.arc(cx, cy, 112, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.beginPath();
      ctx.arc(cx, cy - 52, 34, 0, Math.PI * 2);
      ctx.arc(cx - 26, cy - 42, 24, 0, Math.PI * 2);
      ctx.arc(cx + 26, cy - 42, 24, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FDE047";
      ctx.beginPath();
      ctx.arc(cx, cy + 12, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#1E1B18";
      ctx.beginPath();
      ctx.arc(cx - 18, cy + 2, 8, 0, Math.PI * 2);
      ctx.arc(cx + 18, cy + 2, 8, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#FB7185";
      ctx.beginPath();
      ctx.arc(cx - 34, cy + 18, 10, 0, Math.PI * 2);
      ctx.arc(cx + 34, cy + 18, 10, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = "#1E1B18";
      ctx.lineWidth = 7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.arc(cx, cy + 16, 26, 0.15 * Math.PI, 0.85 * Math.PI);
      ctx.stroke();
    },
    { anisotropy },
  );
}

export function createSkyDomeTexture(
  three: typeof THREE,
  skyTop: string,
  skyHorizon: string,
  isNight: boolean,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, skyTop);
      grad.addColorStop(0.58, skyHorizon);
      grad.addColorStop(1, skyHorizon);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 256);
      if (isNight) {
        for (let i = 0; i < 84; i += 1) {
          ctx.fillStyle =
            i % 4 === 0 ? "rgba(254, 240, 138, 0.9)" : "rgba(255, 255, 255, 0.82)";
          ctx.beginPath();
          ctx.arc((i * 29 + 11) % 126, (i * 19 + 5) % 124, i % 5 === 0 ? 1.5 : 0.95, 0, Math.PI * 2);
          ctx.fill();
        }
      }
    },
    { mipmaps: false },
  );
}

export function createWhiteboardTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      ctx.fillStyle = "#FCFDFB";
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 512, 38);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.textBaseline = "middle";
      ctx.fillText("OJT SPRINT BOARD · 486H ROADMAP", 18, 20);
      for (const col of [
        { label: "TO DO", x: 16, color: "#FEF08A" },
        { label: "IN PROGRESS", x: 180, color: "#BAE6FD" },
        { label: "SHIPPED", x: 344, color: "#A7F3D0" },
      ]) {
        ctx.fillStyle = "#F1F5F9";
        ctx.beginPath();
        ctx.roundRect(col.x, 50, 152, 190, 8);
        ctx.fill();
        ctx.fillStyle = "#475569";
        ctx.font = "800 13px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(col.label, col.x + 10, 68);
        for (let r = 0; r < 3; r += 1) {
          const cy = 84 + r * 48;
          ctx.fillStyle = col.color;
          ctx.beginPath();
          ctx.roundRect(col.x + 10, cy, 132, 38, 6);
          ctx.fill();
          ctx.fillStyle = "rgba(30, 41, 59, 0.35)";
          ctx.fillRect(col.x + 18, cy + 11, 88 - r * 12, 5);
          ctx.fillRect(col.x + 18, cy + 22, 62 + r * 8, 4);
        }
      }
    },
    { anisotropy },
  );
}

export function createExpeditionMapTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    192,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 192);
      grad.addColorStop(0, "#172554");
      grad.addColorStop(1, "#1E3A8A");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 192);
      ctx.strokeStyle = "rgba(125, 211, 252, 0.14)";
      ctx.lineWidth = 1;
      for (let x = 32; x < 512; x += 48) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 192);
        ctx.stroke();
      }
      for (let y = 32; y < 192; y += 40) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(512, y);
        ctx.stroke();
      }
      ctx.fillStyle = "#E0F2FE";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("486H ISLAND EXPEDITION", 20, 28);
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 5;
      ctx.setLineDash([10, 7]);
      ctx.beginPath();
      ctx.moveTo(46, 134);
      ctx.bezierCurveTo(160, 62, 340, 155, 466, 78);
      ctx.stroke();
      ctx.setLineDash([]);
      for (const s of [
        { x: 46, y: 134, label: "0h", color: "#93C5FD" },
        { x: 256, y: 112, label: "243h", color: "#34D399" },
        { x: 466, y: 78, label: "486h", color: "#FACC15" },
      ]) {
        ctx.fillStyle = s.color;
        ctx.beginPath();
        ctx.arc(s.x, s.y, 10, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#FFFFFF";
        ctx.font = "700 15px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "center";
        ctx.fillText(s.label, s.x, s.y + 26);
      }
    },
    { anisotropy },
  );
}

export function createServerMonitorTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    144,
    (ctx) => {
      ctx.fillStyle = "#0B1120";
      ctx.fillRect(0, 0, 256, 144);
      ctx.strokeStyle = "#1E293B";
      ctx.lineWidth = 4;
      ctx.strokeRect(2, 2, 252, 140);
      ctx.fillStyle = "#34D399";
      ctx.font = "800 16px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("SIN1 · 99.98% OK", 14, 28);
      ctx.strokeStyle = "#38BDF8";
      ctx.lineWidth = 3;
      ctx.beginPath();
      [108, 96, 102, 74, 88, 62, 78, 56, 70, 64, 58].forEach((py, idx) => {
        if (idx === 0) ctx.moveTo(16, py);
        else ctx.lineTo(16 + idx * 22, py);
      });
      ctx.stroke();
      ctx.fillStyle = "#94A3B8";
      ctx.font = "700 12px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("DB: 2ms   MEM: LOW", 14, 128);
    },
    { anisotropy },
  );
}

export function createPlasterWallTexture(
  three: typeof THREE,
  baseHex = "#F8F2E7",
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 90; i += 1) {
        const r = 4 + (i % 6) * 2.5;
        ctx.fillStyle =
          i % 2 === 0 ? "rgba(255, 255, 255, 0.14)" : "rgba(120, 96, 68, 0.045)";
        drawWrapped(size, (i * 53 + 17) % size, (i * 71 + 29) % size, r + 1, (ox, oy) => {
          ctx.beginPath();
          ctx.arc(ox, oy, r, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

export function createRoofShingleTexture(
  three: typeof THREE,
  baseHex: string,
  shadeHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = baseHex;
      ctx.fillRect(0, 0, size, size);
      const cell = 32;
      for (let r = 0; r < 4; r += 1) {
        const shift = r % 2 === 0 ? 0 : 16;
        for (let c = -1; c <= 4; c += 1) {
          const x = c * cell + shift;
          const y = r * cell;
          ctx.fillStyle = (r + c) % 2 === 0 ? baseHex : shadeHex;
          ctx.beginPath();
          ctx.roundRect(x + 2, y + 2, cell - 4, cell - 3, [2, 2, 10, 10]);
          ctx.fill();
          ctx.fillStyle = "rgba(255, 255, 255, 0.14)";
          ctx.fillRect(x + 5, y + 4, cell - 10, 3);
          ctx.fillStyle = "rgba(0, 0, 0, 0.14)";
          ctx.fillRect(x + 2, y + cell - 2, cell - 4, 2);
        }
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

export function createCedarSlatTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#9C6A42";
      ctx.fillRect(0, 0, 128, 128);
      for (let row = 0; row < 8; row += 1) {
        const y = row * 16;
        ctx.fillStyle = row % 2 === 0 ? "#AC784E" : "#96633C";
        ctx.fillRect(0, y, 128, 14);
        ctx.fillStyle = "rgba(42, 22, 10, 0.35)";
        ctx.fillRect(0, y + 14, 128, 2);
      }
    },
    { repeatX: 3, repeatY: 2, anisotropy },
  );
}

export function createWaterRippleTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#48B5E6";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 28; i += 1) {
        const rx = 18 + (i % 4) * 8;
        const ry = 5 + (i % 3) * 2;
        ctx.strokeStyle =
          i % 3 === 0 ? "rgba(224, 248, 255, 0.42)" : "rgba(186, 236, 255, 0.28)";
        ctx.lineWidth = 2.5;
        drawWrapped(size, (i * 83 + 19) % size, (i * 61 + 37) % size, rx + 4, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, rx, ry, 0, 0, Math.PI * 2);
          ctx.stroke();
        });
      }
    },
    { repeatX: 18, repeatY: 18, anisotropy },
  );
}

export function createBeachSandTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  const size = 128;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      ctx.fillStyle = "#EED9AB";
      ctx.fillRect(0, 0, size, size);
      for (let i = 0; i < 48; i += 1) {
        ctx.fillStyle =
          i % 3 === 0 ? "rgba(255, 250, 235, 0.35)" : "rgba(186, 148, 92, 0.16)";
        drawWrapped(size, (i * 47 + 11) % size, (i * 89 + 23) % size, 6, (ox, oy) => {
          ctx.beginPath();
          ctx.ellipse(ox, oy, 5, 2.2, 0.1, 0, Math.PI * 2);
          ctx.fill();
        });
      }
    },
    { repeatX: 12, repeatY: 10, anisotropy },
  );
}

export function createWovenRugTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#F5DEC1";
      ctx.fillRect(0, 0, 256, 256);
      for (const [rad, col, lw] of [
        [114, "#D97757", 10],
        [92, "#6FA58F", 8],
        [68, "#F6BD60", 8],
        [42, "#FFF8EC", 14],
      ] as const) {
        ctx.strokeStyle = col;
        ctx.lineWidth = lw;
        ctx.beginPath();
        ctx.arc(128, 128, rad, 0, Math.PI * 2);
        ctx.stroke();
      }
    },
    { anisotropy },
  );
}

export function createBarkTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    128,
    (ctx) => {
      ctx.fillStyle = "#8C5A3B";
      ctx.fillRect(0, 0, 128, 128);
      for (let i = 0; i < 24; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "rgba(62, 34, 18, 0.24)" : "rgba(176, 124, 84, 0.18)";
        ctx.fillRect((i * 19 + 5) % 128, 0, 3 + (i % 3), 128);
      }
    },
    { repeatX: 2, repeatY: 1, anisotropy },
  );
}

export function createSoftRectShadowTexture(three: typeof THREE): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    64,
    64,
    (ctx) => {
      ctx.filter = "blur(6px)";
      ctx.fillStyle = "rgba(18, 34, 22, 0.42)";
      ctx.beginPath();
      ctx.roundRect(10, 10, 44, 44, 10);
      ctx.fill();
      ctx.filter = "none";
    },
    { mipmaps: false },
  );
}

export function createCodeScreenTexture(
  three: typeof THREE,
  accent: "active" | "done",
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    128,
    80,
    (ctx) => {
      ctx.fillStyle = "#0F172A";
      ctx.fillRect(0, 0, 128, 80);
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 24, 80);
      ctx.fillStyle = accent === "active" ? "#38BDF8" : "#F59E0B";
      ctx.fillRect(24, 0, 36, 6);
      const colors =
        accent === "active"
          ? ["#38BDF8", "#A7F3D0", "#FDE047", "#C084FC", "#94A3B8"]
          : ["#FCD34D", "#4ADE80", "#FDBA74", "#94A3B8", "#38BDF8"];
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = colors[i % colors.length]!;
        ctx.fillRect(30 + (i % 3) * 8, 14 + i * 7.5, 28 + ((i * 19) % 44), 3.5);
      }
    },
    { mipmaps: false },
  );
}

export function createShopFloorTileTexture(
  three: typeof THREE,
  variant: "jabili" | "starsbak" | "seven-evelyn" | "gym",
  anisotropy = 4,
  repeatX = 6,
  repeatY = 4.5,
): THREE.CanvasTexture {
  const size = 256;
  return makeCanvasTexture(
    three,
    size,
    size,
    (ctx) => {
      if (variant === "jabili") {
        ctx.fillStyle = "#FFF8EC";
        ctx.fillRect(0, 0, size, size);
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "#FFF8EC" : "#FDE8D8";
            ctx.fillRect(c * 64 + 2, r * 64 + 2, 60, 60);
          }
        }
        ctx.strokeStyle = "rgba(180, 120, 90, 0.16)";
        ctx.lineWidth = 2;
        for (let i = 0; i <= 4; i += 1) {
          ctx.beginPath();
          ctx.moveTo(i * 64, 0);
          ctx.lineTo(i * 64, size);
          ctx.moveTo(0, i * 64);
          ctx.lineTo(size, i * 64);
          ctx.stroke();
        }
      } else if (variant === "starsbak") {
        const planks = ["#654531", "#573B29", "#6E4D37", "#503524"];
        for (let r = 0; r < 8; r += 1) {
          const y = r * 32;
          ctx.fillStyle = planks[r % planks.length]!;
          ctx.fillRect(0, y, size, 30);
          ctx.fillStyle = "rgba(255, 224, 185, 0.06)";
          ctx.fillRect(0, y + 6, size, 2);
          ctx.fillStyle = "rgba(25, 14, 8, 0.34)";
          ctx.fillRect(0, y + 30, size, 2);
          ctx.fillRect((r * 84 + 36) % size, y, 2, 32);
        }
      } else if (variant === "seven-evelyn") {
        ctx.fillStyle = "#E8EEF2";
        ctx.fillRect(0, 0, size, size);
        for (let r = 0; r < 4; r += 1) {
          for (let c = 0; c < 4; c += 1) {
            ctx.fillStyle = (r + c) % 2 === 0 ? "#F4F7F9" : "#ECF2F5";
            ctx.fillRect(c * 64 + 1, r * 64 + 1, 62, 62);
          }
        }
        const flecks = ["#94A3B8", "#38BDF8", "#F97316", "#10B981"];
        ctx.globalAlpha = 0.22;
        for (let i = 0; i < 64; i += 1) {
          ctx.fillStyle = flecks[i % flecks.length]!;
          ctx.fillRect((i * 43 + 7) % size, (i * 67 + 13) % size, 3, 3);
        }
        ctx.globalAlpha = 1;
      } else {
        ctx.fillStyle = "#1E2530";
        ctx.fillRect(0, 0, size, size);
        ctx.strokeStyle = "rgba(15, 23, 42, 0.65)";
        ctx.lineWidth = 3;
        ctx.strokeRect(2, 2, 124, 124);
        ctx.strokeRect(130, 2, 124, 124);
        ctx.strokeRect(2, 130, 124, 124);
        ctx.strokeRect(130, 130, 124, 124);
        for (let i = 0; i < 90; i += 1) {
          ctx.fillStyle =
            i % 5 === 0 ? "rgba(249, 115, 22, 0.25)" : "rgba(148, 163, 184, 0.16)";
          ctx.fillRect((i * 37 + 9) % size, (i * 59 + 11) % size, 3, 3);
        }
      }
    },
    { repeatX, repeatY, anisotropy },
  );
}

export function createCharcoalBrickTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#111827";
      ctx.fillRect(0, 0, 256, 256);
      const tones = ["#1F2937", "#263244", "#1B2433", "#2A3648"];
      for (let r = 0; r < 8; r += 1) {
        const shift = r % 2 === 0 ? 0 : 32;
        for (let c = -1; c <= 4; c += 1) {
          ctx.fillStyle = tones[Math.abs(r * 3 + c * 5) % tones.length]!;
          ctx.beginPath();
          ctx.roundRect(c * 64 + shift + 3, r * 32 + 3, 58, 26, 3);
          ctx.fill();
        }
      }
    },
    { repeatX: 6, repeatY: 2.2, anisotropy },
  );
}

export function createGymTurfTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    512,
    (ctx) => {
      // High-density emerald sprint turf with alternating mow bands
      for (let i = 0; i < 8; i += 1) {
        ctx.fillStyle = i % 2 === 0 ? "#1D7F4C" : "#187043";
        ctx.fillRect(0, i * 64, 256, 64);
      }
      ctx.fillStyle = "rgba(255, 255, 255, 0.05)";
      for (let i = 0; i < 160; i += 1) {
        ctx.fillRect((i * 41 + 7) % 256, (i * 73 + 11) % 512, 2, 4);
      }
      // Crisp painted white lane sidebars & 1M..5M yardage ticks
      ctx.fillStyle = "rgba(255, 255, 255, 0.88)";
      ctx.fillRect(10, 12, 8, 488);
      ctx.fillRect(238, 12, 8, 488);
      ctx.fillRect(10, 12, 236, 6);
      ctx.fillRect(10, 494, 236, 6);
      ctx.font = "900 22px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      for (let m = 1; m <= 5; m += 1) {
        const y = 44 + (m - 1) * 96;
        ctx.fillStyle = "rgba(255, 255, 255, 0.72)";
        ctx.fillRect(24, y - 2, 46, 4);
        ctx.fillRect(186, y - 2, 46, 4);
        ctx.fillStyle = "rgba(255, 255, 255, 0.85)";
        ctx.fillText(`${m}M`, 128, y);
      }
    },
    { anisotropy },
  );
}

export function createGymTimerTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    384,
    128,
    (ctx) => {
      ctx.fillStyle = "#090D16";
      ctx.fillRect(0, 0, 384, 128);
      ctx.strokeStyle = "#334155";
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 378, 122);
      ctx.fillStyle = "#FB923C";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "left";
      ctx.fillText("HIIT · ROUND 4/6", 20, 32);
      ctx.fillStyle = "#4ADE80";
      ctx.textAlign = "right";
      ctx.fillText("WORK", 364, 32);
      ctx.fillStyle = "#EF4444";
      ctx.font = "900 62px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.fillText("00:45", 192, 92);
    },
    { anisotropy },
  );
}

export function createBrickWallTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    256,
    (ctx) => {
      ctx.fillStyle = "#D6C4B2";
      ctx.fillRect(0, 0, 256, 256);
      const tones = ["#9A4F3C", "#8A4333", "#A75A45", "#7E3C2D"];
      for (let r = 0; r < 8; r += 1) {
        const shift = r % 2 === 0 ? 0 : 32;
        for (let c = -1; c <= 4; c += 1) {
          ctx.fillStyle = tones[Math.abs(r * 3 + c * 5) % tones.length]!;
          ctx.beginPath();
          ctx.roundRect(c * 64 + shift + 3, r * 32 + 3, 58, 26, 4);
          ctx.fill();
        }
      }
    },
    { repeatX: 4, repeatY: 2, anisotropy },
  );
}

export function createShopBoardTexture(
  three: typeof THREE,
  options: {
    header: string;
    rows: ReadonlyArray<[string, string]>;
    bg: string;
    headerBg: string;
    accent: string;
    textColor: string;
    anisotropy?: number;
  },
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      ctx.fillStyle = options.bg;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = options.headerBg;
      ctx.fillRect(0, 0, 512, 56);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 26px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(options.header, 256, 29);
      ctx.strokeStyle = options.accent;
      ctx.lineWidth = 6;
      ctx.strokeRect(3, 3, 506, 250);
      options.rows.slice(0, 4).forEach(([label, price], idx) => {
        const y = 88 + idx * 42;
        ctx.fillStyle = options.textColor;
        ctx.font = "700 22px ui-sans-serif, system-ui, sans-serif";
        ctx.textAlign = "left";
        ctx.fillText(label, 28, y);
        ctx.fillStyle = options.accent;
        ctx.font = "800 22px ui-monospace, SFMono-Regular, monospace";
        ctx.textAlign = "right";
        ctx.fillText(price, 484, y);
        if (idx < 3) {
          ctx.fillStyle = "rgba(148, 163, 184, 0.2)";
          ctx.fillRect(28, y + 20, 456, 2);
        }
      });
    },
    { anisotropy: options.anisotropy },
  );
}

export function createChalkboardTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    192,
    256,
    (ctx) => {
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(0, 0, 192, 256);
      ctx.strokeStyle = "#A97449";
      ctx.lineWidth = 14;
      ctx.strokeRect(7, 7, 178, 242);
      ctx.textAlign = "center";
      ctx.fillStyle = "#86EFAC";
      ctx.font = "800 22px ui-rounded, system-ui, sans-serif";
      ctx.fillText("STARSBAK", 96, 48);
      ctx.fillStyle = "#F8FAFC";
      ctx.font = "700 17px ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("SPANISH LATTE", 96, 94);
      ctx.fillText("MATCHA FRAPPE", 96, 128);
      ctx.fillText("OT COLD BREW", 96, 162);
      ctx.fillStyle = "#FDE047";
      ctx.font = "800 16px ui-monospace, monospace";
      ctx.fillText("FREE WI-FI!", 96, 212);
    },
    { anisotropy },
  );
}

export function createExitMatTexture(
  three: typeof THREE,
  accentHex: string,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    128,
    (ctx) => {
      ctx.fillStyle = "#C68B59";
      ctx.fillRect(0, 0, 256, 128);
      ctx.strokeStyle = accentHex;
      ctx.lineWidth = 10;
      ctx.strokeRect(10, 10, 236, 108);
      ctx.fillStyle = "#FFFDF7";
      ctx.font = "900 30px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("EXIT  ↓", 128, 66);
    },
    { anisotropy },
  );
}

export function createJabiliQueueTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    384,
    192,
    (ctx) => {
      ctx.fillStyle = "#141923";
      ctx.fillRect(0, 0, 384, 192);
      ctx.fillStyle = "#E11D2E";
      ctx.fillRect(0, 0, 384, 42);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 18px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ORDER CLAIM · NOW SERVING", 192, 22);
      // Left: NOW SERVING (Green) | Right: PREPARING (Amber)
      ctx.fillStyle = "#1E293B";
      ctx.fillRect(14, 54, 170, 124);
      ctx.fillRect(200, 54, 170, 124);
      ctx.fillStyle = "#4ADE80";
      ctx.font = "800 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("READY", 99, 74);
      ctx.font = "900 38px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("#104", 99, 114);
      ctx.fillText("#105", 99, 156);
      ctx.fillStyle = "#FACC15";
      ctx.font = "800 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("PREPARING", 285, 74);
      ctx.font = "900 34px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("#106", 285, 114);
      ctx.fillText("#107", 285, 156);
    },
    { anisotropy },
  );
}

export function createJabiliKioskTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    384,
    (ctx) => {
      ctx.fillStyle = "#FFF8EC";
      ctx.fillRect(0, 0, 256, 384);
      ctx.fillStyle = "#E11D2E";
      ctx.fillRect(0, 0, 256, 68);
      ctx.fillStyle = "#FACC15";
      ctx.fillRect(0, 68, 256, 8);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 22px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SELF-ORDER", 128, 28);
      ctx.font = "700 13px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("TOUCH TO START", 128, 52);

      const cards: ReadonlyArray<[string, string, string, number, number]> = [
        ["CHICKEN", "₱165", "#E11D2E", 16, 92],
        ["JOLLY SPAG", "₱62", "#F59E0B", 136, 92],
        ["MANGO PIE", "₱48", "#D97706", 16, 206],
        ["YUMBURGER", "₱42", "#B91C1C", 136, 206],
      ];
      for (const [label, price, accent, x, y] of cards) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(x, y, 104, 100, 10);
        ctx.fill();
        ctx.strokeStyle = "#FDE68A";
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = accent;
        ctx.beginPath();
        ctx.arc(x + 52, y + 34, 20, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1E293B";
        ctx.font = "800 13px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText(label, x + 52, y + 70);
        ctx.fillStyle = accent;
        ctx.font = "800 13px ui-monospace, SFMono-Regular, monospace";
        ctx.fillText(price, x + 52, y + 88);
      }

      ctx.fillStyle = "#E11D2E";
      ctx.beginPath();
      ctx.roundRect(22, 326, 212, 40, 10);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 16px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("TAP · PAY · CLAIM", 128, 347);
    },
    { anisotropy },
  );
}

export function createJabiliMuralTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 256);
      grad.addColorStop(0, "#FFF7E6");
      grad.addColorStop(1, "#FDE6C4");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      // Modern tropical sun rays & leaf arches inspired by PH BGC flagship mural
      ctx.fillStyle = "rgba(250, 204, 21, 0.35)";
      ctx.beginPath();
      ctx.arc(256, 155, 118, Math.PI, 0);
      ctx.fill();
      ctx.fillStyle = "#15803D";
      for (const [lx, ly, rot] of [
        [64, 185, -0.5],
        [96, 155, -0.15],
        [448, 185, 0.5],
        [416, 155, 0.15],
      ] as const) {
        ctx.save();
        ctx.translate(lx, ly);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, 24, 58, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }
      // Signature Crimson Ribbon & Typography
      ctx.fillStyle = "#E11D2E";
      ctx.beginPath();
      ctx.roundRect(76, 68, 360, 74, 18);
      ctx.fill();
      ctx.strokeStyle = "#FACC15";
      ctx.lineWidth = 6;
      ctx.stroke();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 38px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("BIDA ANG SAYA!", 256, 106);
      ctx.fillStyle = "#B91C1C";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("CHICKENJOY · SPAGHETTI · OJT FEAST", 256, 186);
      ctx.fillStyle = "#D97706";
      ctx.font = "700 14px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("FLAGSHIP ISLAND BRANCH · EST. 486H", 256, 218);
    },
    { anisotropy },
  );
}

export function createSevenCliqqTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    256,
    384,
    (ctx) => {
      ctx.fillStyle = "#F8FAFC";
      ctx.fillRect(0, 0, 256, 384);
      ctx.fillStyle = "#008163";
      ctx.fillRect(0, 0, 256, 68);
      ctx.fillStyle = "#F97316";
      ctx.fillRect(0, 68, 256, 8);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 24px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("CLiQQ KIOSK", 128, 28);
      ctx.font = "700 12px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("24/7 BILLS · LOAD · E-WALLET", 128, 52);

      const tiles: ReadonlyArray<[string, string, number, number]> = [
        ["E-LOAD", "#F97316", 16, 94],
        ["GCASH", "#0EA5E9", 136, 94],
        ["BILLS PAY", "#008163", 16, 206],
        ["CLiQQ SHOP", "#EE2526", 136, 206],
      ];
      for (const [label, col, x, y] of tiles) {
        ctx.fillStyle = "#FFFFFF";
        ctx.beginPath();
        ctx.roundRect(x, y, 104, 96, 10);
        ctx.fill();
        ctx.strokeStyle = col;
        ctx.lineWidth = 3;
        ctx.stroke();
        ctx.fillStyle = col;
        ctx.beginPath();
        ctx.arc(x + 52, y + 36, 18, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#1E293B";
        ctx.font = "800 13px ui-sans-serif, system-ui, sans-serif";
        ctx.fillText(label, x + 52, y + 76);
      }

      ctx.fillStyle = "#008163";
      ctx.beginPath();
      ctx.roundRect(22, 326, 212, 40, 10);
      ctx.fill();
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 15px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.fillText("PRINT SLIP & PAY", 128, 347);
    },
    { anisotropy },
  );
}

export function createSevenChillerTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    256,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 0, 256);
      grad.addColorStop(0, "#E0F7FF");
      grad.addColorStop(1, "#BAE6FD");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 256);
      ctx.fillStyle = "#008163";
      ctx.fillRect(0, 0, 512, 34);
      ctx.fillStyle = "#FFFFFF";
      ctx.font = "900 18px ui-monospace, SFMono-Regular, monospace";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("ICE COLD BEVERAGES · 2°C CHILLER", 256, 18);
      const colors = ["#EF4444", "#0EA5E9", "#22C55E", "#F97316", "#FACC15", "#8B5CF6"];
      for (let row = 0; row < 4; row += 1) {
        const shelfY = 82 + row * 48;
        ctx.fillStyle = "#334155";
        ctx.fillRect(8, shelfY, 496, 5);
        for (let b = 0; b < 18; b += 1) {
          ctx.fillStyle = colors[(row * 5 + b) % colors.length]!;
          ctx.beginPath();
          ctx.roundRect(14 + b * 27, shelfY - 34, 18, 33, 4);
          ctx.fill();
          ctx.fillStyle = "rgba(255,255,255,0.4)";
          ctx.fillRect(17 + b * 27, shelfY - 30, 4, 24);
        }
      }
      // Subtle vertical glass door mullions
      ctx.fillStyle = "rgba(15, 23, 42, 0.45)";
      for (let m = 1; m < 4; m += 1) {
        ctx.fillRect(m * 128 - 3, 34, 6, 222);
      }
    },
    { anisotropy },
  );
}

export function createSevenSlurpeeSignTexture(
  three: typeof THREE,
  anisotropy = 4,
): THREE.CanvasTexture {
  return makeCanvasTexture(
    three,
    512,
    160,
    (ctx) => {
      const grad = ctx.createLinearGradient(0, 0, 512, 160);
      grad.addColorStop(0, "#0F172A");
      grad.addColorStop(1, "#0C4A6E");
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 512, 160);
      ctx.fillStyle = "#F97316";
      ctx.fillRect(0, 0, 512, 10);
      ctx.fillStyle = "#008163";
      ctx.fillRect(0, 10, 512, 10);
      ctx.fillStyle = "#EE2526";
      ctx.fillRect(0, 20, 512, 10);
      ctx.fillStyle = "#38BDF8";
      ctx.font = "900 44px ui-rounded, ui-sans-serif, system-ui, sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("SLURPEE & BIG GULP", 256, 82);
      ctx.fillStyle = "#FDE047";
      ctx.font = "800 18px ui-monospace, SFMono-Regular, monospace";
      ctx.fillText("BLUE RASPBERRY · CHERRY · GREEN APPLE", 256, 130);
    },
    { anisotropy },
  );
}

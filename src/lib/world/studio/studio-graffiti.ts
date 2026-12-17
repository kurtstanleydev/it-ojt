import type * as THREE from "three";
import { OFFICE_LEFT, OFFICE_RIGHT } from "@/lib/world/layout/layout-anchors";
import { SCALE_3D, to3dX, type RoomGeometryBounds } from "@/lib/world/studio/room-types";
import { makeCanvasTexture } from "@/lib/world/three-textures";

function drawSprayDrips(
  ctx: CanvasRenderingContext2D,
  color: string,
  xs: readonly number[],
  yStart: number,
  alpha = 0.82,
) {
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = color;
  for (let i = 0; i < xs.length; i += 1) {
    const x = xs[i]!;
    const h = 10 + ((i * 19 + 7) % 26);
    ctx.fillRect(x, yStart, 2.2, h);
    ctx.beginPath();
    ctx.arc(x + 1.1, yStart + h, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function drawOversprayHalo(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  rgbaInner: string,
) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const grad = ctx.createRadialGradient(0, 0, rx * 0.12, 0, 0, rx);
  grad.addColorStop(0, rgbaInner);
  grad.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = grad;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Authentic weathered Metro Manila concrete pader mural painted flush onto the West exterior wall:
 * - Monsoon grime, faded buff-paint patches & spray mist
 * - Direct concrete Barangay stencil ("BAWAL UMIHI DITO · MULTA ₱500") with stencil bleed
 * - 2-color Manila Throw-Up ("PADAYON") with 3D drop shadow, Baybayin tag & organic spray drips
 * - Weathered Malabanan wall stencil & hand-scrawled OJT neighborhood tags
 */
function makeStudioWestGraffitiTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 1024, 288, (ctx) => {
    ctx.clearRect(0, 0, 1024, 288);

    // 1. Tropical concrete grime, monsoon damp streaks & faded old paint-over "buff" patches
    for (let i = 0; i < 85; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(30,41,59,0.065)" : "rgba(108,99,88,0.075)";
      ctx.beginPath();
      ctx.arc((i * 89) % 1024, 185 + ((i * 37) % 98), 4 + (i % 10), 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(180, 173, 160, 0.14)";
    ctx.fillRect(310, 44, 240, 128);
    ctx.fillRect(680, 118, 220, 96);

    // 2. LEFT: Authentic direct-on-concrete Barangay Stencil (no sterile UI frame!)
    drawOversprayHalo(ctx, 168, 92, 138, 62, "rgba(153, 27, 27, 0.14)");
    ctx.save();
    ctx.translate(38, 72);
    ctx.rotate(-0.022);
    ctx.globalAlpha = 0.88;
    ctx.fillStyle = "#991B1B";
    ctx.font = "900 32px Impact, 'Arial Black', sans-serif";
    ctx.fillText("BAWAL UMIHI DITO", 0, 0, 268);
    ctx.fillStyle = "#18181B";
    ctx.font = "800 17px ui-monospace, monospace";
    ctx.fillText("MULTA ₱500 · BRGY. ORD. 04", 4, 28, 260);
    // Thin stencil bridge breaks across lettering
    ctx.globalCompositeOperation = "destination-out";
    ctx.fillRect(64, -26, 3, 30);
    ctx.fillRect(156, -26, 3, 30);
    ctx.fillRect(218, -26, 3, 30);
    ctx.restore();
    drawSprayDrips(ctx, "#991B1B", [54, 122, 198, 262], 74, 0.72);

    // Raw spray-painted street tag & Baybayin accent ("Padayon" / street handstyle)
    ctx.save();
    ctx.translate(54, 206);
    ctx.rotate(-0.06);
    ctx.globalAlpha = 0.86;
    ctx.font = "900 34px Georgia, serif";
    ctx.lineWidth = 5;
    ctx.strokeStyle = "#18181B";
    ctx.strokeText("MNL · 02", 0, 0, 180);
    ctx.fillStyle = "#F59E0B";
    ctx.fillText("MNL · 02", 0, 0, 180);
    ctx.font = "700 18px ui-monospace, monospace";
    ctx.fillStyle = "#1E293B";
    ctx.fillText("INGAT SA BYAHE!", 12, 30, 190);
    ctx.restore();
    drawSprayDrips(ctx, "#18181B", [78, 148, 196], 208, 0.7);

    // 3. CENTER: Authentic 2-Hit Manila Throw-Up ("PADAYON") with 3D block shadow & overspray!
    drawOversprayHalo(ctx, 515, 118, 185, 74, "rgba(249, 115, 22, 0.16)");
    ctx.save();
    ctx.translate(342, 134);
    ctx.rotate(-0.035);
    ctx.font = "900 72px Impact, 'Arial Black', sans-serif";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    // Deep extruded block shadow
    ctx.fillStyle = "rgba(15, 23, 42, 0.9)";
    ctx.fillText("PADAYON", 9, 9, 340);
    ctx.fillText("PADAYON", 5, 5, 340);
    // High-contrast Manila safety-orange to sun-yellow spray fill
    const throwGrad = ctx.createLinearGradient(0, -56, 0, 12);
    throwGrad.addColorStop(0, "#FEF08A");
    throwGrad.addColorStop(0.5, "#FB923C");
    throwGrad.addColorStop(1, "#EA580C");
    ctx.lineWidth = 10;
    ctx.strokeStyle = "#0F172A";
    ctx.strokeText("PADAYON", 0, 0, 340);
    ctx.fillStyle = throwGrad;
    ctx.fillText("PADAYON", 0, 0, 340);
    // Subtle white spray-can shine line
    ctx.globalAlpha = 0.55;
    ctx.strokeStyle = "#FFFBEB";
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.moveTo(14, -42);
    ctx.lineTo(132, -44);
    ctx.moveTo(176, -42);
    ctx.lineTo(298, -40);
    ctx.stroke();
    ctx.restore();
    drawSprayDrips(ctx, "#EA580C", [366, 434, 520, 616], 136, 0.78);

    // Neighborhood chalk & marker scribbles under the throw-up
    ctx.save();
    ctx.translate(382, 198);
    ctx.rotate(0.025);
    ctx.globalAlpha = 0.82;
    ctx.font = "800 20px ui-sans-serif, sans-serif";
    ctx.fillStyle = "#18181B";
    ctx.fillText("OJT BARKADA · 486 HRS", 0, 0, 260);
    ctx.font = "700 17px ui-monospace, monospace";
    ctx.fillStyle = "#9F1239";
    ctx.fillText("JUNJUN + NENE '26", 28, 28, 220);
    ctx.restore();

    // 4. RIGHT: Faded direct-paint "MALABANAN" stencil + peeling wheatpaste notice
    ctx.save();
    ctx.translate(718, 66);
    ctx.rotate(0.02);
    ctx.globalAlpha = 0.85;
    ctx.fillStyle = "#1E3A8A";
    ctx.font = "900 28px Impact, 'Arial Black', sans-serif";
    ctx.fillText("MALABANAN 24/7", 0, 0, 260);
    ctx.fillStyle = "#991B1B";
    ctx.font = "800 16px ui-monospace, monospace";
    ctx.fillText("SIPHONING · 0917-542-8819", 2, 24, 260);
    ctx.restore();
    drawSprayDrips(ctx, "#1E3A8A", [734, 838, 934], 72, 0.65);

    ctx.save();
    ctx.translate(724, 168);
    ctx.rotate(-0.028);
    ctx.globalAlpha = 0.84;
    ctx.font = "900 25px Impact, 'Arial Black', sans-serif";
    ctx.fillStyle = "#18181B";
    ctx.fillText("BAWAL MAGTAPON DITO", 0, 0, 268);
    ctx.fillStyle = "#991B1B";
    ctx.font = "800 15px ui-monospace, monospace";
    ctx.fillText("PANATILIHING MALINIS ANG PALIGID", 4, 24, 264);
    ctx.restore();
  }, { anisotropy });
}

/** Secondary North exterior wall weathered stencil decal ("BAWAL UMIHI · NO PARKING" + Manila throw-up tag). */
function makeStudioNorthGraffitiTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 512, 224, (ctx) => {
    ctx.clearRect(0, 0, 512, 224);
    drawOversprayHalo(ctx, 180, 68, 145, 52, "rgba(153, 27, 27, 0.14)");
    ctx.save();
    ctx.translate(28, 62);
    ctx.rotate(-0.022);
    ctx.globalAlpha = 0.86;
    ctx.fillStyle = "#991B1B";
    ctx.font = "900 34px Impact, 'Arial Black', sans-serif";
    ctx.fillText("BAWAL UMIHI DITO", 0, 0, 320);
    ctx.fillStyle = "#18181B";
    ctx.font = "800 19px ui-monospace, monospace";
    ctx.fillText("NO PARKING · BAWAL MAGDIKIT", 4, 32, 330);
    ctx.restore();
    drawSprayDrips(ctx, "#991B1B", [48, 134, 244], 66, 0.72);

    // Compact 2-color Manila bubble tag
    ctx.save();
    ctx.translate(274, 174);
    ctx.rotate(0.05);
    ctx.globalAlpha = 0.9;
    ctx.font = "900 44px Impact, 'Arial Black', sans-serif";
    ctx.lineJoin = "round";
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#0F172A";
    ctx.strokeText("MAYNILA", 0, 0, 200);
    ctx.fillStyle = "#FDE047";
    ctx.fillText("MAYNILA", 0, 0, 200);
    ctx.restore();
    drawSprayDrips(ctx, "#0F172A", [296, 368, 434], 176, 0.65);
  }, { anisotropy });
}

/** Mounts weathered Pinoy street graffiti decals onto the Studio's blank West & North exterior walls (2 draw calls). */
export function addStudioExteriorGraffiti(
  three: typeof THREE,
  parent: THREE.Object3D,
  bounds: RoomGeometryBounds,
  anisotropy: number,
): void {
  const { officeD, centerZ, northZ, westX, wallH, fY } = bounds;

  // 1. Huge West Exterior Stucco Wall (exact wall facing West `-X` outside the OJT Studio!)
  const westMat = new three.MeshLambertMaterial({
    map: makeStudioWestGraffitiTex(three, anisotropy),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const westMural = new three.Mesh(
    new three.PlaneGeometry(officeD - 0.6, wallH - 0.36),
    westMat,
  );
  westMural.rotation.y = -Math.PI / 2;
  westMural.position.set(westX - 0.335, fY + wallH * 0.5 + 0.04, centerZ);
  parent.add(westMural);

  // 2. North Exterior Server-Room Pillar facing North `-Z` (pillars[3]: OFFICE_LEFT + 836 .. OFFICE_RIGHT)
  const northPillarX1 = OFFICE_LEFT + 836;
  const northPillarW = (OFFICE_RIGHT - northPillarX1) * SCALE_3D;
  const northMat = new three.MeshLambertMaterial({
    map: makeStudioNorthGraffitiTex(three, anisotropy),
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
  });
  const northStencil = new three.Mesh(
    new three.PlaneGeometry(Math.min(4.2, northPillarW - 0.35), 1.85),
    northMat,
  );
  northStencil.rotation.y = Math.PI;
  northStencil.position.set(
    to3dX((northPillarX1 + OFFICE_RIGHT) * 0.5),
    fY + 1.92,
    northZ - 0.378,
  );
  parent.add(northStencil);
}

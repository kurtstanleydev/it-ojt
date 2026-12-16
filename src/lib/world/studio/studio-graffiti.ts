import type * as THREE from "three";
import { OFFICE_LEFT, OFFICE_RIGHT } from "@/lib/world/layout/layout-anchors";
import { SCALE_3D, to3dX, type RoomGeometryBounds } from "@/lib/world/studio/room-types";
import { makeCanvasTexture } from "@/lib/world/three-textures";

function drawPaintDrips(
  ctx: CanvasRenderingContext2D,
  color: string,
  xs: readonly number[],
  yStart: number,
) {
  ctx.fillStyle = color;
  for (let i = 0; i < xs.length; i += 1) {
    const x = xs[i]!;
    const h = 10 + ((i * 19 + 7) % 24);
    ctx.fillRect(x, yStart, 3, h);
    ctx.beginPath();
    ctx.arc(x + 1.5, yStart + h, 2.2, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** High-resolution Pinoy pader graffiti mural painted flush onto the blank West exterior wall of OJT Studio. */
function makeStudioWestGraffitiTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 1024, 288, (ctx) => {
    ctx.clearRect(0, 0, 1024, 288);

    // Subtle weathered mortar / bottom sidewalk splatter
    for (let i = 0; i < 65; i += 1) {
      ctx.fillStyle = i % 3 === 0 ? "rgba(30,41,59,0.08)" : "rgba(120,113,108,0.09)";
      ctx.beginPath();
      ctx.arc((i * 89) % 1024, 210 + ((i * 37) % 72), 4 + (i % 9), 0, Math.PI * 2);
      ctx.fill();
    }

    // 1. LEFT SECTION: Classic Pinoy Barangay Stencil "BAWAL UMIHI DITO" + cheeky spray-paint "TITE" vandalism!
    ctx.save();
    ctx.translate(34, 48);
    ctx.rotate(-0.02);
    ctx.fillStyle = "rgba(15,23,42,0.88)";
    ctx.fillRect(-8, -8, 304, 114);
    ctx.strokeStyle = "#F8FAFC";
    ctx.lineWidth = 4;
    ctx.strokeRect(-4, -4, 296, 106);
    ctx.fillStyle = "#DC2626";
    ctx.fillRect(2, 2, 284, 54);
    ctx.fillStyle = "#FFFFFF";
    ctx.font = "900 28px Impact, ui-sans-serif, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BAWAL UMIHI DITO!", 144, 39, 272);
    ctx.fillStyle = "#FDE047";
    ctx.font = "800 16px ui-monospace, monospace";
    ctx.fillText("MULTA ₱500 · MAY CCTV (CHAROT)", 144, 80, 276);
    ctx.textAlign = "left";
    ctx.restore();
    drawPaintDrips(ctx, "#DC2626", [44, 96, 178, 254, 304], 102);

    // Cheeky neighborhood spray-paint vandalism right beside & under the sign!
    ctx.save();
    ctx.translate(96, 212);
    ctx.rotate(-0.08);
    ctx.font = "900 54px 'Comic Sans MS', cursive, sans-serif";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = 7;
    ctx.strokeStyle = "#111827";
    ctx.strokeText("TITE", 0, 0, 170);
    ctx.fillStyle = "#F8FAFC";
    ctx.fillText("TITE", 0, 0, 170);
    // Little crooked arrow pointing at the warning sign
    ctx.strokeStyle = "#F43F5E";
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(138, -22);
    ctx.quadraticCurveTo(176, -42, 198, -74);
    ctx.lineTo(186, -68);
    ctx.moveTo(198, -74);
    ctx.lineTo(202, -59);
    ctx.stroke();
    ctx.restore();
    drawPaintDrips(ctx, "#111827", [112, 165, 206], 210);

    // 2. CENTER SECTION: Layered Street Throw-Up "OJT ISLAND" + Pinoy Chalk Scribbles
    ctx.save();
    ctx.translate(362, 114);
    ctx.rotate(-0.04);
    ctx.font = "900 62px Impact, ui-sans-serif, sans-serif";
    ctx.lineJoin = "round";
    ctx.miterLimit = 2;
    ctx.lineWidth = 11;
    ctx.strokeStyle = "#0F172A";
    ctx.strokeText("OJT ISLAND", 4, 4, 310);
    const tagGrad = ctx.createLinearGradient(0, -48, 0, 12);
    tagGrad.addColorStop(0, "#38BDF8");
    tagGrad.addColorStop(0.55, "#FACC15");
    tagGrad.addColorStop(1, "#FB7185");
    ctx.fillStyle = tagGrad;
    ctx.fillText("OJT ISLAND", 0, 0, 310);
    ctx.restore();
    drawPaintDrips(ctx, "#38BDF8", [386, 444, 518, 608], 122);

    ctx.save();
    ctx.translate(384, 178);
    ctx.rotate(0.03);
    ctx.font = "800 24px ui-sans-serif, sans-serif";
    ctx.fillStyle = "#1E293B";
    ctx.fillText("SANA ALL 486 HRS!", 2, 2, 240);
    ctx.fillStyle = "#16A34A";
    ctx.fillText("SANA ALL 486 HRS!", 0, 0, 240);
    ctx.font = "700 20px 'Comic Sans MS', cursive, sans-serif";
    ctx.fillStyle = "#E11D48";
    ctx.fillText("JUNJUN ♥ NENE 4EVER", 16, 42, 250);
    ctx.restore();

    // 3. RIGHT SECTION: Classic Pinoy Wall Stencils ("POSO NEGRO", "BAWAL MAGTAPON", "MAG-LOG KA NA PRE")
    ctx.save();
    ctx.translate(706, 56);
    ctx.rotate(0.025);
    ctx.fillStyle = "#FEF08A";
    ctx.fillRect(0, 0, 276, 62);
    ctx.strokeStyle = "#111827";
    ctx.lineWidth = 4;
    ctx.strokeRect(0, 0, 276, 62);
    ctx.fillStyle = "#111827";
    ctx.font = "900 24px Impact, ui-sans-serif, sans-serif";
    ctx.fillText("POSO NEGRO 24/7", 14, 30, 248);
    ctx.font = "800 15px ui-monospace, monospace";
    ctx.fillStyle = "#DC2626";
    ctx.fillText("SIPHONING · 0917-OJT-TUBO", 14, 51, 248);
    ctx.restore();

    ctx.save();
    ctx.translate(716, 166);
    ctx.rotate(-0.03);
    ctx.font = "900 26px Impact, ui-sans-serif, sans-serif";
    ctx.fillStyle = "#111827";
    ctx.fillText("BAWAL MAGTAPON DITO", 0, 0, 274);
    ctx.fillStyle = "#B91C1C";
    ctx.font = "800 18px ui-sans-serif, sans-serif";
    ctx.fillText("ASONG ULOL • WAG PASAWAY", 6, 26, 268);
    ctx.fillStyle = "#1D4ED8";
    ctx.font = "800 20px 'Comic Sans MS', cursive, sans-serif";
    ctx.fillText('"MAG-LOG KA NA PRE"', 22, 68, 250);
    ctx.restore();
    drawPaintDrips(ctx, "#111827", [734, 830, 922], 200);
  }, { anisotropy });
}

/** Secondary North exterior wall stencil decal ("BAWAL UMIHI DITO", "BAWAL MAGDIKIT", cheeky "TITE"). */
function makeStudioNorthGraffitiTex(three: typeof THREE, anisotropy: number) {
  return makeCanvasTexture(three, 512, 224, (ctx) => {
    ctx.clearRect(0, 0, 512, 224);
    ctx.save();
    ctx.translate(28, 52);
    ctx.rotate(-0.025);
    ctx.fillStyle = "#DC2626";
    ctx.font = "900 36px Impact, ui-sans-serif, sans-serif";
    ctx.fillText("BAWAL UMIHI DITO", 0, 0, 320);
    ctx.fillStyle = "#111827";
    ctx.font = "800 22px Impact, ui-sans-serif, sans-serif";
    ctx.fillText("NO PARKING · BAWAL MAGDIKIT", 4, 34, 330);
    ctx.restore();
    drawPaintDrips(ctx, "#DC2626", [48, 134, 244], 58);

    ctx.save();
    ctx.translate(310, 168);
    ctx.rotate(0.08);
    ctx.font = "900 48px 'Comic Sans MS', cursive, sans-serif";
    ctx.lineWidth = 6;
    ctx.strokeStyle = "#0F172A";
    ctx.strokeText("TITE", 0, 0, 160);
    ctx.fillStyle = "#FACC15";
    ctx.fillText("TITE", 0, 0, 160);
    ctx.restore();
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

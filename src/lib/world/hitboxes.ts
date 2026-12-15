export interface WorldAabbHitbox {
  readonly kind: "aabb";
  readonly minX: number;
  readonly minY: number;
  readonly maxX: number;
  readonly maxY: number;
}

export interface WorldCircleHitbox {
  readonly kind: "circle";
  readonly x: number;
  readonly y: number;
  readonly r: number;
}

export type WorldHitbox = WorldAabbHitbox | WorldCircleHitbox;

export interface WorldBounds2D {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
}

export function aabbFromRect(x: number, y: number, w: number, h: number): WorldAabbHitbox {
  return { kind: "aabb", minX: x, minY: y, maxX: x + w, maxY: y + h };
}

export function aabbFromCenter(cx: number, cy: number, w: number, h: number): WorldAabbHitbox {
  return {
    kind: "aabb",
    minX: cx - w * 0.5,
    minY: cy - h * 0.5,
    maxX: cx + w * 0.5,
    maxY: cy + h * 0.5,
  };
}

export function circleHitbox(x: number, y: number, r: number): WorldCircleHitbox {
  return { kind: "circle", x, y, r };
}

export function circleIntersectsHitbox(
  cx: number,
  cy: number,
  r: number,
  hb: WorldHitbox,
): boolean {
  if (hb.kind === "circle") {
    const dx = cx - hb.x;
    const dy = cy - hb.y;
    const rr = r + hb.r;
    return dx * dx + dy * dy < rr * rr;
  }
  const closestX = Math.max(hb.minX, Math.min(cx, hb.maxX));
  const closestY = Math.max(hb.minY, Math.min(cy, hb.maxY));
  const dx = cx - closestX;
  const dy = cy - closestY;
  return dx * dx + dy * dy < r * r;
}

function pushCircleOutOfHitbox(
  pos: { x: number; y: number },
  r: number,
  hb: WorldHitbox,
): boolean {
  if (hb.kind === "circle") {
    const dx = pos.x - hb.x;
    const dy = pos.y - hb.y;
    const minDist = r + hb.r;
    const distSq = dx * dx + dy * dy;
    if (distSq >= minDist * minDist) return false;
    if (distSq < 1e-8) {
      pos.y += minDist;
      return true;
    }
    const dist = Math.sqrt(distSq);
    const push = minDist - dist;
    pos.x += (dx / dist) * push;
    pos.y += (dy / dist) * push;
    return true;
  }

  const closestX = Math.max(hb.minX, Math.min(pos.x, hb.maxX));
  const closestY = Math.max(hb.minY, Math.min(pos.y, hb.maxY));
  const dx = pos.x - closestX;
  const dy = pos.y - closestY;
  const distSq = dx * dx + dy * dy;

  if (distSq >= r * r) return false;

  if (distSq > 1e-8) {
    const dist = Math.sqrt(distSq);
    const push = r - dist;
    pos.x += (dx / dist) * push;
    pos.y += (dy / dist) * push;
    return true;
  }

  // Circle center is inside the AABB — eject cleanly along the shallowest axis.
  const penLeft = pos.x - hb.minX;
  const penRight = hb.maxX - pos.x;
  const penTop = pos.y - hb.minY;
  const penBottom = hb.maxY - pos.y;
  const minPen = Math.min(penLeft, penRight, penTop, penBottom);

  if (minPen === penLeft) pos.x = hb.minX - r;
  else if (minPen === penRight) pos.x = hb.maxX + r;
  else if (minPen === penTop) pos.y = hb.minY - r;
  else pos.y = hb.maxY + r;
  return true;
}

/**
 * Flat uniform spatial hash grid for O(1) collision broadphase with zero per-frame allocations.
 * Uses an incrementing stamp array instead of Set allocations to keep GC pressure at 0.
 */
export class SpatialHitboxGrid {
  readonly hitboxes: readonly WorldHitbox[];
  private readonly minX: number;
  private readonly minY: number;
  private readonly invCellSize: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly buckets: number[][];
  private readonly visitedStamp: Uint32Array;
  private stamp = 0;

  constructor(
    hitboxes: readonly WorldHitbox[],
    bounds: WorldBounds2D,
    cellSize: number,
  ) {
    this.hitboxes = hitboxes;
    this.minX = bounds.minX;
    this.minY = bounds.minY;
    this.invCellSize = 1 / Math.max(0.25, cellSize);
    this.cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) * this.invCellSize));
    this.rows = Math.max(1, Math.ceil((bounds.maxY - bounds.minY) * this.invCellSize));
    this.buckets = Array.from({ length: this.cols * this.rows }, () => []);
    this.visitedStamp = new Uint32Array(hitboxes.length);

    for (let i = 0; i < hitboxes.length; i += 1) {
      const hb = hitboxes[i]!;
      const hMinX = hb.kind === "circle" ? hb.x - hb.r : hb.minX;
      const hMaxX = hb.kind === "circle" ? hb.x + hb.r : hb.maxX;
      const hMinY = hb.kind === "circle" ? hb.y - hb.r : hb.minY;
      const hMaxY = hb.kind === "circle" ? hb.y + hb.r : hb.maxY;

      const c0 = this.clampCol(Math.floor((hMinX - this.minX) * this.invCellSize));
      const c1 = this.clampCol(Math.floor((hMaxX - this.minX) * this.invCellSize));
      const r0 = this.clampRow(Math.floor((hMinY - this.minY) * this.invCellSize));
      const r1 = this.clampRow(Math.floor((hMaxY - this.minY) * this.invCellSize));

      for (let r = r0; r <= r1; r += 1) {
        const rowOffset = r * this.cols;
        for (let c = c0; c <= c1; c += 1) {
          this.buckets[rowOffset + c]!.push(i);
        }
      }
    }
  }

  private clampCol(c: number): number {
    return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c;
  }

  private clampRow(r: number): number {
    return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r;
  }

  private nextStamp(): number {
    this.stamp += 1;
    if (this.stamp >= 0xfffffff0) {
      this.visitedStamp.fill(0);
      this.stamp = 1;
    }
    return this.stamp;
  }

  /** Fast O(1) overlap test for a circle against nearby hitboxes. */
  overlapsCircle(cx: number, cy: number, r: number): boolean {
    const stamp = this.nextStamp();
    const c0 = this.clampCol(Math.floor((cx - r - this.minX) * this.invCellSize));
    const c1 = this.clampCol(Math.floor((cx + r - this.minX) * this.invCellSize));
    const r0 = this.clampRow(Math.floor((cy - r - this.minY) * this.invCellSize));
    const r1 = this.clampRow(Math.floor((cy + r - this.minY) * this.invCellSize));

    for (let row = r0; row <= r1; row += 1) {
      const rowOffset = row * this.cols;
      for (let col = c0; col <= c1; col += 1) {
        const bucket = this.buckets[rowOffset + col]!;
        for (let k = 0; k < bucket.length; k += 1) {
          const idx = bucket[k]!;
          if (this.visitedStamp[idx] === stamp) continue;
          this.visitedStamp[idx] = stamp;
          if (circleIntersectsHitbox(cx, cy, r, this.hitboxes[idx]!)) {
            return true;
          }
        }
      }
    }
    return false;
  }

  /**
   * Zero-allocation variant writing directly into a caller-supplied `{ x, y }` scratch object.
   * Sub-stepped continuous wall-sliding + curved-circle deflection + iterative depenetration.
   */
  resolveCircleMoveInto(
    out: { x: number; y: number },
    x: number,
    y: number,
    dx: number,
    dy: number,
    radius: number,
    bounds: WorldBounds2D,
    iterations = 3,
  ): { x: number; y: number } {
    out.x = x;
    out.y = y;
    const moveDist = Math.hypot(dx, dy);
    const maxStep = Math.max(0.05, radius * 0.45);
    const steps = Math.max(1, Math.min(16, Math.ceil(moveDist / maxStep)));
    const stepDx = dx / steps;
    const stepDy = dy / steps;
    let collided = false;

    for (let s = 0; s < steps; s += 1) {
      out.x = Math.max(bounds.minX, Math.min(bounds.maxX, out.x + stepDx));
      out.y = Math.max(bounds.minY, Math.min(bounds.maxY, out.y + stepDy));

      for (let iter = 0; iter < iterations; iter += 1) {
        let moved = false;
        const stamp = this.nextStamp();
        const pad = radius + 0.01;
        const c0 = this.clampCol(Math.floor((out.x - pad - this.minX) * this.invCellSize));
        const c1 = this.clampCol(Math.floor((out.x + pad - this.minX) * this.invCellSize));
        const r0 = this.clampRow(Math.floor((out.y - pad - this.minY) * this.invCellSize));
        const r1 = this.clampRow(Math.floor((out.y + pad - this.minY) * this.invCellSize));

        for (let row = r0; row <= r1; row += 1) {
          const rowOffset = row * this.cols;
          for (let col = c0; col <= c1; col += 1) {
            const bucket = this.buckets[rowOffset + col]!;
            for (let k = 0; k < bucket.length; k += 1) {
              const idx = bucket[k]!;
              if (this.visitedStamp[idx] === stamp) continue;
              this.visitedStamp[idx] = stamp;
              if (pushCircleOutOfHitbox(out, radius, this.hitboxes[idx]!)) {
                moved = true;
                collided = true;
              }
            }
          }
        }

        out.x = Math.max(bounds.minX, Math.min(bounds.maxX, out.x));
        out.y = Math.max(bounds.minY, Math.min(bounds.maxY, out.y));
        if (!moved) break;
      }
    }

    if (!collided && steps > 1) {
      out.x = Math.max(bounds.minX, Math.min(bounds.maxX, x + dx));
      out.y = Math.max(bounds.minY, Math.min(bounds.maxY, y + dy));
    }
    return out;
  }

  /**
   * Sub-stepped continuous wall-sliding + curved-circle deflection + iterative depenetration.
   */
  resolveCircleMove(
    x: number,
    y: number,
    dx: number,
    dy: number,
    radius: number,
    bounds: WorldBounds2D,
    iterations = 3,
  ): { x: number; y: number } {
    return this.resolveCircleMoveInto({ x, y }, x, y, dx, dy, radius, bounds, iterations);
  }
}

/** Direct sub-stepped solver helper for ad-hoc hitbox arrays (used by tests & small interiors). */
export function resolveCircleHitboxes(
  x: number,
  y: number,
  dx: number,
  dy: number,
  radius: number,
  hitboxes: readonly WorldHitbox[],
  bounds: WorldBounds2D,
  iterations = 3,
): { x: number; y: number } {
  const pos = { x, y };
  const moveDist = Math.hypot(dx, dy);
  const maxStep = Math.max(0.05, radius * 0.45);
  const steps = Math.max(1, Math.min(16, Math.ceil(moveDist / maxStep)));
  const stepDx = dx / steps;
  const stepDy = dy / steps;
  let collided = false;

  for (let s = 0; s < steps; s += 1) {
    pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, pos.x + stepDx));
    pos.y = Math.max(bounds.minY, Math.min(bounds.maxY, pos.y + stepDy));

    for (let iter = 0; iter < iterations; iter += 1) {
      let moved = false;
      for (let i = 0; i < hitboxes.length; i += 1) {
        if (pushCircleOutOfHitbox(pos, radius, hitboxes[i]!)) {
          moved = true;
          collided = true;
        }
      }
      pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, pos.x));
      pos.y = Math.max(bounds.minY, Math.min(bounds.maxY, pos.y));
      if (!moved) break;
    }
  }

  if (!collided && steps > 1) {
    pos.x = Math.max(bounds.minX, Math.min(bounds.maxX, x + dx));
    pos.y = Math.max(bounds.minY, Math.min(bounds.maxY, y + dy));
  }
  return pos;
}

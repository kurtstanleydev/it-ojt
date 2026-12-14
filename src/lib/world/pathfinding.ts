import type { SpatialHitboxGrid, WorldBounds2D } from "@/lib/world/hitboxes";

export interface PathPoint2D {
  readonly x: number;
  readonly y: number;
}

const SQRT2 = Math.SQRT2;
const DIRS: ReadonlyArray<readonly [number, number, number]> = [
  [1, 0, 1],
  [-1, 0, 1],
  [0, 1, 1],
  [0, -1, 1],
  [1, 1, SQRT2],
  [-1, 1, SQRT2],
  [1, -1, SQRT2],
  [-1, -1, SQRT2],
];

/**
 * High-throughput, zero-GC 8-directional Octile A* pathfinder with:
 * - Baked compact binary navgrid + soft wall-clearance cost (natural corridor centering)
 * - Diagonal corner-cutting prevention (never clips doorways, desks, or building corners)
 * - Direct line-of-sight fast path + greedy string-pulling smoothing
 * - Nearest-walkable spiral snap when clicking inside an obstacle/building roof
 */
export class WorldPathfinder {
  private readonly grid: SpatialHitboxGrid;
  private readonly bounds: WorldBounds2D;
  private readonly cellSize: number;
  private readonly agentRadius: number;
  private readonly losMargin: number;
  private readonly cols: number;
  private readonly rows: number;
  private readonly totalCells: number;
  // 0 = blocked, 1 = walkable wall-adjacent (gentle penalty), 2 = open walkable
  private readonly nav: Uint8Array;
  private readonly gScore: Float32Array;
  private readonly parent: Int32Array;
  private readonly visitedStamp: Uint32Array;
  private readonly closedStamp: Uint32Array;
  private readonly heapNodes: Int32Array;
  private readonly heapF: Float32Array;
  private readonly heapPos: Int32Array;
  private stamp = 0;

  constructor(
    grid: SpatialHitboxGrid,
    bounds: WorldBounds2D,
    cellSize: number,
    agentRadius: number,
  ) {
    this.grid = grid;
    this.bounds = bounds;
    this.cellSize = Math.max(0.15, cellSize);
    this.agentRadius = agentRadius;
    this.losMargin = this.cellSize * 0.06;
    this.cols = Math.max(1, Math.ceil((bounds.maxX - bounds.minX) / this.cellSize));
    this.rows = Math.max(1, Math.ceil((bounds.maxY - bounds.minY) / this.cellSize));
    this.totalCells = this.cols * this.rows;

    this.nav = new Uint8Array(this.totalCells);
    this.gScore = new Float32Array(this.totalCells);
    this.parent = new Int32Array(this.totalCells);
    this.visitedStamp = new Uint32Array(this.totalCells);
    this.closedStamp = new Uint32Array(this.totalCells);
    this.heapNodes = new Int32Array(this.totalCells);
    this.heapF = new Float32Array(this.totalCells);
    this.heapPos = new Int32Array(this.totalCells);

    this.bakeNavGrid();
  }

  private bakeNavGrid(): void {
    const { cols, rows, bounds, cellSize, agentRadius, grid, nav } = this;
    // Bake inflation strictly exceeds losMargin so adjacent A* cells never graze collider seams
    const bakeRadius = agentRadius + cellSize * 0.1;

    for (let r = 0; r < rows; r += 1) {
      const cy = bounds.minY + (r + 0.5) * cellSize;
      const rowOff = r * cols;
      if (cy < bounds.minY || cy > bounds.maxY) continue;
      for (let c = 0; c < cols; c += 1) {
        const cx = bounds.minX + (c + 0.5) * cellSize;
        if (cx < bounds.minX || cx > bounds.maxX) continue;
        nav[rowOff + c] = grid.overlapsCircle(cx, cy, bakeRadius) ? 0 : 2;
      }
    }

    // Soft clearance pass: cells immediately touching a blocked cell keep walkability
    // (preserving narrow aisles/doorways) with a small tie-breaker penalty so avatars
    // naturally walk down the center of corridors and avenues.
    for (let r = 0; r < rows; r += 1) {
      const rowOff = r * cols;
      for (let c = 0; c < cols; c += 1) {
        if (nav[rowOff + c] !== 2) continue;
        if (
          (c > 0 && nav[rowOff + c - 1] === 0) ||
          (c + 1 < cols && nav[rowOff + c + 1] === 0) ||
          (r > 0 && nav[rowOff - cols + c] === 0) ||
          (r + 1 < rows && nav[rowOff + cols + c] === 0)
        ) {
          nav[rowOff + c] = 1;
        }
      }
    }
  }

  private toCol(x: number): number {
    const c = Math.floor((x - this.bounds.minX) / this.cellSize);
    return c < 0 ? 0 : c >= this.cols ? this.cols - 1 : c;
  }

  private toRow(y: number): number {
    const r = Math.floor((y - this.bounds.minY) / this.cellSize);
    return r < 0 ? 0 : r >= this.rows ? this.rows - 1 : r;
  }

  private cellCenterX(col: number): number {
    return Math.max(
      this.bounds.minX,
      Math.min(this.bounds.maxX, this.bounds.minX + (col + 0.5) * this.cellSize),
    );
  }

  private cellCenterY(row: number): number {
    return Math.max(
      this.bounds.minY,
      Math.min(this.bounds.maxY, this.bounds.minY + (row + 0.5) * this.cellSize),
    );
  }

  private nextStamp(): number {
    this.stamp += 1;
    if (this.stamp >= 0xfffffff0) {
      this.visitedStamp.fill(0);
      this.closedStamp.fill(0);
      this.stamp = 1;
    }
    return this.stamp;
  }

  private findNearestWalkable(col: number, row: number, maxRing: number): number {
    const { cols, rows, nav } = this;
    const startIdx = row * cols + col;
    if (nav[startIdx]! > 0) return startIdx;

    let bestIdx = -1;
    let bestScore = Infinity;

    for (let ring = 1; ring <= maxRing; ring += 1) {
      const rMin = Math.max(0, row - ring);
      const rMax = Math.min(rows - 1, row + ring);
      const cMin = Math.max(0, col - ring);
      const cMax = Math.min(cols - 1, col + ring);

      for (let r = rMin; r <= rMax; r += 1) {
        const rowOff = r * cols;
        for (let c = cMin; c <= cMax; c += 1) {
          if (r !== row - ring && r !== row + ring && c !== col - ring && c !== col + ring) {
            continue;
          }
          const idx = rowOff + c;
          const cell = nav[idx]!;
          if (cell === 0) continue;
          const dr = r - row;
          const dc = c - col;
          // Prefer closer cells; gently prefer open cells over wall-hugging ones on ties
          const score = dr * dr + dc * dc + (cell === 1 ? 0.15 : 0);
          if (score < bestScore) {
            bestScore = score;
            bestIdx = idx;
          }
        }
      }
      if (bestIdx !== -1) return bestIdx;
    }
    return -1;
  }

  /** Tests whether an agent circle can travel straight from (x0,y0) to (x1,y1) cleanly. */
  hasClearLine(x0: number, y0: number, x1: number, y1: number): boolean {
    const dist = Math.hypot(x1 - x0, y1 - y0);
    const r = this.agentRadius + this.losMargin;
    if (dist <= 1e-4) return !this.grid.overlapsCircle(x1, y1, r);

    const step = Math.max(0.12, this.agentRadius * 0.45);
    const samples = Math.max(1, Math.ceil(dist / step));
    for (let i = 1; i <= samples; i += 1) {
      const t = i / samples;
      const sx = x0 + (x1 - x0) * t;
      const sy = y0 + (y1 - y0) * t;
      if (
        sx < this.bounds.minX ||
        sx > this.bounds.maxX ||
        sy < this.bounds.minY ||
        sy > this.bounds.maxY ||
        this.grid.overlapsCircle(sx, sy, r)
      ) {
        return false;
      }
    }
    return true;
  }

  /**
   * Computes a collision-free, string-pulled waypoint sequence from `(startX, startY)`
   * to `(rawGoalX, rawGoalY)`. Returns an empty array only if completely unreachable.
   */
  findPath(
    startX: number,
    startY: number,
    rawGoalX: number,
    rawGoalY: number,
  ): PathPoint2D[] {
    const { bounds, cols, rows, nav, gScore, parent, visitedStamp, closedStamp } = this;
    const clampedGoalX = Math.max(bounds.minX, Math.min(bounds.maxX, rawGoalX));
    const clampedGoalY = Math.max(bounds.minY, Math.min(bounds.maxY, rawGoalY));

    // Resolve final target point (snapping cleanly to nearest walkable edge if clicked on a building/pond)
    let goalX = clampedGoalX;
    let goalY = clampedGoalY;
    const rawGoalBlocked = this.grid.overlapsCircle(goalX, goalY, this.agentRadius + 0.01);
    const goalCellIdx = this.findNearestWalkable(
      this.toCol(goalX),
      this.toRow(goalY),
      14,
    );
    if (goalCellIdx === -1) return [];
    if (rawGoalBlocked) {
      goalX = this.cellCenterX(goalCellIdx % cols);
      goalY = this.cellCenterY(Math.floor(goalCellIdx / cols));
    }

    // Fast path (~0.02 ms): straight unobstructed line skips grid search completely!
    if (this.hasClearLine(startX, startY, goalX, goalY)) {
      return [{ x: goalX, y: goalY }];
    }

    const startCellIdx = this.findNearestWalkable(
      this.toCol(startX),
      this.toRow(startY),
      4,
    );
    if (startCellIdx === -1) return [{ x: goalX, y: goalY }];
    if (startCellIdx === goalCellIdx) return [{ x: goalX, y: goalY }];

    const goalC = goalCellIdx % cols;
    const goalR = Math.floor(goalCellIdx / cols);
    const stamp = this.nextStamp();

    // Binary min-heap operations over reusable typed arrays
    const { heapNodes, heapF, heapPos } = this;
    let heapSize = 0;

    const siftUp = (i: number) => {
      const node = heapNodes[i]!;
      const f = heapF[i]!;
      let cur = i;
      while (cur > 0) {
        const p = (cur - 1) >> 1;
        if (heapF[p]! <= f) break;
        const pNode = heapNodes[p]!;
        heapNodes[cur] = pNode;
        heapF[cur] = heapF[p]!;
        heapPos[pNode] = cur;
        cur = p;
      }
      heapNodes[cur] = node;
      heapF[cur] = f;
      heapPos[node] = cur;
    };

    const pushOrDecrease = (node: number, f: number, isNew: boolean) => {
      if (isNew) {
        const idx = heapSize;
        heapSize += 1;
        heapNodes[idx] = node;
        heapF[idx] = f;
        heapPos[node] = idx;
        siftUp(idx);
      } else {
        const idx = heapPos[node]!;
        heapF[idx] = f;
        siftUp(idx);
      }
    };

    const popMin = (): number => {
      const top = heapNodes[0]!;
      heapSize -= 1;
      if (heapSize > 0) {
        const lastNode = heapNodes[heapSize]!;
        const lastF = heapF[heapSize]!;
        let cur = 0;
        while (true) {
          const left = (cur << 1) + 1;
          if (left >= heapSize) break;
          let smallest = left;
          const right = left + 1;
          if (right < heapSize && heapF[right]! < heapF[left]!) {
            smallest = right;
          }
          if (lastF <= heapF[smallest]!) break;
          const sNode = heapNodes[smallest]!;
          heapNodes[cur] = sNode;
          heapF[cur] = heapF[smallest]!;
          heapPos[sNode] = cur;
          cur = smallest;
        }
        heapNodes[cur] = lastNode;
        heapF[cur] = lastF;
        heapPos[lastNode] = cur;
      }
      return top;
    };

    const octile = (c: number, r: number): number => {
      const dx = Math.abs(c - goalC);
      const dy = Math.abs(r - goalR);
      return dx + dy + (SQRT2 - 2) * (dx < dy ? dx : dy);
    };

    visitedStamp[startCellIdx] = stamp;
    gScore[startCellIdx] = 0;
    parent[startCellIdx] = -1;
    pushOrDecrease(
      startCellIdx,
      octile(startCellIdx % cols, Math.floor(startCellIdx / cols)),
      true,
    );

    let found = false;
    let bestPartialIdx = startCellIdx;
    let bestPartialH = octile(startCellIdx % cols, Math.floor(startCellIdx / cols));

    while (heapSize > 0) {
      const cur = popMin();
      if (cur === goalCellIdx) {
        found = true;
        break;
      }
      closedStamp[cur] = stamp;

      const curC = cur % cols;
      const curR = Math.floor(cur / cols);
      const curG = gScore[cur]!;

      const curH = octile(curC, curR);
      if (curH < bestPartialH) {
        bestPartialH = curH;
        bestPartialIdx = cur;
      }

      for (let d = 0; d < DIRS.length; d += 1) {
        const [dc, dr, baseCost] = DIRS[d]!;
        const nc = curC + dc;
        const nr = curR + dr;
        if (nc < 0 || nc >= cols || nr < 0 || nr >= rows) continue;
        const nIdx = nr * cols + nc;
        const cellNav = nav[nIdx]!;
        if (cellNav === 0 || closedStamp[nIdx] === stamp) continue;

        // Strictly prevent diagonal corner cutting across wall/desk/doorway corners!
        if (dc !== 0 && dr !== 0) {
          if (nav[curR * cols + nc] === 0 || nav[nr * cols + curC] === 0) continue;
        }

        const tentativeG = curG + baseCost + (cellNav === 1 ? 0.35 : 0);
        const isVisited = visitedStamp[nIdx] === stamp;
        if (!isVisited || tentativeG < gScore[nIdx]!) {
          visitedStamp[nIdx] = stamp;
          gScore[nIdx] = tentativeG;
          parent[nIdx] = cur;
          pushOrDecrease(nIdx, tentativeG + octile(nc, nr), !isVisited);
        }
      }
    }

    const endIdx = found ? goalCellIdx : bestPartialIdx;
    if (endIdx === startCellIdx) {
      return found ? [{ x: goalX, y: goalY }] : [];
    }

    // Reconstruct raw cell chain from start -> end
    const rev: PathPoint2D[] = [];
    let walk = endIdx;
    while (walk !== -1 && walk !== startCellIdx) {
      rev.push({
        x: this.cellCenterX(walk % cols),
        y: this.cellCenterY(Math.floor(walk / cols)),
      });
      walk = parent[walk]!;
    }
    rev.reverse();

    // Anchor exact start & exact unobstructed goal before greedy string-pulling
    const raw: PathPoint2D[] = [{ x: startX, y: startY }, ...rev];
    if (found) {
      raw[raw.length - 1] = { x: goalX, y: goalY };
    }

    // Greedy line-of-sight string-pulling: turns staircase grid steps into crisp smooth segments
    const smoothed: PathPoint2D[] = [];
    let anchor = 0;
    while (anchor < raw.length - 1) {
      const a = raw[anchor]!;
      let furthest = anchor + 1;
      for (let probe = raw.length - 1; probe > anchor + 1; probe -= 1) {
        const b = raw[probe]!;
        if (this.hasClearLine(a.x, a.y, b.x, b.y)) {
          furthest = probe;
          break;
        }
      }
      smoothed.push(raw[furthest]!);
      anchor = furthest;
    }

    return smoothed;
  }
}

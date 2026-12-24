import { describe, expect, it } from "vitest";
import {
  doTrafficFootprintsOverlap,
  evaluateSmartTrafficGuidance,
  getTrafficDimensions,
  type TrafficAgentSnapshot,
  type TrafficGuidanceOut,
} from "@/lib/world/outdoors/traffic-ai";

function makeOut(): TrafficGuidanceOut {
  return { targetSpeed: 0, braking: false, blockedAhead: false, desiredLaneShift: 0, leadId: null };
}

describe("smart traffic AI & non-overlapping vehicle hitboxes", () => {
  it("smoothly matches speed and halts before a stopped Jeepney with zero hitbox overlap", () => {
    const motoDim = getTrafficDimensions("moto");
    const jeepDim = getTrafficDimensions("jeep");
    const agents: TrafficAgentSnapshot[] = [
      { id: "moto-1", kind: "moto", x3d: 0, z3d: 0, yaw: 0, speed: 7.5, ...motoDim, loopIdx: 0 },
      { id: "jeep-1", kind: "jeep", x3d: 0, z3d: 9.0, yaw: 0, speed: 0, ...jeepDim, loopIdx: 0 },
    ];
    const out = makeOut();

    // Simulate 3 seconds of approach with overtaking disabled (narrow lane)
    for (let step = 0; step < 90; step += 1) {
      evaluateSmartTrafficGuidance(agents[0]!, 0, agents, 7.5, 0, false, false, out);
      agents[0]!.speed += (out.targetSpeed - agents[0]!.speed) * Math.min(1, (1 / 30) * 10);
      agents[0]!.z3d += agents[0]!.speed * (1 / 30);
    }

    expect(agents[0]!.speed).toBeLessThan(0.2);
    expect(doTrafficFootprintsOverlap(agents[0]!, agents[1]!)).toBe(false);
    // Bumper-to-bumper clearance stays cleanly positive
    const bumperGap = agents[1]!.z3d - agents[0]!.z3d - jeepDim.halfLen - motoDim.halfLen;
    expect(bumperGap).toBeGreaterThan(0.6);
  });

  it("makes Jeepneys yield cleanly for a stopped motorcycle ahead instead of plowing through", () => {
    const motoDim = getTrafficDimensions("moto");
    const jeepDim = getTrafficDimensions("jeep");
    const agents: TrafficAgentSnapshot[] = [
      { id: "bayan-jeep", kind: "jeep", x3d: 0, z3d: 0, yaw: 0, speed: 5.4, ...jeepDim, loopIdx: 0 },
      { id: "moto-stopped", kind: "moto", x3d: 0, z3d: 7.5, yaw: 0, speed: 0, ...motoDim, loopIdx: 0 },
    ];
    const out = makeOut();

    for (let step = 0; step < 90; step += 1) {
      evaluateSmartTrafficGuidance(agents[0]!, 0, agents, 5.4, 0, false, false, out);
      agents[0]!.speed += (out.targetSpeed - agents[0]!.speed) * Math.min(1, (1 / 30) * 9.5);
      agents[0]!.z3d += agents[0]!.speed * (1 / 30);
    }

    expect(agents[0]!.speed).toBeLessThan(0.2);
    expect(doTrafficFootprintsOverlap(agents[0]!, agents[1]!)).toBe(false);
  });

  it("shifts lane offset for a fast motorcycle to overtake a slow tricycle when the passing lane is clear", () => {
    const motoDim = getTrafficDimensions("moto");
    const trikeDim = getTrafficDimensions("tricycle");
    const agents: TrafficAgentSnapshot[] = [
      { id: "moto-fast", kind: "moto", x3d: 0, z3d: 0, yaw: 0, speed: 8.5, ...motoDim, loopIdx: 1 },
      { id: "trike-slow", kind: "tricycle", x3d: 0, z3d: 5.5, yaw: 0, speed: 4.2, ...trikeDim, loopIdx: 1 },
    ];
    const out = makeOut();

    evaluateSmartTrafficGuidance(agents[0]!, 0, agents, 8.5, 0, true, false, out);
    expect(Math.abs(out.desiredLaneShift)).toBeGreaterThan(0.5);
    expect(out.blockedAhead).toBe(false);
  });

  it("yields to cross-traffic already inside an intersection box", () => {
    const motoDim = getTrafficDimensions("moto");
    const jeepDim = getTrafficDimensions("jeep");
    const agents: TrafficAgentSnapshot[] = [
      { id: "moto-n", kind: "moto", x3d: 0, z3d: 0, yaw: 0, speed: 7.0, ...motoDim, loopIdx: 1 },
      { id: "jeep-e", kind: "jeep", x3d: 0.4, z3d: 3.0, yaw: Math.PI / 2, speed: 5.4, ...jeepDim, loopIdx: 0 },
    ];
    const out = makeOut();

    evaluateSmartTrafficGuidance(agents[0]!, 0, agents, 7.0, 0, true, false, out);
    expect(out.braking).toBe(true);
    expect(out.targetSpeed).toBeLessThan(3.0);
  });
});

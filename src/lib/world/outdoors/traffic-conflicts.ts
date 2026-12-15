import type { LabelAnchorData } from "@/lib/world/label-projector";

export interface StreetConflictScript {
  readonly kind: "enforcer-bust" | "jeep-clash" | "rider-clash";
  readonly initiatorLine: string;
  readonly kamoteReply: string;
  readonly bystanderComment: string;
}

export interface TrafficDramaEvent {
  readonly kind: "enforcer-bust" | "jeep-clash" | "rider-clash";
  readonly x3d: number;
  readonly z3d: number;
  readonly enforcerLine?: string;
  readonly bystanderComment: string;
}

export interface TrafficSpeechBubbleSource {
  readonly id: string;
  readonly riderName: string;
  readonly isKamote: boolean;
  readonly lastX3d: number;
  readonly lastZ3d: number;
  speechText: string | null;
  speechUntilMs: number;
}

export const KAMOTE_RED_LIGHT_TAUNTS: readonly string[] = [
  "BENG-BENG! Green pa yan sa mata ko!",
  "Walang preno boss, racing pipe 'to!",
  "Diskarte lang pre, abot pa sa amber!",
  "Zoom zoom! Baka maubusan ng Chickenjoy!",
];

export const ENFORCER_BUST_SCRIPTS: readonly StreetConflictScript[] = [
  {
    kind: "enforcer-bust",
    initiatorLine: "PRRRRT! Hoy Kamote! Beating the red light + no helmet!",
    kamoteReply: "Boss sorry na, bibili lang siopao sa 7-Evelyn!",
    bystanderComment: "Huli na naman si Kamote hahaha!",
  },
  {
    kind: "enforcer-bust",
    initiatorLine: "PRRRRT! Tabi sa gilid! Counterflow ka pa sa double yellow!",
    kamoteReply: "Chief pasensya, di ko nakita yung ilaw!",
    bystanderComment: "Ayan tiket ka muna boss!",
  },
  {
    kind: "enforcer-bust",
    initiatorLine: "PRRRRT! Hoy! Ang ingay ng open pipe mo, lisensya muna!",
    kamoteReply: "Sige na sir, nagmamadali lang mag-clock in!",
    bystanderComment: "Deserve! Muntik na may masagasaan eh.",
  },
];

export const JEEP_CLASH_SCRIPTS: readonly StreetConflictScript[] = [
  {
    kind: "jeep-clash",
    initiatorLine: "POT-POT! Hoy kamote, counterflow ka na! May linya oh!",
    kamoteReply: "Malawak naman kalsada boss, diskarte lang!",
    bystanderComment: "Classic Bayan Jeep vs Kamote standoff!",
  },
  {
    kind: "jeep-clash",
    initiatorLine: "HOY! Bigla kang nag-cut! May pasahero akong dala!",
    kamoteReply: "Kasya pa yan boss, preno ka lang!",
    bystanderComment: "Grabe mag-swerve yung nakacap na yun!",
  },
  {
    kind: "jeep-clash",
    initiatorLine: "BEEP-BEEP! Ano ba 'tong kamote na 'to, gitna pa ng lane!",
    kamoteReply: "Relax lang manong, open pipe power!",
    bystanderComment: "Nako, na-traffic tuloy si Bayan Jeep!",
  },
];

export const RIDER_CLASH_SCRIPTS: readonly StreetConflictScript[] = [
  {
    kind: "rider-clash",
    initiatorLine: "Pre uso mag-signal! Muntik mo na ko madale!",
    kamoteReply: "Skill issue boss, mas mabilis motor ko!",
    bystanderComment: "Nag-aaway na naman mga rider sa kanto!",
  },
  {
    kind: "rider-clash",
    initiatorLine: "Hoy! MC Lane ka dapat, hindi counterflow!",
    kamoteReply: "Pake mo ba, walang huli dito!",
    bystanderComment: "Wait lang, nakatingin si Officer Marco oh!",
  },
  {
    kind: "rider-clash",
    initiatorLine: "Ingat pre! May booking akong pasahero, wag kamote!",
    kamoteReply: "Sorry na lods, nag-test lang ng tambutso!",
    bystanderComment: "Salute kay kuya rider, kalma lang!",
  },
];

export const AMBIENT_JEEP_CALLS: readonly string[] = [
  "Bayan! Bayan! Studio · Jabili · 7-Evelyn, sakay na!",
  "Bayad po, paki-abot sa harap!",
  "Barya lang po sa umaga mga boss!",
  "Isa pa sa kanan, maluwag pa!",
];

export const AMBIENT_LAWFUL_RIDER_LINES: readonly string[] = [
  "On the way na po Ma'am/Sir!",
  "Stay right sa MC lane, safe ride lagi.",
  "Order pickup sa Jabili next!",
  "Sana walang kamote sa kanto today.",
];

export const PLAYER_HORN_REACTIONS_KAMOTE: readonly string[] = [
  "BENG-BENG! Karera ba gusto mo boss?!",
  "Wag ka mag-busina, nauna ako sa lane!",
  "Oks lang yan pre, chill ka lang!",
];

export const PLAYER_HORN_REACTIONS_LAWFUL: readonly string[] = [
  "Beep beep! Safe ride boss!",
  "Sige po, mauna na kayo!",
  "Ingat sa mga kamote sa crossing!",
];

export function pickConflictScript(
  kind: StreetConflictScript["kind"],
  seed: number,
): StreetConflictScript {
  const list =
    kind === "enforcer-bust"
      ? ENFORCER_BUST_SCRIPTS
      : kind === "jeep-clash"
        ? JEEP_CLASH_SCRIPTS
        : RIDER_CLASH_SCRIPTS;
  return list[Math.abs(Math.floor(seed)) % list.length]!;
}

export interface ConflictMotoTarget extends TrafficSpeechBubbleSource {
  conflictHoldSec: number;
  pendingReplyText: string | null;
  pendingReplyAtMs: number;
}

/** Triggers a live street standoff script (Officer Marco bust, Bayan Jeep cut-off, or Rider clash). */
export function triggerStreetConflict(
  kind: StreetConflictScript["kind"],
  seed: number,
  nowMs: number,
  x3d: number,
  z3d: number,
  kamote: ConflictMotoTarget,
  rivalMoto: ConflictMotoTarget | null,
  onJeepShout: (line: string, untilMs: number) => void,
  onSfx: () => void,
  nearPlayer: boolean,
): TrafficDramaEvent {
  const sc = pickConflictScript(kind, seed);
  if (nearPlayer) onSfx();
  kamote.conflictHoldSec = kind === "enforcer-bust" ? 4.2 : 3.9;
  kamote.pendingReplyText = sc.kamoteReply;
  kamote.pendingReplyAtMs = nowMs + 1500;
  if (kind === "jeep-clash") {
    onJeepShout(sc.initiatorLine, nowMs + 3800);
  } else if (kind === "rider-clash" && rivalMoto) {
    rivalMoto.conflictHoldSec = 3.6;
    rivalMoto.speechText = sc.initiatorLine;
    rivalMoto.speechUntilMs = nowMs + 3600;
  }
  return {
    kind,
    x3d,
    z3d,
    enforcerLine: kind === "enforcer-bust" ? sc.initiatorLine : undefined,
    bystanderComment: sc.bystanderComment,
  };
}

/** Projects live floating speech bubbles for Manong Driver, TNVS riders, and Kamote riders. */
export function appendActiveTrafficLabels(
  out: LabelAnchorData[],
  nowMs: number,
  jeep: { speech: string | null; untilMs: number; x3d: number; z3d: number },
  motos: readonly TrafficSpeechBubbleSource[],
): void {
  if (jeep.speech && nowMs < jeep.untilMs) {
    out.push({
      id: "traffic-jeep-bayan",
      worldX: jeep.x3d,
      worldY: 2.55,
      worldZ: jeep.z3d,
      firstName: "Manong Driver",
      avatarUrl: null,
      isSelf: false,
      isOnline: false,
      isClockedIn: false,
      isNpc: true,
      chatText: jeep.speech,
      emote: null,
    });
  }
  for (const m of motos) {
    if (m.speechText && nowMs < m.speechUntilMs) {
      out.push({
        id: m.id,
        worldX: m.lastX3d,
        worldY: 1.92,
        worldZ: m.lastZ3d,
        firstName: m.riderName,
        avatarUrl: null,
        isSelf: false,
        isOnline: false,
        isClockedIn: false,
        isNpc: true,
        chatText: m.speechText,
        emote: null,
      });
    }
  }
}

/** Makes the closest motorcycle rider (Kamote or Lawful) or Bayan Jeep reply when the player honks! */
export function triggerTrafficHornReaction(
  playerX3d: number,
  playerZ3d: number,
  motos: readonly TrafficSpeechBubbleSource[],
  jeepPos: { x3d: number; z3d: number },
  seed: number,
  onJeepReply: (line: string, untilMs: number) => void,
): void {
  const nowMs = Date.now();
  let closest: TrafficSpeechBubbleSource | null = null;
  let bestDist = 11.5;
  for (const m of motos) {
    const d = Math.hypot(m.lastX3d - playerX3d, m.lastZ3d - playerZ3d);
    if (d < bestDist) {
      bestDist = d;
      closest = m;
    }
  }
  if (closest) {
    const pool = closest.isKamote ? PLAYER_HORN_REACTIONS_KAMOTE : PLAYER_HORN_REACTIONS_LAWFUL;
    closest.speechText = pool[Math.abs(seed) % pool.length]!;
    closest.speechUntilMs = nowMs + 3400;
    return;
  }
  if (Math.hypot(jeepPos.x3d - playerX3d, jeepPos.z3d - playerZ3d) < 12) {
    onJeepReply("Pot-pot! Safe ride bossing!", nowMs + 3200);
  }
}

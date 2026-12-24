import { TOWN_NPC_BY_ID, type TownNpcId } from "@/lib/world/npc/town-npc-catalog";

export type NpcRelationshipKind =
  | "barkada"
  | "coworkers"
  | "rivals"
  | "crush"
  | "neighbors"
  | "mentor";

export interface NpcRelationshipEdge {
  readonly a: TownNpcId;
  readonly b: TownNpcId;
  readonly kind: NpcRelationshipKind;
  readonly label: string;
  readonly gossipAtoB: string;
  readonly gossipBtoA: string;
}

/** Canon NPC-to-NPC social web driving organic hangouts, greetings, and gossip. */
export const NPC_RELATIONSHIPS: readonly NpcRelationshipEdge[] = [
  {
    a: "enforcer-marco",
    b: "barker-bong",
    kind: "coworkers",
    label: "Ring Road Traffic Patrol",
    gossipAtoB: "Si Kuya Burat laging nag-aalerto sakin pag may open-pipe kamote sa terminal.",
    gossipBtoA: "Mabait yan si Officer Johnny Sins—strict lang talaga sa helmet at red light!",
  },
  {
    a: "ate-lorna",
    b: "mateo-campfire",
    kind: "neighbors",
    label: "Plaza & Campfire Regulars",
    gossipAtoB: "Ang galing mag-gitara ni Quintana! Lagi akong nagre-request ng Eraserheads.",
    gossipBtoA: "Si Ate Ubang ang #1 fan ng acoustic set ko tuwing uwian sunset!",
  },
  {
    a: "ate-lorna",
    b: "aling-nena",
    kind: "barkada",
    label: "Barangay Tita Squad",
    gossipAtoB: "Kwentuhan kami ni Aling Nena tuwing hapon—alam niya lahat ng balita sa isla!",
    gossipBtoA: "Si Ate Ubang laging bumibili ng malamig na Coke bago tumambay sa Wishing Pond.",
  },
  {
    a: "kenji-coffee",
    b: "barista-chloe",
    kind: "crush",
    label: "Starsbak Reserve Regular & Barista",
    gossipAtoB: "Secret lang ha—ang galing ni Chloe mag-latte art, kaya lagi ako nasa Starsbak.",
    gossipBtoA: "Haha si Bengkong, halatang nagpapapansin sa 3rd Iced Spanish Latte niya today!",
  },
  {
    a: "kenji-coffee",
    b: "coach-rico",
    kind: "rivals",
    label: "Friendly 1v1 Hoops Rivals",
    gossipAtoB: "Nako si Coach Lebron, puro trash talk sa 3-point line—babawi ako mamaya!",
    gossipBtoA: "Si Bengkong magaling sa code, pero sa court? Ankle breaker lagi sakin yan!",
  },
  {
    a: "tricia-jabili",
    b: "jessa-gym",
    kind: "barkada",
    label: "Gym-Then-Chickenjoy Duo",
    gossipAtoB: "Si Jessa ang fitness coach ko—10 mins treadmill para guilt-free 2pc Spicy!",
    gossipBtoA: "Si Ayessa laging nang-aaya sa Jabili right after leg day, di ko matanggihan!",
  },
  {
    a: "intern-paolo",
    b: "kenji-coffee",
    kind: "mentor",
    label: "OJT Mentor & Mentee",
    gossipAtoB: "Laking tulong ni Bengkong sa code reviews—minsan nililibre pa niya ako ng kape!",
    gossipBtoA: "Mabilis matuto si Paolo! Future senior engineer ng OJT Island yan.",
  },
  {
    a: "intern-paolo",
    b: "tricia-jabili",
    kind: "barkada",
    label: "OJT Lunch Barkada",
    gossipAtoB: "Pag sinabi ni Ayessa na lunch time na, automatic takbo kami sa Jabili!",
    gossipBtoA: "Kasabay ko lagi si Paolo sa lunch—siya taga-kuha ng extra gravy!",
  },
  {
    a: "coach-rico",
    b: "jessa-gym",
    kind: "coworkers",
    label: "Athletic Training Partners",
    gossipAtoB: "Solid stamina ni Jessa—minsan sumasali siya sa afternoon court drills!",
    gossipBtoA: "Si Coach Lebron ang nagturo sakin ng vertical jump warmups sa Moby Gym.",
  },
  {
    a: "aling-nena",
    b: "barker-bong",
    kind: "neighbors",
    label: "Morning Commuter Hub",
    gossipAtoB: "Si Kuya Burat laging bumibili ng mainit na kape sakin bago mag-tawag ng pasahero.",
    gossipBtoA: "The best talaga merienda kay Aling Nena—laging malamig yung softdrinks!",
  },
];

export function getNpcRelations(npcId: TownNpcId): Array<{
  partnerId: TownNpcId;
  partnerName: string;
  kind: NpcRelationshipKind;
  label: string;
  gossip: string;
}> {
  const out: Array<{
    partnerId: TownNpcId;
    partnerName: string;
    kind: NpcRelationshipKind;
    label: string;
    gossip: string;
  }> = [];
  for (const edge of NPC_RELATIONSHIPS) {
    if (edge.a === npcId) {
      const partner = TOWN_NPC_BY_ID.get(edge.b);
      if (partner) {
        out.push({
          partnerId: edge.b,
          partnerName: partner.name,
          kind: edge.kind,
          label: edge.label,
          gossip: edge.gossipAtoB,
        });
      }
    } else if (edge.b === npcId) {
      const partner = TOWN_NPC_BY_ID.get(edge.a);
      if (partner) {
        out.push({
          partnerId: edge.a,
          partnerName: partner.name,
          kind: edge.kind,
          label: edge.label,
          gossip: edge.gossipBtoA,
        });
      }
    }
  }
  return out;
}

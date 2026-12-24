import {
  TOWN_NPC_BY_ID,
  type TownNpcId,
} from "@/lib/world/npc/town-npc-catalog";
import { getActiveTownEvent } from "@/lib/world/npc/town-npc-schedules";
import type { ResolvedSkyPhase, WorldEmoteId } from "@/lib/world/types";

export {
  getNpcRelations,
  NPC_RELATIONSHIPS,
  TOWN_NPC_BY_ID,
  TOWN_NPC_SPECS,
  type NpcFavoriteTreat,
  type NpcRelationshipEdge,
  type NpcRelationshipKind,
  type TownNpcId,
  type TownNpcSpec,
} from "@/lib/world/npc/town-npc-catalog";

export interface NpcPairScript {
  readonly speakerA: TownNpcId;
  readonly speakerB: TownNpcId;
  readonly lineA: string;
  readonly lineB: string;
  readonly followA?: string;
}

/** Natural multi-turn NPC-to-NPC neighborhood conversations grounded in canon ties. */
export const NPC_CONVERSATION_SCRIPTS: readonly NpcPairScript[] = [
  {
    speakerA: "enforcer-marco",
    speakerB: "barker-bong",
    lineA: "Bong, nakita mo ba yung Aerox na walang helmet kanina?",
    lineB: "Oo chief! Muntik pa sumabit sa Bayan Jeep namin!",
    followA: "Abangan ko sa next ikot, may tiket na yun sakin.",
  },
  {
    speakerA: "ate-lorna",
    speakerB: "mateo-campfire",
    lineA: "Quintana! Ang ganda ng tugtog mo diyan sa campfire!",
    lineB: "Salamat Ate Ubang! Request ka lang ng Eraserheads!",
    followA: "Sige, With a Smile naman mamayang uwian!",
  },
  {
    speakerA: "ate-lorna",
    speakerB: "aling-nena",
    lineA: "Aling Nena, pabili ng dalawang malamig na Coke!",
    lineB: "Aba syempre Ate Ubang! May bagong stock din ng SkyFlakes!",
  },
  {
    speakerA: "kenji-coffee",
    speakerB: "barista-chloe",
    lineA: "Chloe, usual Iced Spanish Latte—less ice, extra focus!",
    lineB: "Coming right up Bengkong! Pangatlo mo na 'to today ah!",
    followA: "Haha kailangan para green lahat ng build!",
  },
  {
    speakerA: "coach-rico",
    speakerB: "kenji-coffee",
    lineA: "Bengkong! Puro ka kape, laro muna tayo 1v1 dito sa court!",
    lineB: "Wait Coach, tapusin ko lang 'tong commit tapos dunk kita!",
    followA: "Hahaha sige ha, abangan kita sa 3-point line!",
  },
  {
    speakerA: "jessa-gym",
    speakerB: "tricia-jabili",
    lineA: "Ayessa, burn muna tayo calories sa Moby Gym before Jabili!",
    lineB: "Deal! 10 minutes treadmill tapos 2pc Spicy Chickenjoy agad!",
    followA: "Hahaha balance is key daw!",
  },
  {
    speakerA: "intern-paolo",
    speakerB: "tricia-jabili",
    lineA: "Ayessa, sabay tayo lunch sa Jabili mamaya!",
    lineB: "Game Paolo! Reserve mo na yung al-fresco table sa labas!",
  },
  {
    speakerA: "intern-paolo",
    speakerB: "kenji-coffee",
    lineA: "Bengkong, pa-review naman ng PR ko bago mag-uwian!",
    lineB: "Sure Paolo! Dalhin mo lang sa Starsbak patio, tingnan natin!",
  },
  {
    speakerA: "barker-bong",
    speakerB: "aling-nena",
    lineA: "Aling Nena, isang mainit na kape bago umikot yung jeep!",
    lineB: "Eto na Kuya Burat! Ingat sa pagtawag ng pasahero!",
  },
  {
    speakerA: "coach-rico",
    speakerB: "jessa-gym",
    lineA: "Jessa! Solid stamina mo sa turf kanina ah!",
    lineB: "Salamat Coach! Ready na ko sumali sa afternoon court drills!",
  },
];

/**
 * Generates an interactive, context-aware conversational reply from any NPC (or shopkeeper)
 * whenever the player speaks in chat or talks directly to them.
 */
export function generateNpcReplyToMessage(
  npcName: string,
  npcId: string,
  userMessage: string,
  skyPhase: ResolvedSkyPhase,
  seed: number,
): { text: string; emote: WorldEmoteId | null } {
  const msg = userMessage.toLowerCase();
  const pick = <T,>(arr: readonly T[]): T => arr[Math.abs(Math.floor(seed)) % arr.length]!;
  const spec = TOWN_NPC_BY_ID.get(npcId as TownNpcId);

  if (spec && spec.favoriteTreat.keywords.some((kw) => msg.includes(kw))) {
    return {
      text: pick([
        `Uy paborito ko yan — ${spec.favoriteTreat.label}! Tara libre mo ko? Haha!`,
        `Solid choice! ${spec.favoriteTreat.label} lagi go-to ko dito sa isla!`,
      ]),
      emote: "cheer",
    };
  }

  if (/\b(event|ganap|happening|plan|plans|later|mamaya|tambay)\b/.test(msg)) {
    const ev = getActiveTownEvent(skyPhase);
    return {
      text: `May ${ev.title} sa ${ev.venueLabel}! Tara punta tayo!`,
      emote: "cheer",
    };
  }

  if (/\b(kamote|traffic|trapik|enforcer|red light|huli|counterflow|ticket|tiket)\b/.test(msg)) {
    if (npcId === "enforcer-marco") {
      return {
        text: pick([
          "Copy boss! Binabantayan ko na yung dalawang kamote sa intersection!",
          "Basta nag-counterflow o walang helmet, prrrt agad yan sakin!",
        ]),
        emote: "focus",
      };
    }
    return {
      text: pick([
        "Nako oo, ang kulit nung mga kamote rider dito, lagi nag-weweave!",
        "Tawagin natin si Officer Johnny Sins pag may nag-beat ng red light!",
        "Ingat sa crossing boss, lalo na kapag dumadaan yung open-pipe Aerox!",
      ]),
      emote: "help",
    };
  }

  if (/\b(jeep|bayan|para|sakay|commute|terminal|shuttle)\b/.test(msg)) {
    return {
      text: pick([
        "Abangan mo yung Bayan Jeep sa ring road tapos press E para sumakay!",
        "Libre sakay ng OJT sa Bayan Jeep! Pili ka lang ng babaan o mag-Para Po anytime!",
        "Malapit na umikot si Manong Driver diyan sa kanto, kaway lang!",
      ]),
      emote: "wave",
    };
  }

  if (/\b(motor|bike|pcx|aerox|click|nmax|sportsbike|r15|ninja|ride|drive)\b/.test(msg)) {
    return {
      text: pick([
        "Punta ka sa Bayan Moto Bay — nandun PCX 160, Aerox, Click 160, NMAX at R15!",
        "Pindutin mo lang E sa tabi ng motor para sakyan, F para i-park!",
        "Ang pogi nung Supersport R15, ingat lang sa 30 KPH limit sa Ring Road!",
      ]),
      emote: "cheer",
    };
  }

  if (/\b(jabili|chicken|chickenjoy|spag|spaghetti|burger|pie|gravy|gutom|kain|lunch|food)\b/.test(msg)) {
    return {
      text: pick([
        "Tara Jabili! 2pc Chickenjoy with extra gravy, sagot ko na kutsara!",
        "Bukas yung kiosk sa loob ng Jabili — pwede ka pa mag-unli gravy!",
        "Gutom na rin ako! Sabay tayo sa Jabili o busog meal sa 7-Evelyn!",
      ]),
      emote: "cheer",
    };
  }

  if (/\b(coffee|kape|starsbak|latte|matcha|espresso|frappe|slurpee|7-11|seven)\b/.test(msg)) {
    return {
      text: pick([
        "Kape mode! Solid yung Iced Spanish Latte ni Chloe sa Starsbak ngayon!",
        "Kung budget fuel, City Blends + Slurpee sa Seven Evelyn 24/7!",
        "Kailangan natin ng caffeine para kayanin yung OJT tasks today!",
      ]),
      emote: "coffee",
    };
  }

  if (/\b(basketball|court|ball|hoop|kuroko|dunk|zone|3pt|1v1|laro)\b/.test(msg)) {
    return {
      text: pick([
        "Tara 1v1 sa Half-Court! Ang lapad na ng court ngayon, sarap mag-3PT!",
        "Try mo si Akashi para sa Ankle Breaker o si Kagami sa Meteor Jam!",
        "Pindutin mo E sa court para kalabanin si Rival #7!",
      ]),
      emote: "cheer",
    };
  }

  if (/\b(gym|workout|buhat|moby|bench|boxing|run|jog|exercise)\b/.test(msg)) {
    return {
      text: pick([
        "Tara Moby Gym! Solid yung bench press at heavy bag mini-games sa loob!",
        "No pain no gain intern! Warm-up muna bago mag-heavy set!",
      ]),
      emote: "stretch",
    };
  }

  if (/\b(ojt|hours|dtr|clock|log|code|coding|bug|deploy|uwian|shift|intern|work|boss)\b/.test(msg)) {
    return {
      text: pick([
        skyPhase === "uwian" || skyPhase === "night"
          ? "Uwian vibes na! Huwag kalimutan mag-clock out sa desk mo!"
          : "Kayang-kaya mo yan! Lapit na matapos 486 hours, tuloy lang!",
        "Double check mo yung daily summary mo sa desk bago mag-break!",
        "Zero bugs vibes today! Kape lang katapat niyan boss!",
      ]),
      emote: "focus",
    };
  }

  if (/\b(hi|hello|hey|yo|kumusta|kamusta|sup|musta|good morning|good afternoon|good evening|oi|uy)\b/.test(msg)) {
    const timeGreeting =
      skyPhase === "dawn"
        ? "Good morning!"
        : skyPhase === "uwian"
          ? "Malapit na uwian!"
          : skyPhase === "night"
            ? "Good evening! OT mode?"
            : "Uy hello!";
    return {
      text: pick([
        `${timeGreeting} ${npcName} here — kamusta OJT shift mo today?`,
        `Yo! Ayos lang ako dito. Tambay, kain, o roadtrip ka today?`,
        `Hey intern! Ingat sa mga kamote rider sa kanto ha!`,
      ]),
      emote: "wave",
    };
  }

  if (/\b(haha|hehe|lol|lmao|gagi|loko|astig|nice|ganda|pogi|lupit|salamat|thanks|ty)\b/.test(msg)) {
    return {
      text: pick([
        "Hahaha solid vibes dito sa OJT Island!",
        "Walang anuman boss! Enjoy lang sa pag-ikot!",
        "Apir! Balik ka lang dito anytime pag gusto mo kwentuhan!",
      ]),
      emote: "cheer",
    };
  }

  return {
    text: pick([
      `Totoo yan! Kaya ang saya tumambay dito sa OJT Island eh.`,
      `Grabe no? Tara kape sa Starsbak o sakay ng Bayan Jeep mamaya!`,
      `Agree ako diyan boss! Sabihan mo lang ako pag may ganap.`,
      `Noted intern! Ingat lang sa mga kamote habang nag-iikot ha!`,
    ]),
    emote: "wave",
  };
}

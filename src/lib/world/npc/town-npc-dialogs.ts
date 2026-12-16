import type { ResolvedSkyPhase, WorldAvatarStyle, WorldEmoteId } from "@/lib/world/types";

export type TownNpcId =
  | "enforcer-marco"
  | "barker-bong"
  | "ate-lorna"
  | "kenji-coffee"
  | "tricia-jabili"
  | "coach-rico"
  | "mateo-campfire"
  | "jessa-gym";

export interface TownNpcSpec {
  readonly id: TownNpcId;
  readonly name: string;
  readonly roleTitle: string;
  readonly homeWx: number;
  readonly homeWy: number;
  readonly patrolRadiusPx: number;
  readonly baseYaw: number;
  readonly style: WorldAvatarStyle;
  readonly ambientLines: readonly string[];
  readonly greetLines: readonly string[];
}

export const TOWN_NPC_SPECS: readonly TownNpcSpec[] = [
  {
    id: "enforcer-marco",
    name: "Officer Johnny Sins",
    roleTitle: "LTO Traffic Enforcer",
    homeWx: 960,
    homeWy: 1244,
    patrolRadiusPx: 26,
    baseYaw: Math.PI * 0.85,
    style: { shirtColor: "#EAB308", skinColor: "#D99F78", accessory: "cap" },
    ambientLines: [
      "Keep right sa MC lane mga boss!",
      "30 KPH lang dito sa OJT Ring Road!",
      "Huli ka sa akin kapag nag-beating the red light ka.",
      "Double yellow line yan, bawal counterflow!",
      "Laging may dalawang kamote dumadaan dito eh.",
      "Safe driving po! Suot lagi ang helmet.",
    ],
    greetLines: [
      "Good day intern! Ingat sa pagtawid sa ped xing.",
      "Salute boss! Pakisabi sa mga kasama mo bawal kamote sa ring road.",
      "Kung sasakay ka ng motor, stay right sa green MC lane ha!",
    ],
  },
  {
    id: "barker-bong",
    name: "Kuya Burat",
    roleTitle: "Bayan Terminal Barker",
    homeWx: 1042,
    homeWy: 1554,
    patrolRadiusPx: 30,
    baseYaw: 0.1,
    style: { shirtColor: "#2563EB", skinColor: "#C88B65", accessory: "none" },
    ambientLines: [
      "Bayan! Bayan! Studio, Jabili, 7-Evelyn, sakay na!",
      "Malapit na umikot yung Bayan Jeep, abang na!",
      "May 5 bagong motor sa Moto Bay — PCX, Aerox, Click, NMAX, R15!",
      "Kasyang-kasya pa sa kanan, usog lang ng konti!",
      "P13 lang pamasahe, libre sa OJT intern!",
      "Ayan na naman yung maingay na kamote sa kanto.",
    ],
    greetLines: [
      "Boss! Sakay ka na sa Bayan Jeep, pindutin mo lang E pag dumaan!",
      "Pwede mo rin hiramin yung Honda PCX or Aerox diyan sa Moto Bay!",
      "Saan punta mo intern? Jabili, Starsbak, o diretso Studio?",
    ],
  },
  {
    id: "ate-lorna",
    name: "Ate Ubang",
    roleTitle: "Wishing Plaza Regular",
    homeWx: 1460,
    homeWy: 1468,
    patrolRadiusPx: 38,
    baseYaw: 1.2,
    style: { shirtColor: "#EC4899", skinColor: "#E5B293", accessory: "sunhat" },
    ambientLines: [
      "Ang swerte daw maghulog ng barya sa Wishing Pond!",
      "Nakita mo ba yung koi fish? Tumatalon kanina!",
      "Ang laki na ng Jabili at Starsbak dito sa plaza.",
      "Kailan kaya matatapos 486 hours ng mga OJT?",
      "Sarap tumambay dito kapag uwian sunset.",
      "Grabe yung mga naka-open pipe, rinig hanggang fountain!",
    ],
    greetLines: [
      "Uy hello! Naghulog ka na ba ng barya para sa fortune mo today?",
      "Kumusta OJT logs mo? Huwag kalimutan mag-clock out mamaya ha!",
      "Ang chill ng hangin dito sa plaza, pahinga muna kahit 5 minutes.",
    ],
  },
  {
    id: "kenji-coffee",
    name: "Bengkong",
    roleTitle: "Starsbak Coffee Regular",
    homeWx: 2770,
    homeWy: 1960,
    patrolRadiusPx: 28,
    baseYaw: -0.6,
    style: { shirtColor: "#15803D", skinColor: "#F1C6A8", accessory: "glasses" },
    ambientLines: [
      "Iced Spanish Latte + git push = peak productivity.",
      "Nakaka-tatlong kape na ako, gising pa rin yung bug.",
      "Ang sarap mag-code sa patio ng Starsbak.",
      "Wait, na-review na ba ng admin yung docs ko?",
      "Sana walang production issue ng Friday 5 PM.",
      "NMAX or PCX kaya bibilhin ko pag na-regular?",
    ],
    greetLines: [
      "Yo! Coffee break? Subukan mo yung Iced Spanish Latte sa loob!",
      "Kumusta sprint mo today? Tara tambay muna sa Starsbak!",
      "Pro tip: mag-log ka ng hours bago mag-5 PM para walang overtime panic.",
    ],
  },
  {
    id: "tricia-jabili",
    name: "Ayessa",
    roleTitle: "Jabili Lunch Squad",
    homeWx: 420,
    homeWy: 1960,
    patrolRadiusPx: 32,
    baseYaw: -0.8,
    style: { shirtColor: "#DC2626", skinColor: "#F3CBB0", accessory: "beanie" },
    ambientLines: [
      "2pc Spicy Chickenjoy + extra gravy supremacy!",
      "Ang bango ng Peach Mango Pie mula dito sa labas.",
      "Libre daw ng supervisor pag umabot tayo 300 hours!",
      "Wag kalimutan mag-CLAYGO sa loob ng Jabili!",
      "Kanina pa dumadaan yung Jabili delivery rider.",
      "Craving Jolly Spaghetti kahit 9 AM pa lang.",
    ],
    greetLines: [
      "Uy gutom ka na rin? Order na tayo sa Jabili kiosk!",
      "Masarap mag-unli gravy pump sa loob, try mo!",
      "Sabay tayo mag-lunch mamaya, tapusin ko lang daily summary ko!",
    ],
  },
  {
    id: "coach-rico",
    name: "Coach Lebron",
    roleTitle: "Full-Court Streetball Scout",
    homeWx: 1900,
    homeWy: 1910,
    patrolRadiusPx: 30,
    baseYaw: 1.4,
    style: { shirtColor: "#1D4ED8", skinColor: "#BE825E", accessory: "cap" },
    ambientLines: [
      "Ang luwag na ng half-court! Pwede na 3-point fadeaway!",
      "Ankle breaker ni Akashi? Pakita mo nga sa court!",
      "Sino papalag kay Rival #7 sa first-to-21?!",
      "High-arc shot ni Midorima walang mintis pag perfect green!",
      "Pumasok ka na ba sa The Zone kanina? Grabe yung lightning!",
      "Stretch muna sa Moby Gym bago mag-Meteor Jam!",
    ],
    greetLines: [
      "Tara 1v1! Pindutin mo E sa court — pakita mo Generation of Miracles mo!",
      "Ang lapad na ng 3PT wings ngayon, perfect pang-stepback!",
      "Bantayan mo lang steal timing ni Rival #7, malakas mag-contest yun.",
    ],
  },
  {
    id: "mateo-campfire",
    name: "Quintana",
    roleTitle: "Campfire Guitarist",
    homeWx: 1490,
    homeWy: 2030,
    patrolRadiusPx: 24,
    baseYaw: 0.7,
    style: { shirtColor: "#D97706", skinColor: "#DFAD89", accessory: "none" },
    ambientLines: [
      "♪ Huling El Bimbo sa gitara habang nakatambay... ♪",
      "Ang cozy na ng bagong campfire, sarap mag-marshmallow!",
      "Ganda ng view ng lighthouse pag gabi dito.",
      "Kwentuhan muna tungkol sa thesis at OJT adventures.",
      "Nag-aamoy ihaw na yung hangin mula sa fire pit!",
      "Chill lang muna, mahaba pa yung week.",
    ],
    greetLines: [
      "Tara upo muna sa campfire! Anong kanta gusto mo tugtugin ko?",
      "Toast tayo ng marshmallow! Pindutin mo lang yung fire pit.",
      "Best tambayan 'to kapag uwian na tapos pagod sa debugging.",
    ],
  },
  {
    id: "jessa-gym",
    name: "Jessa",
    roleTitle: "Moby Gym Runner",
    homeWx: 280,
    homeWy: 690,
    patrolRadiusPx: 36,
    baseYaw: -0.4,
    style: { shirtColor: "#0D9488", skinColor: "#E8B796", accessory: "headphones" },
    ambientLines: [
      "No skipped leg day kahit may OJT!",
      "5K warm-up tapos bench press sa Moby Gym!",
      "Ang lawak na ng Moby Gym exterior ngayon ah!",
      "Protein shake muna pagkatapos ng boxing bag session.",
      "Ingat sa pag-jogging malapit sa North Ring Highway!",
      "Posture check mga IT intern! Wag kuba sa desk!",
    ],
    greetLines: [
      "Hey! Ready for a quick gym set bago bumalik sa coding?",
      "Try mo yung boxing bag at sled push sa loob ng Moby Gym!",
      "Hydrate lagi boss! Kuha ka ng cold drink sa 7-Evelyn after.",
    ],
  },
];

export interface NpcPairScript {
  readonly speakerA: TownNpcId;
  readonly speakerB: TownNpcId;
  readonly lineA: string;
  readonly lineB: string;
  readonly followA?: string;
}

/** Natural multi-turn NPC-to-NPC neighborhood conversations! */
export const NPC_CONVERSATION_SCRIPTS: readonly NpcPairScript[] = [
  {
    speakerA: "enforcer-marco",
    speakerB: "barker-bong",
    lineA: "Bong, nakita mo ba yung Aerox na walang helmet kanina?",
    lineB: "Oo chief! Muntik pa sumabit sa Bayan Jeep namin!",
    followA: "Abangan ko sa next ikot, may tiket na yun sakin.",
  },
  {
    speakerA: "barker-bong",
    speakerB: "enforcer-marco",
    lineA: "Boss Marco, kamusta traffic sa North Ring?",
    lineB: "Smooth naman kapag walang nag-beating the red light!",
    followA: "Copy chief! Pagsabihan ko rin yung mga rider sa bay.",
  },
  {
    speakerA: "ate-lorna",
    speakerB: "mateo-campfire",
    lineA: "Mateo! Ang ganda ng tugtog mo diyan sa campfire!",
    lineB: "Salamat Ate Lorna! Request ka lang ng Eraserheads!",
    followA: "Sige, With a Smile naman mamayang uwian!",
  },
  {
    speakerA: "mateo-campfire",
    speakerB: "ate-lorna",
    lineA: "Ate Lorna, may natupad na ba sa Wishing Pond wish mo?",
    lineB: "Oo! Sabi ko sana ma-approve agad photos ng mga intern!",
  },
  {
    speakerA: "coach-rico",
    speakerB: "kenji-coffee",
    lineA: "Kenji! Puro ka kape, laro muna tayo 1v1 dito sa court!",
    lineB: "Wait Coach, tapusin ko lang 'tong commit tapos dunk kita!",
    followA: "Hahaha sige ha, abangan kita sa 3-point line!",
  },
  {
    speakerA: "tricia-jabili",
    speakerB: "barker-bong",
    lineA: "Kuya Bong! Pasabay ng 1pc Chickenjoy mamaya?",
    lineB: "Aba syempre! Basta may extra gravy at Peach Mango Pie!",
  },
  {
    speakerA: "jessa-gym",
    speakerB: "tricia-jabili",
    lineA: "Tricia, burn muna tayo calories sa Moby Gym before Jabili!",
    lineB: "Deal! 10 minutes treadmill tapos 2pc Spicy Chickenjoy agad!",
    followA: "Hahaha balance is key daw!",
  },
  {
    speakerA: "kenji-coffee",
    speakerB: "coach-rico",
    lineA: "Coach, ang lupit na nung bagong malawak na court ah!",
    lineB: "Oo! Masarap na mag-drive at mag-fadeaway sa wings!",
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
        "Tawagin natin si Officer Marco pag may nag-beat ng red light!",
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
        "Ang pogi nung Supersport R15, ingat lang sa 30 KPH limit kay Officer Marco!",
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
        "Kape mode! Solid yung Iced Spanish Latte sa Starsbak ngayon!",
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

  // Natural open-ended fallback so NPCs ALWAYS feel conversational and responsive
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

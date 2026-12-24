import type { WorldAvatarStyle, WorldShowcasePropId } from "@/lib/world/types";

export type TownNpcId =
  | "enforcer-marco"
  | "barker-bong"
  | "ate-lorna"
  | "kenji-coffee"
  | "tricia-jabili"
  | "coach-rico"
  | "mateo-campfire"
  | "jessa-gym"
  | "aling-nena"
  | "barista-chloe"
  | "intern-paolo";

export interface NpcFavoriteTreat {
  readonly label: string;
  readonly propId: WorldShowcasePropId;
  readonly keywords: readonly string[];
}

export interface TownNpcSpec {
  readonly id: TownNpcId;
  readonly name: string;
  readonly roleTitle: string;
  readonly bio: string;
  readonly homeWx: number;
  readonly homeWy: number;
  readonly patrolRadiusPx: number;
  readonly baseYaw: number;
  readonly style: WorldAvatarStyle;
  readonly favoriteTreat: NpcFavoriteTreat;
  readonly ambientLines: readonly string[];
  readonly greetLines: readonly string[];
  readonly tropaLines: readonly string[];
  readonly bestieLines: readonly string[];
}

export const TOWN_NPC_SPECS: readonly TownNpcSpec[] = [
  {
    id: "enforcer-marco",
    name: "Officer Johnny Sins",
    roleTitle: "LTO Traffic Enforcer",
    bio: "Keeps OJT Ring Road safe from open-pipe kamote riders while secretly hunting for the best iced coffee.",
    homeWx: 960,
    homeWy: 1244,
    patrolRadiusPx: 26,
    baseYaw: Math.PI * 0.85,
    style: { shirtColor: "#EAB308", skinColor: "#D99F78", accessory: "cap" },
    favoriteTreat: {
      label: "Iced Coffee",
      propId: "iced-coffee",
      keywords: ["coffee", "kape", "latte", "espresso"],
    },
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
    tropaLines: [
      "Uy tropa! Sige na nga, exempted ka sa random inspection today—basta naka-helmet!",
      "Kamusta shift? Pag may kamote sa kanto, sabihan mo lang ako agad.",
    ],
    bestieLines: [
      "Bossing! Ikaw lang pinagkakatiwalaan ko sa Ring Road—tara kape pagkatapos ng shift ko!",
      "Solid ka talaga! Kung may OJT emergency, escort pa kita hanggang Studio!",
    ],
  },
  {
    id: "barker-bong",
    name: "Kuya Burat",
    roleTitle: "Bayan Terminal Barker",
    bio: "Knows every commuter, jeepney schedule, and rumor on the island before it hits the bulletin board.",
    homeWx: 1042,
    homeWy: 1554,
    patrolRadiusPx: 30,
    baseYaw: 0.1,
    style: { shirtColor: "#2563EB", skinColor: "#C88B65", accessory: "none" },
    favoriteTreat: {
      label: "Malunggay Pandesal",
      propId: "malunggay-pandesal",
      keywords: ["pandesal", "bread", "tinapay", "coke", "kape"],
    },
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
    tropaLines: [
      "Uy tropa! Reserbado na yung front seat sa jeep para sa'yo!",
      "Balita ko may nagpa-coffee run sa Starsbak, sabay na tayo mamaya!",
    ],
    bestieLines: [
      "VIP passenger ng Bayan Terminal! Kahit saan mo gusto bumaba, sasabihan ko si Manong!",
      "Bestie! Pag na-regular ka sa OJT, libre mo ako ng 2pc Chickenjoy ha!",
    ],
  },
  {
    id: "ate-lorna",
    name: "Ate Ubang",
    roleTitle: "Wishing Plaza Regular",
    bio: "Warm neighborhood tita who cheers on every intern and tracks everyone's Wishing Pond fortunes.",
    homeWx: 1460,
    homeWy: 1468,
    patrolRadiusPx: 34,
    baseYaw: 1.2,
    style: { shirtColor: "#EC4899", skinColor: "#E5B293", accessory: "sunhat" },
    favoriteTreat: {
      label: "Ilocos Empanada",
      propId: "ilocos-empanada",
      keywords: ["empanada", "pie", "merienda", "meryenda", "food"],
    },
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
    tropaLines: [
      "Aba, kumain ka na ba? Wag puro code, baka magka-ulcer ka!",
      "Nakita kita kanina sa Studio—proud na proud ako sa sipag mo!",
    ],
    bestieLines: [
      "Anak! Nag-wish ako sa Wishing Pond na sana smooth defense at deployment mo!",
      "Kahit anong oras ka pagod, upo ka lang dito sa tabi ko sa plaza.",
    ],
  },
  {
    id: "kenji-coffee",
    name: "Bengkong",
    roleTitle: "Starsbak Coffee Regular",
    bio: "Senior dev who lives on Iced Spanish Lattes, ships clean commits, and secretly loses 1v1s to Coach Lebron.",
    homeWx: 2770,
    homeWy: 1960,
    patrolRadiusPx: 26,
    baseYaw: -0.6,
    style: { shirtColor: "#15803D", skinColor: "#F1C6A8", accessory: "glasses" },
    favoriteTreat: {
      label: "Iced Spanish Latte",
      propId: "iced-coffee",
      keywords: ["coffee", "latte", "starsbak", "kape", "matcha"],
    },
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
    tropaLines: [
      "Uy dev buddy! Na-push mo na ba PR mo? Kape muna tayo bago mag-review!",
      "Si Chloe lagi may secret recipe sa Starsbak—sabihin mo kilala mo ako!",
    ],
    bestieLines: [
      "Solid coding partner! Pag kailangan mo ng rubber duck sa bug, hanapin mo lang ako!",
      "Bestie! Pag natapos 486 hours mo, sagot ko unang celebratory latte!",
    ],
  },
  {
    id: "tricia-jabili",
    name: "Ayessa",
    roleTitle: "Jabili Lunch Squad",
    bio: "Official lunch organizer of the island—never forgets extra gravy and keeps everyone's morale high.",
    homeWx: 420,
    homeWy: 1960,
    patrolRadiusPx: 28,
    baseYaw: -0.8,
    style: { shirtColor: "#DC2626", skinColor: "#F3CBB0", accessory: "beanie" },
    favoriteTreat: {
      label: "Jabili Chickenjoy Meal",
      propId: "hotdog",
      keywords: ["jabili", "chicken", "chickenjoy", "gravy", "pie", "spag"],
    },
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
    tropaLines: [
      "Tropa! In-orderan na kita ng extra gravy sa isip ko—tara kain!",
      "Pinipilit ako ni Jessa mag-gym muna bago Jabili, samahan mo ko!",
    ],
    bestieLines: [
      "Lunch bestie for life! Walang iwanan sa 12 PM rush, may reserved table tayo!",
      "Kung stress ka sa OJT, 2pc Spicy + Peach Mango Pie lang katapat niyan!",
    ],
  },
  {
    id: "coach-rico",
    name: "Coach Lebron",
    roleTitle: "Full-Court Streetball Scout",
    bio: "Runs the island hoops court with high energy and scouts interns for spontaneous 1v1 and 3v3 runs.",
    homeWx: 1900,
    homeWy: 1910,
    patrolRadiusPx: 28,
    baseYaw: 1.4,
    style: { shirtColor: "#1D4ED8", skinColor: "#BE825E", accessory: "cap" },
    favoriteTreat: {
      label: "Cold Slurpee",
      propId: "slurpee",
      keywords: ["slurpee", "drink", "cold", "water", "tubig"],
    },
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
    tropaLines: [
      "Ayun! Starter ka na sa 5v5 squad ko! Warm up na sa perimeter!",
      "Sabihan mo si Bengkong, takot pa rin siya sa rematch namin!",
    ],
    bestieLines: [
      "MVP ng OJT Island! Kahit anong court, ikaw first pick ko!",
      "Grabe improvement ng footwork mo—tara 3-point shootout mamayang hapon!",
    ],
  },
  {
    id: "mateo-campfire",
    name: "Quintana",
    roleTitle: "Campfire Guitarist",
    bio: "Acoustic storyteller who turns sunset uwian hours into chill OPM jam sessions by the fire pit.",
    homeWx: 1490,
    homeWy: 2030,
    patrolRadiusPx: 22,
    baseYaw: 0.7,
    style: { shirtColor: "#D97706", skinColor: "#DFAD89", accessory: "none" },
    favoriteTreat: {
      label: "Coke Float",
      propId: "coke-float",
      keywords: ["coke", "float", "marshmallow", "coffee", "kape"],
    },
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
    tropaLines: [
      "Uy tropa! May bagong OPM chords ako—pakinggan mo mamayang sunset!",
      "Sabi ni Ate Ubang, kailangan daw ng 'With a Smile' para good vibes buong week.",
    ],
    bestieLines: [
      "Jamming partner! Reserved lagi yung best spot sa tabi ng apoy para sa'yo!",
      "Pag natapos na capstone at OJT mo, gagawan kita ng victory acoustic set!",
    ],
  },
  {
    id: "jessa-gym",
    name: "Jessa",
    roleTitle: "Moby Gym Runner",
    bio: "Fitness enthusiast who drags her friends to Moby Gym before rewarding everyone with Jabili.",
    homeWx: 280,
    homeWy: 690,
    patrolRadiusPx: 30,
    baseYaw: -0.4,
    style: { shirtColor: "#0D9488", skinColor: "#E8B796", accessory: "headphones" },
    favoriteTreat: {
      label: "Cold Slurpee / Recovery Drink",
      propId: "slurpee",
      keywords: ["slurpee", "protein", "shake", "drink", "coffee"],
    },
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
    tropaLines: [
      "Gym buddy! 10 reps lang muna tapos pwede na tayo mag-Jabili with Ayessa!",
      "Uy nice posture today! Halatang nag-stretch ka between commits!",
    ],
    bestieLines: [
      "Bestie! Sabay tayo sa outdoor turf sled push mamaya—walang atrasan!",
      "Solid consistency mo sa OJT at fitness, nakaka-inspire!",
    ],
  },
  {
    id: "aling-nena",
    name: "Aling Nena",
    roleTitle: "Sari-Sari Store Tindera",
    bio: "Heart of the barangay streetscape—keeps ice-cold softdrinks, merienda, and warm advice ready all day.",
    homeWx: 2486,
    homeWy: 822,
    patrolRadiusPx: 22,
    baseYaw: 0.0,
    style: { shirtColor: "#7C3AED", skinColor: "#DDA582", accessory: "sunhat" },
    favoriteTreat: {
      label: "Malunggay Pandesal",
      propId: "malunggay-pandesal",
      keywords: ["pandesal", "empanada", "merienda", "taho"],
    },
    ambientLines: [
      "Pabili po! Malamig na softdrinks, SkyFlakes, at kape!",
      "May ice-cold Coke sa plastic na may straw dito!",
      "Sino naghahanap ng mainit na merienda bago mag-clock in?",
      "Bawal utang today, bukas pwede—joke lang mga intern!",
      "Laging dumadaan si Paolo dito pag break time.",
      "Ingat sa pagtawid mga anak, dumaan na naman yung mabilis na motor!",
    ],
    greetLines: [
      "Uy anak! Pabili ng malamig na inumin? Pili ka lang!",
      "Kumusta OJT niyo sa Studio? Pahinga muna dito sa tindahan!",
      "Bagong stock yung SkyFlakes at malamig na soda, sakto sa init!",
    ],
    tropaLines: [
      "Suki! May free extra yelo ka lagi sa tindahan ko!",
      "Sabi ni Ate Ubang masipag ka daw—eto good vibes para sa shift mo!",
    ],
    bestieLines: [
      "Favorite suki ng barangay! Kahit uwian na, bukas pinto ni Aling Nena sa'yo!",
      "Pag graduate mo, balik ka pa rin dito para mag-kwento ha!",
    ],
  },
  {
    id: "barista-chloe",
    name: "Chloe",
    roleTitle: "Starsbak Head Barista",
    bio: "Crafts the island's best Iced Spanish Latte and remembers every intern's go-to caffeine order.",
    homeWx: 2945,
    homeWy: 1965,
    patrolRadiusPx: 24,
    baseYaw: 0.25,
    style: { shirtColor: "#047857", skinColor: "#F4CFB4", accessory: "glasses" },
    favoriteTreat: {
      label: "Ilocos Empanada",
      propId: "ilocos-empanada",
      keywords: ["empanada", "pandesal", "pie", "food", "snack"],
    },
    ambientLines: [
      "Fresh espresso pull! Iced Spanish Latte or Oat Matcha?",
      "Ang bango ng bagong roast sa Starsbak Reserve patio!",
      "Naka-tatlong refill na si Bengkong today, classic dev!",
      "Quiet morning vibes sa pergola—perfect pang-code review.",
      "Subukan niyo yung caramel cold brew bago mag-afternoon sprint!",
      "Lagi may bagong kwento dito sa Starsbak Reserve patio!",
    ],
    greetLines: [
      "Welcome to Starsbak Reserve! Usual Iced Spanish Latte ba?",
      "Hey intern! Need a caffeine boost for debugging?",
      "Pasok ka lang sa loob o tambay sa wooden pergola sa gilid!",
    ],
    tropaLines: [
      "Uy regular! Nilagyan ko na ng extra love yung latte recipe mo!",
      "Si Bengkong parang nakatira na dito sa patio, samahan mo siya!",
    ],
    bestieLines: [
      "Secret menu unlocked! Ask me anytime for a double-shot OJT survival brew!",
      "You're officially part of the Starsbak Reserve barkada!",
    ],
  },
  {
    id: "intern-paolo",
    name: "Paolo",
    roleTitle: "Fellow OJT Intern",
    bio: "Upbeat IT intern juggling daily logs, sprint tickets, and quick coffee/7-Evelyn runs with the squad.",
    homeWx: 1685,
    homeWy: 745,
    patrolRadiusPx: 26,
    baseYaw: 0.15,
    style: { shirtColor: "#0284C7", skinColor: "#E4B28F", accessory: "headphones" },
    favoriteTreat: {
      label: "Iced Coffee",
      propId: "iced-coffee",
      keywords: ["coffee", "kape", "slurpee", "jabili", "chicken"],
    },
    ambientLines: [
      "Wait, nag-push na ba ako sa main o sa feature branch?!",
      "486 hours challenge—kaya natin 'to squad!",
      "Sabay tayo mag-7-Evelyn slurpee run mamayang 3 PM!",
      "Ang linis na ng OJT Studio ngayon, sarap mag-lock in!",
      "Sana green lahat ng tests bago mag-uwian!",
      "Tara sabay tayo mag-log ng daily summary bago mag-5 PM!",
    ],
    greetLines: [
      "Yo co-intern! Kamusta daily log mo today?",
      "Tara sabay tayo mag-coffee break o Jabili mamaya!",
      "Na-try mo na ba mag-badminton o karting after shift?",
    ],
    tropaLines: [
      "Tropa! Sabay tayo mag-clock out mamayang 5 PM tapos campfire kay Quintana!",
      "Solid teamwork natin sa Studio—zero bugs streak today!",
    ],
    bestieLines: [
      "Day-one OJT bestie! Hanggang graduation at first tech job, solid tayo!",
      "Pag may mahirap na ticket, sabihan mo lang ako—pair program tayo!",
    ],
  },
];

export const TOWN_NPC_BY_ID: ReadonlyMap<TownNpcId, TownNpcSpec> = new Map(
  TOWN_NPC_SPECS.map((s) => [s.id, s]),
);

export {
  getNpcRelations,
  NPC_RELATIONSHIPS,
  type NpcRelationshipEdge,
  type NpcRelationshipKind,
} from "@/lib/world/npc/town-npc-relations";

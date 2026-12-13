"use client";

import {
  Coffee,
  Dumbbell,
  Play,
  Store,
  UtensilsCrossed,
  X,
} from "lucide-react";
import { getShopMinigames } from "@/lib/world/gym-minigames";
import type {
  WorldEmoteId,
  WorldShopZoneId,
  WorldShowcaseAnim,
  WorldShowcasePropId,
} from "@/lib/world/types";

export interface WorldShopActionPayload {
  shopLabel: string;
  speech: string;
  activityText: string;
  emote: WorldEmoteId;
  sfx: "coffee" | "chime";
  prop: WorldShowcasePropId;
  anim: WorldShowcaseAnim;
}

interface ShopItem {
  id: string;
  label: string;
  price: string;
  speech: (cupName: string) => string;
  activity: string;
  emote: WorldEmoteId;
  sfx: "coffee" | "chime";
  prop: WorldShowcasePropId;
  anim: WorldShowcaseAnim;
}

interface ShopConfig {
  title: string;
  badge: string;
  keeperName: string;
  greeting: (name: string) => string;
  accentClass: string;
  items: readonly ShopItem[];
}

function misspellCupName(name: string): string {
  const clean = name.trim() || "Intern";
  const swapped = clean
    .replace(/^K/i, "Q")
    .replace(/^C/i, "K")
    .replace(/u/i, "o")
    .replace(/i/i, "ee");
  return swapped === clean ? `${clean}h` : swapped;
}

const SHOP_CONFIGS: Record<WorldShopZoneId, ShopConfig> = {
  jabili: {
    title: "Jabili",
    badge: "Bida ang OJT",
    keeperName: "Chef Bee",
    greeting: (name) =>
      `Welcome in, ${name}! Order fresh Chickenjoy below or jump right into our kitchen, gravy bar, kiosk & mascot mini-games!`,
    accentClass: "text-red-500",
    items: [
      {
        id: "chickenjoy",
        label: "2pc Chickenjoy + Extra Gravy",
        price: "PHP 165",
        speech: () => "2pc Chickenjoy + unli gravy secured!",
        activity: "ordered 2pc Chickenjoy at Jabili",
        emote: "cheer",
        sfx: "chime",
        prop: "chicken-bucket",
        anim: "present",
      },
      {
        id: "bucket6",
        label: "6pc Chickenjoy Bucket (Team Share)",
        price: "PHP 449",
        speech: () => "6pc Chickenjoy Bucket for the OJT squad!",
        activity: "ordered a 6pc Chickenjoy Bucket at Jabili",
        emote: "cheer",
        sfx: "chime",
        prop: "chicken-bucket",
        anim: "present",
      },
      {
        id: "spag",
        label: "Jolly Spaghetti Solo",
        price: "PHP 62",
        speech: () => "Sweet-style Jolly Spag break!",
        activity: "grabbed Jolly Spaghetti at Jabili",
        emote: "cheer",
        sfx: "chime",
        prop: "spaghetti",
        anim: "present",
      },
      {
        id: "pie",
        label: "Peach Mango Pie (Lava Hot)",
        price: "PHP 48",
        speech: () => "Careful — Peach Mango Pie is 900C!",
        activity: "grabbed a Peach Mango Pie at Jabili",
        emote: "wave",
        sfx: "chime",
        prop: "pie",
        anim: "present",
      },
      {
        id: "yum",
        label: "Yumburger (Office Aroma)",
        price: "PHP 42",
        speech: () => "Sorry team, brought Yumburger inside!",
        activity: "brought Yumburger from Jabili",
        emote: "uwian",
        sfx: "chime",
        prop: "burger",
        anim: "present",
      },
      {
        id: "cokefloat",
        label: "Coke Float (Sundae Swirl)",
        price: "PHP 59",
        speech: () => "Ice-cold Jabili Coke Float secured!",
        activity: "grabbed a Coke Float at Jabili",
        emote: "coffee",
        sfx: "chime",
        prop: "coke-float",
        anim: "sip",
      },
    ],
  },
  starsbak: {
    title: "Starsbak",
    badge: "Iced Latte & Free Wi-Fi",
    keeperName: "Barista Bea",
    greeting: (name) => `Hi ${name}! Fresh espresso pulled — what drink are we crafting?`,
    accentClass: "text-emerald-600",
    items: [
      {
        id: "spanish",
        label: "Iced Spanish Latte",
        price: "PHP 195",
        speech: (cup) => `Starsbak wrote "${cup}" on my Spanish Latte!`,
        activity: "ordered Iced Spanish Latte at Starsbak",
        emote: "coffee",
        sfx: "coffee",
        prop: "iced-coffee",
        anim: "sip",
      },
      {
        id: "caramel",
        label: "Venti Caramel Macchiato",
        price: "PHP 210",
        speech: (cup) => `Caramel Macchiato for "${cup}" — ready to code!`,
        activity: "ordered Caramel Macchiato at Starsbak",
        emote: "coffee",
        sfx: "coffee",
        prop: "iced-coffee",
        anim: "sip",
      },
      {
        id: "matcha",
        label: "Matcha Cream Frappe",
        price: "PHP 205",
        speech: (cup) => `Matcha Frappe for "${cup}" secured!`,
        activity: "grabbed a Matcha Frappe at Starsbak",
        emote: "coffee",
        sfx: "coffee",
        prop: "matcha-frappe",
        anim: "sip",
      },
      {
        id: "coldbrew",
        label: "OT Cold Brew (Triple Shot)",
        price: "PHP 185",
        speech: () => "Triple-shot Cold Brew — zero sleep tonight.",
        activity: "ordered OT Cold Brew at Starsbak",
        emote: "focus",
        sfx: "coffee",
        prop: "iced-coffee",
        anim: "sip",
      },
    ],
  },
  "seven-evelyn": {
    title: "Seven Evelyn",
    badge: "24/7 Intern Survival",
    keeperName: "Kuya Jun",
    greeting: (name) =>
      `Welcome po, ${name}! Grab a Busog Meal below or jump into the Slurpee bar, Siopao steamer, City Café, CLiQQ kiosk & scanner!`,
    accentClass: "text-orange-500",
    items: [
      {
        id: "sisig",
        label: "Sisig Busog Meal",
        price: "PHP 55",
        speech: () => "Seven Evelyn Sisig Busog Meal hits different!",
        activity: "grabbed a Sisig Busog Meal at Seven Evelyn",
        emote: "cheer",
        sfx: "chime",
        prop: "busog-meal",
        anim: "present",
      },
      {
        id: "siopao",
        label: "Jumbo Siopao Asado",
        price: "PHP 49",
        speech: () => "Emergency Siopao Asado acquired!",
        activity: "grabbed Siopao Asado at Seven Evelyn",
        emote: "wave",
        sfx: "chime",
        prop: "siopao",
        anim: "present",
      },
      {
        id: "bigbite",
        label: "Big Bite Jumbo Hotdog",
        price: "PHP 39",
        speech: () => "Big Bite hotdog loaded with mustard & cheese!",
        activity: "grabbed a Big Bite Hotdog at Seven Evelyn",
        emote: "cheer",
        sfx: "chime",
        prop: "hotdog",
        anim: "present",
      },
      {
        id: "slurpee",
        label: "Slurpee Freeze Mountain",
        price: "PHP 45",
        speech: () => "Towering Blue Raspberry & Cherry Slurpee!",
        activity: "swirled a Slurpee at Seven Evelyn",
        emote: "cheer",
        sfx: "chime",
        prop: "slurpee",
        anim: "sip",
      },
      {
        id: "cityblends",
        label: "City Café French Vanilla",
        price: "PHP 39",
        speech: () => "PHP 39 City Café — peak OJT budget fuel!",
        activity: "poured City Café at Seven Evelyn",
        emote: "coffee",
        sfx: "coffee",
        prop: "espresso",
        anim: "sip",
      },
      {
        id: "biggulp",
        label: "Big Gulp Ice Cold",
        price: "PHP 45",
        speech: () => "Big Gulp refill complete!",
        activity: "got a Big Gulp at Seven Evelyn",
        emote: "cheer",
        sfx: "chime",
        prop: "big-gulp",
        anim: "sip",
      },
    ],
  },
  gym: {
    title: "Moby Gym",
    badge: "Strength & Conditioning",
    keeperName: "Coach Marcus",
    greeting: (name) =>
      `Ready to train, ${name}? Grab a shake here or walk up to any machine to play its workout mini-game!`,
    accentClass: "text-amber-500",
    items: [
      {
        id: "protein",
        label: "Moby Whey Protein Shake",
        price: "+20 NRG",
        speech: () => "Ice-cold Moby Whey shake — recovery locked in!",
        activity: "refueled at the Moby Gym protein bar",
        emote: "coffee",
        sfx: "chime",
        prop: "protein-shake",
        anim: "sip",
      },
      {
        id: "electrolyte",
        label: "Electrolyte Hydration Refill",
        price: "+15 HP",
        speech: () => "Hydrated and ready for the next set!",
        activity: "hydrated at Moby Gym",
        emote: "wave",
        sfx: "chime",
        prop: "protein-shake",
        anim: "sip",
      },
    ],
  },
};

interface WorldShopPanelProps {
  shopId: WorldShopZoneId;
  firstName: string;
  onSelect: (payload: WorldShopActionPayload) => void;
  onWalkToStation?: (stationId: string) => void;
  onClose: () => void;
}

export function WorldShopPanel({
  shopId,
  firstName,
  onSelect,
  onWalkToStation,
  onClose,
}: WorldShopPanelProps) {
  const cfg = SHOP_CONFIGS[shopId];
  const cupName = misspellCupName(firstName);
  const shopMinigames = getShopMinigames(shopId);

  const Icon =
    shopId === "jabili"
      ? UtensilsCrossed
      : shopId === "starsbak"
        ? Coffee
        : shopId === "seven-evelyn"
          ? Store
          : Dumbbell;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/45 p-3"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm overflow-hidden rounded-xl border border-border bg-surface text-foreground shadow-[var(--shadow-popover)]"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between border-b border-border px-4 py-3">
          <div className="flex items-center gap-2">
            <Icon className={`h-4 w-4 ${cfg.accentClass}`} aria-hidden="true" />
            <h2 className="text-sm font-semibold">{cfg.title}</h2>
            <span className="rounded-full bg-subtle px-2 py-0.5 font-mono text-[10px] text-muted-foreground">
              {cfg.badge}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={`Close ${cfg.title}`}
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="border-b border-border/70 bg-subtle/45 px-4 py-2.5">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-primary">
            {cfg.keeperName}
          </p>
          <p className="mt-0.5 text-xs text-foreground">
            {cfg.greeting(firstName)}
          </p>
        </div>

        <div className="max-h-[70dvh] space-y-3 overflow-y-auto p-3.5">
          {shopMinigames.length > 0 && onWalkToStation ? (
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {shopId === "gym" ? "Equipment Mini-Games" : "Interactive Stations"}
              </p>
              <div className="grid grid-cols-2 gap-1.5">
                {shopMinigames.map((game) => (
                  <button
                    key={game.id}
                    type="button"
                    onClick={() => {
                      onWalkToStation(game.stationId);
                      onClose();
                    }}
                    className="flex flex-col items-start gap-0.5 rounded-lg border border-border bg-canvas px-2.5 py-2 text-left transition-colors hover:border-primary/45 hover:bg-subtle"
                  >
                    <span className="inline-flex w-full items-center justify-between gap-1 text-[11px] font-semibold text-foreground">
                      <span className="truncate">{game.title}</span>
                      <Play className="h-3 w-3 shrink-0 text-primary" aria-hidden="true" />
                    </span>
                    <span className="font-mono text-[9.5px] text-muted-foreground">
                      {game.rewardBadge}
                    </span>
                  </button>
                ))}
              </div>
            </div>
          ) : null}

          <div className="space-y-1.5">
            {shopMinigames.length > 0 ? (
              <p className="font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
                {shopId === "gym" ? "Protein & Juice Bar" : "Counter Menu"}
              </p>
            ) : null}
            {cfg.items.map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelect({
                    shopLabel: cfg.title,
                    speech: item.speech(cupName),
                    activityText: item.activity,
                    emote: item.emote,
                    sfx: item.sfx,
                    prop: item.prop,
                    anim: item.anim,
                  });
                  onClose();
                }}
                className="flex w-full items-center justify-between gap-2 rounded-lg border border-border bg-canvas px-3 py-2 text-left transition-colors hover:bg-subtle"
              >
                <span className="text-xs font-medium text-foreground">
                  {item.label}
                </span>
                <span className="shrink-0 font-mono text-[10.5px] font-semibold text-muted-foreground tabular-nums">
                  {item.price}
                </span>
              </button>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}

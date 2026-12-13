"use client";

import {
  Check,
  Crown,
  Glasses,
  HardHat,
  Headphones,
  Shuffle,
  Snowflake,
  Sprout,
  Sun,
  User,
} from "lucide-react";
import type { WorldAccessoryId, WorldAvatarStyle } from "@/lib/world/types";
import { cn } from "@/lib/utils";

const SKIN_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#FBE3D3", name: "Porcelain" },
  { hex: "#F5D0B5", name: "Warm Sand" },
  { hex: "#DDA982", name: "Honey" },
  { hex: "#9E6B47", name: "Chestnut" },
];

const SHIRT_SWATCHES: ReadonlyArray<{ hex: string; name: string }> = [
  { hex: "#5B8DEF", name: "Cobalt" },
  { hex: "#47B881", name: "Mint" },
  { hex: "#F59E56", name: "Apricot" },
  { hex: "#9F7AEA", name: "Lavender" },
  { hex: "#EC6B99", name: "Rose" },
  { hex: "#38B2AC", name: "Teal" },
  { hex: "#E96B56", name: "Coral" },
  { hex: "#F2C94C", name: "Sunflower" },
  { hex: "#5E8B7E", name: "Sage" },
  { hex: "#334155", name: "Slate" },
];

const ACCESSORIES: ReadonlyArray<{
  id: WorldAccessoryId;
  label: string;
  icon: typeof User;
}> = [
  { id: "none", label: "Classic Hair", icon: User },
  { id: "headphones", label: "Headphones", icon: Headphones },
  { id: "cap", label: "Baseball Cap", icon: HardHat },
  { id: "glasses", label: "Glasses", icon: Glasses },
  { id: "sunhat", label: "Sun Hat", icon: Sun },
  { id: "beanie", label: "Knit Beanie", icon: Snowflake },
  { id: "sprout", label: "Leaf Sprout", icon: Sprout },
  { id: "crown", label: "486h Crown", icon: Crown },
];

function AvatarStylePreview({ style }: { style: WorldAvatarStyle }) {
  const showHair =
    style.accessory === "none" ||
    style.accessory === "glasses" ||
    style.accessory === "sprout" ||
    style.accessory === "crown" ||
    style.accessory === "headphones";

  return (
    <svg
      viewBox="0 0 88 88"
      className="h-14 w-14 shrink-0 overflow-visible"
      aria-hidden="true"
    >
      {/* Sweater body */}
      <path
        d="M20 84 C20 66, 30 58, 44 58 C58 58, 68 66, 68 84 Z"
        fill={style.shirtColor}
      />
      {/* White collar */}
      <ellipse cx="44" cy="60" rx="10" ry="3.5" fill="#FFFDF7" />
      {/* Blue OJT lanyard */}
      <path
        d="M36 60 L44 74 L52 60"
        fill="none"
        stroke="#2563EB"
        strokeWidth="2.4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="40" y="72" width="8" height="10" rx="1.5" fill="#FFFFFF" />
      <rect x="41.5" y="74" width="5" height="3.5" rx="0.8" fill="#38BDF8" />

      {/* Ears */}
      <circle cx="24" cy="43" r="4.5" fill={style.skinColor} />
      <circle cx="64" cy="43" r="4.5" fill={style.skinColor} />

      {/* Head */}
      <circle cx="44" cy="42" r="20" fill={style.skinColor} />

      {/* Hair crown & bangs */}
      {showHair ? (
        <g fill="#3B2F2F">
          <path d="M24 39 C24 24, 33 19, 44 19 C55 19, 64 24, 64 39 C61 31, 55 28, 44 28 C33 28, 27 31, 24 39 Z" />
          <ellipse cx="34" cy="29" rx="5.5" ry="3.5" />
          <ellipse cx="44" cy="28" rx="6" ry="3.8" />
          <ellipse cx="54" cy="29" rx="5.5" ry="3.5" />
        </g>
      ) : null}

      {/* Eyes, blush & smile */}
      <circle cx="37" cy="43" r="2.7" fill="#1E1B18" />
      <circle cx="51" cy="43" r="2.7" fill="#1E1B18" />
      <circle cx="36.2" cy="42.1" r="0.9" fill="#FFFFFF" />
      <circle cx="50.2" cy="42.1" r="0.9" fill="#FFFFFF" />
      <ellipse cx="32" cy="47.5" rx="3.2" ry="1.8" fill="#FB92A8" opacity="0.65" />
      <ellipse cx="56" cy="47.5" rx="3.2" ry="1.8" fill="#FB92A8" opacity="0.65" />
      <path
        d="M40.5 49 Q44 52 47.5 49"
        fill="none"
        stroke="#3B2F2F"
        strokeWidth="1.7"
        strokeLinecap="round"
      />

      {/* Accessories matched to three-avatar.ts */}
      {style.accessory === "headphones" ? (
        <g>
          <path
            d="M22 41 C22 21, 66 21, 66 41"
            fill="none"
            stroke="#1E293B"
            strokeWidth="4.2"
            strokeLinecap="round"
          />
          <rect x="17.5" y="36" width="6.5" height="13" rx="3" fill="#60A5FA" stroke="#334155" strokeWidth="1.5" />
          <rect x="64" y="36" width="6.5" height="13" rx="3" fill="#60A5FA" stroke="#334155" strokeWidth="1.5" />
          <path d="M21 48 Q28 53 35 52" fill="none" stroke="#1E293B" strokeWidth="1.8" strokeLinecap="round" />
        </g>
      ) : null}

      {style.accessory === "cap" ? (
        <g>
          <path d="M23 36 C23 20, 65 20, 65 36 Z" fill="#3B82F6" />
          <circle cx="44" cy="20" r="2.4" fill="#FFFDF7" />
          <rect x="39" y="25" width="10" height="5.5" rx="1.2" fill="#FFFDF7" />
          <path d="M22 35 Q44 41 66 35 Q44 31 22 35 Z" fill="#1D4ED8" />
        </g>
      ) : null}

      {style.accessory === "glasses" ? (
        <g>
          <circle cx="37" cy="43" r="5.6" fill="#E0F2FE" fillOpacity="0.35" stroke="#292524" strokeWidth="1.8" />
          <circle cx="51" cy="43" r="5.6" fill="#E0F2FE" fillOpacity="0.35" stroke="#292524" strokeWidth="1.8" />
          <line x1="42.6" y1="43" x2="45.4" y2="43" stroke="#292524" strokeWidth="1.8" />
        </g>
      ) : null}

      {style.accessory === "sunhat" ? (
        <g>
          <ellipse cx="44" cy="31" rx="28" ry="6" fill="#F3D28B" stroke="#E5BA68" strokeWidth="1.4" />
          <path d="M28 30 L31 18 C36 16, 52 16, 57 18 L60 30 Z" fill="#F3D28B" />
          <rect x="29" y="25.5" width="30" height="4.2" rx="1.5" fill="#FB7185" />
          <circle cx="58.5" cy="27.5" r="2.6" fill="#FB7185" />
        </g>
      ) : null}

      {style.accessory === "beanie" ? (
        <g>
          <circle cx="44" cy="14.5" r="5.2" fill="#FFFDF7" />
          <path d="M23 35 C23 18, 65 18, 65 35 Z" fill="#E07A5F" />
          <rect x="22" y="30" width="44" height="6.5" rx="3.2" fill="#F2CC8F" />
        </g>
      ) : null}

      {style.accessory === "sprout" ? (
        <g>
          <line x1="44" y1="21" x2="44" y2="10" stroke="#16A34A" strokeWidth="2.6" strokeLinecap="round" />
          <ellipse cx="37" cy="11" rx="7" ry="3.4" transform="rotate(-24 37 11)" fill="#4ADE80" />
          <ellipse cx="51" cy="11" rx="7" ry="3.4" transform="rotate(24 51 11)" fill="#4ADE80" />
          <circle cx="44" cy="9.5" r="2.2" fill="#FEF08A" />
        </g>
      ) : null}

      {style.accessory === "crown" ? (
        <g>
          <path d="M32 23 C34 15, 54 15, 56 23 Z" fill="#BE123C" />
          <path d="M30 25 L32 14 L39 20 L44 12 L49 20 L56 14 L58 25 Z" fill="#FACC15" stroke="#EAB308" strokeWidth="1" />
          <circle cx="36" cy="21.5" r="1.7" fill="#FB7185" />
          <circle cx="44" cy="20.5" r="1.9" fill="#38BDF8" />
          <circle cx="52" cy="21.5" r="1.7" fill="#34D399" />
        </g>
      ) : null}
    </svg>
  );
}

interface WorldMenuStyleTabProps {
  selfStyle: WorldAvatarStyle;
  onChangeStyle: (next: WorldAvatarStyle) => void;
}

export function WorldMenuStyleTab({
  selfStyle,
  onChangeStyle,
}: WorldMenuStyleTabProps) {
  const activeAccessory =
    ACCESSORIES.find((a) => a.id === selfStyle.accessory) ?? ACCESSORIES[0]!;
  const activeShirt =
    SHIRT_SWATCHES.find((s) => s.hex.toLowerCase() === selfStyle.shirtColor.toLowerCase())
      ?.name ?? "Custom";

  function handleRandomize() {
    const nextSkin =
      SKIN_SWATCHES[Math.floor(Math.random() * SKIN_SWATCHES.length)]!.hex;
    const nextShirt =
      SHIRT_SWATCHES[Math.floor(Math.random() * SHIRT_SWATCHES.length)]!.hex;
    const nextAccessory =
      ACCESSORIES[Math.floor(Math.random() * ACCESSORIES.length)]!.id;
    onChangeStyle({
      skinColor: nextSkin,
      shirtColor: nextShirt,
      accessory: nextAccessory,
    });
  }

  return (
    <div className="space-y-4">
      {/* Live Avatar Preview Card */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-border bg-canvas p-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <div className="flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-lg border border-border/70 bg-subtle/70">
            <AvatarStylePreview style={selfStyle} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-xs font-semibold text-foreground">
              {activeAccessory.label}
            </p>
            <p className="mt-0.5 flex items-center gap-1.5 font-mono text-[10.5px] text-muted-foreground">
              <span
                className="h-2.5 w-2.5 rounded-full border border-black/15"
                style={{ backgroundColor: selfStyle.shirtColor }}
              />
              <span className="truncate">{activeShirt}</span>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={handleRandomize}
          aria-label="Randomize look"
          title="Randomize look"
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-border bg-surface px-2.5 font-mono text-[11px] font-medium text-foreground transition-[transform,background-color] duration-150 ease-[var(--ease-out)] active:scale-[0.96] motion-reduce:active:scale-100 [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
        >
          <Shuffle className="h-3.5 w-3.5 text-primary" aria-hidden="true" />
          <span>Shuffle</span>
        </button>
      </div>

      {/* Skin Tone */}
      <section className="space-y-2">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Skin Tone
        </p>
        <div className="grid grid-cols-4 gap-2">
          {SKIN_SWATCHES.map(({ hex, name }) => {
            const selected =
              selfStyle.skinColor.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                aria-label={`Skin tone: ${name}`}
                aria-pressed={selected}
                title={name}
                onClick={() => onChangeStyle({ ...selfStyle, skinColor: hex })}
                style={{ backgroundColor: hex }}
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg border transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-foreground ring-2 ring-foreground/25 ring-offset-2 ring-offset-surface"
                    : "border-black/15 opacity-90 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100",
                )}
              >
                {selected ? (
                  <Check
                    className="h-3.5 w-3.5 text-zinc-900 drop-shadow-[0_1px_1px_rgba(255,255,255,0.65)]"
                    strokeWidth={2.5}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* Cozy Sweater */}
      <section className="space-y-2">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Sweater
        </p>
        <div className="grid grid-cols-5 gap-2">
          {SHIRT_SWATCHES.map(({ hex, name }) => {
            const selected =
              selfStyle.shirtColor.toLowerCase() === hex.toLowerCase();
            return (
              <button
                key={hex}
                type="button"
                aria-label={`Sweater color: ${name}`}
                aria-pressed={selected}
                title={name}
                onClick={() => onChangeStyle({ ...selfStyle, shirtColor: hex })}
                style={{ backgroundColor: hex }}
                className={cn(
                  "flex h-9 items-center justify-center rounded-lg border border-black/10 transition-transform duration-150 ease-[var(--ease-out)] active:scale-[0.95] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "ring-2 ring-foreground ring-offset-2 ring-offset-surface"
                    : "opacity-85 [@media(hover:hover)_and_(pointer:fine)]:hover:opacity-100",
                )}
              >
                {selected ? (
                  <Check
                    className="h-3.5 w-3.5 text-white drop-shadow-[0_1px_2px_rgba(0,0,0,0.45)]"
                    strokeWidth={2.6}
                    aria-hidden="true"
                  />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      {/* 3D Hat & Accessory */}
      <section className="space-y-2">
        <p className="px-0.5 font-mono text-[10px] font-semibold uppercase tracking-wider text-muted-foreground">
          Hat &amp; Accessory
        </p>
        <div className="grid grid-cols-2 gap-1.5">
          {ACCESSORIES.map(({ id, label, icon: Icon }) => {
            const selected = selfStyle.accessory === id;
            return (
              <button
                key={id}
                type="button"
                aria-pressed={selected}
                onClick={() => onChangeStyle({ ...selfStyle, accessory: id })}
                className={cn(
                  "flex h-9 items-center justify-between gap-2 rounded-lg border px-2.5 text-left text-xs font-medium transition-[transform,background-color,border-color,color] duration-150 ease-[var(--ease-out)] active:scale-[0.97] motion-reduce:active:scale-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring",
                  selected
                    ? "border-primary bg-primary/12 text-primary"
                    : "border-border bg-canvas text-foreground [@media(hover:hover)_and_(pointer:fine)]:hover:bg-subtle",
                )}
              >
                <span className="flex min-w-0 items-center gap-2">
                  <Icon
                    className={cn(
                      "h-3.5 w-3.5 shrink-0",
                      selected ? "text-primary" : "text-muted-foreground",
                    )}
                    aria-hidden="true"
                  />
                  <span className="truncate">{label}</span>
                </span>
                {selected ? (
                  <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
                ) : null}
              </button>
            );
          })}
        </div>
      </section>
    </div>
  );
}

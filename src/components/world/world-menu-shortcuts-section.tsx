"use client";

const FOOT_SHORTCUTS: ReadonlyArray<{ label: string; keys: string }> = [
  { label: "Move", keys: "W A S D" },
  { label: "Sprint", keys: "Shift" },
  { label: "Jump / Hop", keys: "Space" },
  { label: "Interact", keys: "E" },
  { label: "1st-Person View", keys: "V" },
  { label: "Full View", keys: "F" },
  { label: "Team Chat", keys: "/" },
  { label: "Island Menu", keys: "M" },
  { label: "Emotes", keys: "1 – 8" },
];

const VEHICLE_SHORTCUTS: ReadonlyArray<{ label: string; keys: string }> = [
  { label: "Throttle / Gas", keys: "W / ↑" },
  { label: "Brake / Reverse", keys: "S / ↓" },
  { label: "Drift Handbrake / Kart Boost", keys: "Space" },
  { label: "Shift Gear / Y-Shift", keys: "Q / E" },
  { label: "Neutral / Reverse", keys: "N / R" },
  { label: "Turn Signals / High Beam", keys: "Z / C / L" },
  { label: "Ride Mode / Horn", keys: "X / H" },
  { label: "Park / Dismount", keys: "F" },
];

function ShortcutGroup({
  title,
  items,
}: {
  title: string;
  items: ReadonlyArray<{ label: string; keys: string }>;
}) {
  return (
    <section>
      <h3 className="pb-2 text-xs font-semibold text-muted-foreground">
        {title}
      </h3>
      <div className="divide-y divide-border/60 border-t border-border/70">
        {items.map(({ label, keys }) => (
          <div
            key={label}
            className="flex items-center justify-between gap-3 py-2"
          >
            <span className="text-[13px] text-foreground">{label}</span>
            <kbd className="shrink-0 rounded-md border border-border bg-subtle/85 px-2 py-0.5 font-mono text-[11px] font-medium text-foreground">
              {keys}
            </kbd>
          </div>
        ))}
      </div>
    </section>
  );
}

export function WorldMenuShortcutsSection() {
  return (
    <div className="grid max-w-2xl grid-cols-1 gap-8 pt-1 md:grid-cols-2">
      <ShortcutGroup title="On Foot & Hub" items={FOOT_SHORTCUTS} />
      <ShortcutGroup title="Motorcycle & Kart" items={VEHICLE_SHORTCUTS} />
    </div>
  );
}

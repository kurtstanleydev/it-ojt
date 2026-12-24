"use client";

export function SteppedTachBar({
  rpm,
  minRpm,
  maxRpm,
  segments,
  redFromIdx,
  vvaIdx,
  activeColor,
}: {
  rpm: number;
  minRpm: number;
  maxRpm: number;
  segments: number;
  redFromIdx: number;
  vvaIdx?: number;
  activeColor: string;
}) {
  const norm = Math.max(0, Math.min(1, (rpm - minRpm) / Math.max(1, maxRpm - minRpm)));
  const lit = Math.round(norm * segments);
  return (
    <div className="flex items-end gap-[2px]">
      {Array.from({ length: segments }, (_, i) => {
        const isLit = i < lit;
        const isRed = i >= redFromIdx;
        const isVvaMark = vvaIdx !== undefined && i === vvaIdx;
        const h = i < 4 ? "h-1.5" : i < 10 ? "h-2" : "h-2.5";
        return (
          <span
            key={i}
            className={`${h} flex-1 rounded-[1px] transition-colors ${
              isLit
                ? isRed
                  ? "bg-red-500"
                  : activeColor
                : isRed
                  ? "bg-red-950/70"
                  : isVvaMark
                    ? "bg-amber-400/35"
                    : "bg-white/12"
            }`}
          />
        );
      })}
    </div>
  );
}

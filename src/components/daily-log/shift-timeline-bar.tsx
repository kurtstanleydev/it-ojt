import { cn } from "@/lib/utils";

interface ShiftTimelineBarProps {
  timeIn: string;
  timeOut: string;
  breakMinutes: number;
  compact?: boolean;
}

function parseMinutes(hhmm: string): number | null {
  const [hStr, mStr] = hhmm.split(":");
  const h = Number(hStr);
  const m = Number(mStr);
  if (!Number.isFinite(h) || !Number.isFinite(m)) return null;
  return h * 60 + m;
}

export function ShiftTimelineBar({
  timeIn,
  timeOut,
  breakMinutes,
  compact = false,
}: ShiftTimelineBarProps) {
  const startMin = parseMinutes(timeIn);
  const endMin = parseMinutes(timeOut);
  if (startMin === null || endMin === null || endMin <= startMin) {
    return null;
  }

  const totalSpan = endMin - startMin;
  const clampedBreak = Math.max(0, Math.min(breakMinutes, totalSpan));
  const breakPct = Math.round((clampedBreak / totalSpan) * 100);
  const workHalfPct = Math.max(0, Math.round((100 - breakPct) / 2));

  return (
    <div className={cn("space-y-1.5", compact && "space-y-1")}>
      <div
        aria-hidden="true"
        className={cn(
          "flex w-full overflow-hidden rounded-full bg-subtle",
          compact ? "h-1.5" : "h-2",
        )}
      >
        {breakPct > 0 ? (
          <>
            <span className="bg-primary" style={{ width: `${workHalfPct}%` }} />
            <span
              className="bg-border"
              style={{ width: `${Math.max(6, breakPct)}%` }}
            />
            <span className="flex-1 bg-primary" />
          </>
        ) : (
          <span className="w-full bg-primary" />
        )}
      </div>
      {!compact ? (
        <div className="flex items-center justify-between font-mono text-[10.5px] text-muted-foreground tabular-nums">
          <span>{timeIn.slice(0, 5)}</span>
          {clampedBreak > 0 ? <span>{clampedBreak}m break</span> : null}
          <span>{timeOut.slice(0, 5)}</span>
        </div>
      ) : null}
    </div>
  );
}

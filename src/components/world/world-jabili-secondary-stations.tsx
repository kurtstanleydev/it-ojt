"use client";

import { Flame, Trash2, UtensilsCrossed } from "lucide-react";
import { Button } from "@/components/ui/button";
import { StoreModalShell } from "@/components/world/world-store-ui";
import type { StoreSessionState } from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

export function JabiliSecondaryStations({
  mode,
  session,
  isOrderReady,
  onPumpGravy,
  onToggleCondiment,
  onClaygoReturn,
  onWalkToStation,
  onClose,
}: {
  mode: "jabili-gravy" | "jabili-kitchen";
  session: StoreSessionState;
  isOrderReady: boolean;
  onPumpGravy: () => void;
  onToggleCondiment: (kind: "ketchup" | "utensils") => void;
  onClaygoReturn: () => void;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}) {
  if (mode === "jabili-gravy") {
    return (
      <StoreModalShell
        title="Unli Gravy & CLAYGO Island"
        icon={UtensilsCrossed}
        iconClassName="text-[#E31837]"
        walletBalance={session.walletBalance}
        onClose={onClose}
      >
        <div className="space-y-3 p-4">
          <div className="rounded-xl border border-border bg-canvas p-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <p className="text-xs font-bold">Unlimited Hot Gravy Dispenser</p>
                <p className="font-mono text-[10.5px] text-muted-foreground">
                  On tray: {session.gravySaucers} saucer{session.gravySaucers === 1 ? "" : "s"}
                </p>
              </div>
              <Button
                type="button"
                size="sm"
                onClick={onPumpGravy}
                className="h-8 bg-[#E31837] text-white hover:bg-[#E31837]/90"
              >
                Pump Gravy
              </Button>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-2">
            {([
              { kind: "ketchup" as const, on: session.hasKetchup, yes: "Banana Ketchup Added", no: "+ Banana Ketchup" },
              { kind: "utensils" as const, on: session.hasUtensils, yes: "Spoon, Fork & Tissue", no: "+ Spoon, Fork & Tissue" },
            ]).map((c) => (
              <button
                key={c.kind}
                type="button"
                onClick={() => onToggleCondiment(c.kind)}
                className={cn(
                  "rounded-xl border px-3 py-2.5 text-left text-xs font-semibold transition-colors",
                  c.on
                    ? "border-[#E31837]/50 bg-[#E31837]/10 text-[#E31837]"
                    : "border-border bg-canvas hover:bg-subtle",
                )}
              >
                {c.on ? c.yes : c.no}
              </button>
            ))}
          </div>

          {session.hasEmptyTray ? (
            <Button
              type="button"
              variant="outline"
              onClick={() => {
                onClaygoReturn();
                onClose();
              }}
              className="h-9 w-full border-emerald-500/40 text-emerald-600 hover:bg-emerald-500/10"
            >
              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              CLAYGO · Return Empty Tray
            </Button>
          ) : null}
        </div>
      </StoreModalShell>
    );
  }

  return (
    <StoreModalShell
      title="Open Kitchen Pass"
      icon={Flame}
      iconClassName="text-[#E31837]"
      walletBalance={session.walletBalance}
      onClose={onClose}
    >
      <div className="space-y-3 p-4">
        <div className="grid grid-cols-2 gap-2 font-mono text-[11px]">
          <div className="rounded-xl border border-border bg-canvas p-2.5">
            <p className="text-[10px] text-muted-foreground">CHICKENJOY FRYER</p>
            <p className="mt-0.5 font-semibold text-amber-600">175°C · Crisp Batch</p>
          </div>
          <div className="rounded-xl border border-border bg-canvas p-2.5">
            <p className="text-[10px] text-muted-foreground">PIE DECK OVEN</p>
            <p className="mt-0.5 font-semibold text-[#E31837]">Fresh Peach Mango</p>
          </div>
        </div>
        <div className="rounded-xl border border-border bg-subtle/50 px-3 py-2.5 text-xs">
          {session.pendingOrder ? (
            <p>
              Order <span className="font-mono font-bold">#{session.pendingOrder.orderNumber}</span>{" "}
              is {isOrderReady ? "ready at the Claim Counter!" : "freshly frying now."}
            </p>
          ) : (
            <p className="text-muted-foreground">
              No active ticket — place an order at the Self-Order Kiosk.
            </p>
          )}
        </div>
        <div className="flex gap-2">
          <Button
            type="button"
            size="sm"
            className="h-9 flex-1 bg-[#E31837] text-white hover:bg-[#E31837]/90"
            onClick={() => {
              onWalkToStation("jabili-kiosk-station");
              onClose();
            }}
          >
            Self-Order Kiosk
          </Button>
          {session.pendingOrder && isOrderReady ? (
            <Button
              type="button"
              size="sm"
              variant="outline"
              className="h-9 flex-1"
              onClick={() => {
                onWalkToStation("jabili-claim-station");
                onClose();
              }}
            >
              Claim Tray
            </Button>
          ) : null}
        </div>
      </div>
    </StoreModalShell>
  );
}

"use client";

import { ArrowLeft, Home, Search, X } from "lucide-react";
import { useState } from "react";
import {
  CLIQQ_FEATURED_PICKS,
  CLIQQ_SERVICES,
  PROVIDERS_BY_SERVICE,
  type CliqqProvider,
  type CliqqStep,
  type PrintedSlipMeta,
} from "@/components/world/world-seven-cliqq-data";
import {
  CliqqConfirmView,
  CliqqInputView,
  CliqqSlipView,
} from "@/components/world/world-seven-cliqq-steps";
import { StoreProductImage } from "@/components/world/world-store-ui";
import {
  getStoreCatalogItem,
  type StoreCatalogItem,
  type StoreCliqqSlip,
  type StoreSessionState,
} from "@/lib/world/store-experience";
import { cn } from "@/lib/utils";

interface WorldSevenCliqqKioskProps {
  session: StoreSessionState;
  onAddBasket: (itemId: string) => void;
  onPrintCliqqSlip: (
    service: StoreCliqqSlip["service"],
    detail: string,
    amount: number,
  ) => void;
  onWalkToStation: (stationId: string) => void;
  onClose: () => void;
}

export function WorldSevenCliqqKiosk({
  session,
  onAddBasket,
  onPrintCliqqSlip,
  onWalkToStation,
  onClose,
}: WorldSevenCliqqKioskProps) {
  const [step, setStep] = useState<CliqqStep>("home");
  const [service, setService] = useState<StoreCliqqSlip["service"]>("E-Load");
  const [provider, setProvider] = useState<CliqqProvider | null>(null);
  const [search, setSearch] = useState("");
  const [accountNumber, setAccountNumber] = useState("");
  const [selectedPreset, setSelectedPreset] = useState<{
    label: string;
    amount: number;
  } | null>(null);
  const [printedMeta, setPrintedMeta] = useState<PrintedSlipMeta | null>(null);

  const providers = PROVIDERS_BY_SERVICE[service].filter((p) =>
    p.name.toLowerCase().includes(search.trim().toLowerCase()),
  );
  const latestSlip = session.cliqqSlips[session.cliqqSlips.length - 1] ?? null;
  const featuredItems = CLIQQ_FEATURED_PICKS.map((id) =>
    getStoreCatalogItem(id),
  ).filter((it): it is StoreCatalogItem => it !== null);

  function pressKeypad(key: string) {
    if (key === "CLR") {
      setAccountNumber("");
      return;
    }
    if (key === "DEL") {
      setAccountNumber((prev) => prev.slice(0, -1));
      return;
    }
    setAccountNumber((prev) => (prev.length < 13 ? prev + key : prev));
  }

  function handleConfirmPrint() {
    if (!provider || !selectedPreset) return;
    const detail = `${provider.name} · ${selectedPreset.label} (${accountNumber.slice(-4)})`;
    onPrintCliqqSlip(service, detail, selectedPreset.amount);
    setPrintedMeta({
      providerName: provider.name,
      account: accountNumber,
      label: selectedPreset.label,
      amount: selectedPreset.amount,
      service,
    });
    setStep("slip");
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Authentic 7-Eleven Tri-Stripe Bar (Orange / Green / Red) */}
      <div className="grid h-1.5 shrink-0 grid-cols-3">
        <div className="bg-[#F48120]" />
        <div className="bg-[#008163]" />
        <div className="bg-[#EE2526]" />
      </div>

      <header className="flex shrink-0 items-center justify-between gap-2 border-b border-border bg-surface px-4 py-2.5">
        <div className="flex min-w-0 items-center gap-2.5">
          <span className="inline-flex h-7 items-center rounded-md bg-[#008163] px-2 font-mono text-xs font-black tracking-tight text-white">
            CLiQQ
          </span>
          <div className="min-w-0">
            <h2 className="truncate text-sm font-bold text-foreground">
              Seven Evelyn Self-Service Kiosk
            </h2>
            <p className="font-mono text-[10px] text-muted-foreground">
              {step === "home"
                ? "Select a service to print a payment barcode"
                : `${service}${provider ? ` / ${provider.name}` : ""}`}
            </p>
          </div>
        </div>

        <div className="flex shrink-0 items-center gap-1.5">
          {step !== "home" ? (
            <button
              type="button"
              onClick={() => setStep("home")}
              aria-label="CLiQQ Home"
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 font-mono text-[11px] font-semibold text-foreground active:scale-[0.95]"
            >
              <Home className="h-3.5 w-3.5 text-[#008163]" aria-hidden="true" />
              <span className="hidden sm:inline">Home</span>
            </button>
          ) : null}
          <span className="rounded-full bg-subtle px-2.5 py-1 font-mono text-[10.5px] font-bold tabular-nums">
            ₱{session.walletBalance.toLocaleString()}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CLiQQ Kiosk"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-muted-foreground hover:bg-subtle hover:text-foreground"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      </header>

      {step === "home" ? (
        <div className="min-h-0 flex-1 space-y-5 overflow-y-auto p-4">
          <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
            {CLIQQ_SERVICES.map(({ service: svc, title, sub, color, icon: Icon }) => (
              <button
                key={svc}
                type="button"
                onClick={() => {
                  setService(svc);
                  setSearch("");
                  setProvider(null);
                  setStep("provider");
                }}
                className="group flex flex-col items-center justify-center gap-2.5 rounded-2xl border-2 border-border bg-canvas p-4 text-center transition-[transform,border-color] duration-150 active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#008163]"
              >
                <span
                  className={cn(
                    "flex h-12 w-12 items-center justify-center rounded-xl shadow-sm",
                    color,
                  )}
                >
                  <Icon className="h-6 w-6" aria-hidden="true" />
                </span>
                <div>
                  <p className="text-xs font-extrabold text-foreground sm:text-sm">
                    {title}
                  </p>
                  <p className="mt-0.5 text-[10.5px] text-muted-foreground">
                    {sub}
                  </p>
                </div>
              </button>
            ))}
          </div>

          <section className="space-y-2 border-t border-border pt-4">
            <div className="flex items-center justify-between">
              <p className="font-mono text-[10.5px] font-bold uppercase tracking-wider text-muted-foreground">
                CLiQQ In-Store Featured Picks
              </p>
              <span className="font-mono text-[10px] font-semibold text-[#008163]">
                Tap to add to basket
              </span>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
              {featuredItems.map((item) => {
                const qty = session.basket
                  .filter((b) => b.itemId === item.id)
                  .reduce((sum, b) => sum + b.qty, 0);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => onAddBasket(item.id)}
                    className="group relative flex flex-col overflow-hidden rounded-xl border border-border bg-canvas text-left transition-[transform,border-color] active:scale-[0.97] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#F48120]"
                  >
                    <StoreProductImage
                      src={item.image}
                      alt={item.shortName}
                      className="aspect-square w-full"
                    />
                    {qty > 0 ? (
                      <span className="absolute top-1.5 right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#008163] px-1 font-mono text-[10px] font-bold text-white tabular-nums">
                        {qty}
                      </span>
                    ) : null}
                    <div className="p-2">
                      <p className="truncate text-[11px] font-bold text-foreground">
                        {item.shortName}
                      </p>
                      <p className="font-mono text-[10.5px] font-bold text-[#F48120] tabular-nums">
                        ₱{item.price}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>
        </div>
      ) : null}

      {step === "provider" ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <div className="flex shrink-0 items-center gap-2 border-b border-border px-4 py-2.5">
            <button
              type="button"
              onClick={() => setStep("home")}
              className="inline-flex h-8 items-center gap-1 rounded-lg border border-border bg-canvas px-2.5 text-xs font-semibold active:scale-[0.96]"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Back
            </button>
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-muted-foreground" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${service} provider...`}
                className="h-8 w-full rounded-lg border border-border bg-canvas pr-3 pl-8 text-xs text-foreground focus:outline-none focus:ring-2 focus:ring-[#008163]"
              />
            </div>
          </div>

          <div className="grid min-h-0 flex-1 grid-cols-1 gap-2.5 overflow-y-auto p-4 sm:grid-cols-2">
            {providers.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setProvider(p);
                  setAccountNumber(p.defaultAccount);
                  setSelectedPreset(p.presets[0] ?? null);
                  setStep("input");
                }}
                className="flex h-20 items-center gap-3.5 rounded-2xl border-2 border-border bg-canvas px-4 text-left transition-[transform,border-color] active:scale-[0.98] [@media(hover:hover)_and_(pointer:fine)]:hover:border-[#008163]"
              >
                <span
                  className={cn(
                    "flex h-11 w-11 shrink-0 items-center justify-center rounded-xl font-mono text-sm font-black text-white",
                    p.color,
                  )}
                >
                  {p.name.slice(0, 2).toUpperCase()}
                </span>
                <div className="min-w-0">
                  <p className="truncate text-sm font-bold text-foreground">
                    {p.name}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{p.tag}</p>
                </div>
              </button>
            ))}
          </div>
        </div>
      ) : null}

      {step === "input" && provider ? (
        <CliqqInputView
          provider={provider}
          accountNumber={accountNumber}
          selectedPreset={selectedPreset}
          onChangeAccount={setAccountNumber}
          onSelectPreset={setSelectedPreset}
          onPressKeypad={pressKeypad}
          onBack={() => setStep("provider")}
          onNext={() => setStep("confirm")}
        />
      ) : null}

      {step === "confirm" && provider && selectedPreset ? (
        <CliqqConfirmView
          service={service}
          provider={provider}
          accountNumber={accountNumber}
          preset={selectedPreset}
          onEdit={() => setStep("input")}
          onConfirmPrint={handleConfirmPrint}
        />
      ) : null}

      {step === "slip" && printedMeta ? (
        <CliqqSlipView
          printedMeta={printedMeta}
          refCode={latestSlip?.refCode ?? "CLQ-4100"}
          onNewSlip={() => setStep("home")}
          onWalkToCounter={() => {
            onWalkToStation("shop-counter");
            onClose();
          }}
        />
      ) : null}

      {step === "home" ? (
        <div className="flex shrink-0 items-center justify-between gap-2 border-t border-border bg-subtle/40 px-4 py-2.5">
          <p className="text-[11px] font-medium text-muted-foreground">
            {session.cliqqSlips.length > 0
              ? `${session.cliqqSlips.length} barcode slip${session.cliqqSlips.length === 1 ? "" : "s"} ready for counter`
              : "Print barcode slip here, then pay at Kuya Jun's counter."}
          </p>
          {session.cliqqSlips.length > 0 || session.basket.length > 0 ? (
            <button
              type="button"
              onClick={() => {
                onWalkToStation("shop-counter");
                onClose();
              }}
              className="shrink-0 rounded-lg bg-[#F48120] px-3 py-1.5 font-mono text-[11px] font-bold text-white active:scale-[0.96]"
            >
              Pay at Counter
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  );
}

"use client";

import { Banknote, CheckCircle2, CreditCard, ShieldCheck, X } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { playBarcodeBeepSfx, playWorldChime } from "@/lib/world/sfx";
import { cn } from "@/lib/utils";

type AtmStep = "welcome" | "pin" | "menu" | "amount" | "balance" | "dispensing" | "receipt";

interface WorldSevenAtmModalProps {
  walletBalance: number;
  onWithdrawAtm: (amount: number) => void;
  onClose: () => void;
}

const WITHDRAW_PRESETS = [200, 500, 1000, 2000, 3000, 5000] as const;

export function WorldSevenAtmModal({
  walletBalance,
  onWithdrawAtm,
  onClose,
}: WorldSevenAtmModalProps) {
  const [step, setStep] = useState<AtmStep>("welcome");
  const [pin, setPin] = useState("");
  const [dispensedAmount, setDispensedAmount] = useState(0);
  const [newBalance, setNewBalance] = useState(walletBalance);
  const [traceNo, setTraceNo] = useState("486019");
  const pinTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (pinTimerRef.current !== null) window.clearTimeout(pinTimerRef.current);
    };
  }, []);

  useEffect(() => {
    if (step !== "dispensing") return;
    const id = window.setTimeout(() => {
      playWorldChime(920);
      setStep("receipt");
    }, 680);
    return () => window.clearTimeout(id);
  }, [step]);

  function startWithdrawal(amount: number) {
    playBarcodeBeepSfx();
    const updated = Math.min(9999, walletBalance + amount);
    setDispensedAmount(amount);
    setNewBalance(updated);
    setTraceNo(String(486000 + ((updated * 17 + amount) % 999)));
    onWithdrawAtm(amount);
    setStep("dispensing");
  }

  function pressPinKey(key: string) {
    playWorldChime(540);
    if (key === "CANCEL") {
      setPin("");
      setStep("welcome");
      return;
    }
    if (key === "CLEAR") {
      setPin("");
      return;
    }
    if (key === "ENTER") {
      if (pin.length >= 4) {
        playBarcodeBeepSfx();
        setStep("menu");
      }
      return;
    }
    const next = pin.length < 4 ? pin + key : pin;
    setPin(next);
    if (next.length === 4) {
      if (pinTimerRef.current !== null) window.clearTimeout(pinTimerRef.current);
      pinTimerRef.current = window.setTimeout(() => {
        pinTimerRef.current = null;
        playBarcodeBeepSfx();
        setStep("menu");
      }, 180);
    }
  }

  const leftKeys: ReadonlyArray<{ label: string; onClick?: () => void }> =
    step === "menu"
      ? [
          { label: "FAST ₱500", onClick: () => startWithdrawal(500) },
          { label: "FAST ₱1,000", onClick: () => startWithdrawal(1000) },
          { label: "BALANCE", onClick: () => setStep("balance") },
          { label: "EJECT CARD", onClick: onClose },
        ]
      : step === "amount"
        ? [
            { label: "₱200", onClick: () => startWithdrawal(200) },
            { label: "₱500", onClick: () => startWithdrawal(500) },
            { label: "₱1,000", onClick: () => startWithdrawal(1000) },
            { label: "BACK", onClick: () => setStep("menu") },
          ]
        : [
            { label: "" },
            { label: "" },
            { label: "" },
            step === "balance" ? { label: "MENU", onClick: () => setStep("menu") } : { label: "" },
          ];

  const rightKeys: ReadonlyArray<{ label: string; onClick?: () => void }> =
    step === "menu"
      ? [
          { label: "WITHDRAWAL", onClick: () => setStep("amount") },
          { label: "FAST ₱2,000", onClick: () => startWithdrawal(2000) },
          { label: "SAVINGS", onClick: () => setStep("amount") },
          { label: "EXIT", onClick: onClose },
        ]
      : step === "amount"
        ? [
            { label: "₱2,000", onClick: () => startWithdrawal(2000) },
            { label: "₱3,000", onClick: () => startWithdrawal(3000) },
            { label: "₱5,000", onClick: () => startWithdrawal(5000) },
            { label: "CANCEL", onClick: onClose },
          ]
        : [
            { label: "" },
            { label: "" },
            { label: "" },
            step === "balance" ? { label: "EJECT", onClick: onClose } : { label: "" },
          ];

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#1E242E] text-white">
      {/* Authentic 7-Eleven BancNet ATM Backlit Fascia Header */}
      <div className="grid h-1.5 shrink-0 grid-cols-3">
        <div className="bg-[#F48120]" />
        <div className="bg-[#008163]" />
        <div className="bg-[#EE2526]" />
      </div>

      <header className="flex shrink-0 items-center justify-between border-b border-white/10 bg-[#0F1B35] px-4 py-2.5">
        <div className="flex items-center gap-2.5">
          <span className="inline-flex h-7 items-center rounded bg-[#008163] px-2 font-mono text-xs font-black tracking-tight text-white">
            7-ATM
          </span>
          <div>
            <p className="text-xs font-extrabold tracking-wide text-white">
              SEVEN EVELYN 24/7 ATM
            </p>
            <p className="font-mono text-[9.5px] text-sky-300">
              BancNet · MegaLink · ₱0 OJT Partner Fee
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onClose}
          aria-label="Close ATM"
          className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>
      </header>

      {/* ATM Hardware Bezel + 8 Tactile Side Softkeys Flanking Navy LCD Screen */}
      <div className="min-h-0 flex-1 overflow-y-auto p-3.5 sm:p-4">
        <div className="grid grid-cols-[34px_1fr_34px] items-stretch gap-2 rounded-2xl border border-white/10 bg-[#2A3240] p-2.5 shadow-inner">
          {/* Left 4 Physical Bezel Keys */}
          <div className="flex flex-col justify-around py-4">
            {leftKeys.map((k, idx) => (
              <button
                key={`l-${idx}`}
                type="button"
                disabled={!k.onClick}
                onClick={k.onClick}
                aria-label={k.label || `Left ATM key ${idx + 1}`}
                className={cn(
                  "h-7 rounded border border-slate-500/80 bg-gradient-to-b from-slate-300 to-slate-400 shadow-xs transition-transform active:scale-95 disabled:opacity-35",
                )}
              />
            ))}
          </div>

          {/* High-Contrast BancNet ATM CRT/LCD Display */}
          <div className="relative flex min-h-[252px] flex-col justify-between overflow-hidden rounded-xl border-2 border-[#08142C] bg-[#0B2A64] p-3.5 font-mono text-white">
            <div className="flex items-center justify-between border-b border-sky-400/25 pb-1.5 text-[9.5px] text-sky-200">
              <span>TERM #711-0486</span>
              <span className="inline-flex items-center gap-1 text-emerald-300">
                <ShieldCheck className="h-3 w-3" aria-hidden="true" />
                EMV CHIP
              </span>
            </div>

            {step === "welcome" ? (
              <div className="my-auto space-y-3 py-3 text-center">
                <p className="text-xs font-black tracking-wider text-amber-300">
                  WELCOME TO SEVEN EVELYN ATM
                </p>
                <p className="text-[11px] text-sky-100">
                  Insert your OJT Debit Card to withdraw cash
                </p>
                <p className="text-[10px] text-sky-300 tabular-nums">
                  Current Cash on Hand: ₱{walletBalance.toLocaleString()}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    playBarcodeBeepSfx();
                    setPin("");
                    setStep("pin");
                  }}
                  className="mx-auto inline-flex items-center gap-2 rounded-lg border border-emerald-400/60 bg-emerald-600 px-4 py-2 text-xs font-black text-white transition-transform active:scale-95 hover:bg-emerald-500"
                >
                  <CreditCard className="h-4 w-4" aria-hidden="true" />
                  INSERT DEBIT CARD
                </button>
              </div>
            ) : null}

            {step === "pin" ? (
              <div className="my-auto space-y-3 py-2 text-center">
                <p className="text-xs font-black text-amber-300">
                  PLEASE ENTER YOUR 4-DIGIT PIN
                </p>
                <div className="flex justify-center gap-2">
                  {[0, 1, 2, 3].map((idx) => (
                    <span
                      key={idx}
                      className={cn(
                        "flex h-10 w-10 items-center justify-center rounded-md border-2 text-lg font-black",
                        pin.length > idx
                          ? "border-emerald-400 bg-emerald-500/20 text-white"
                          : "border-sky-400/50 bg-[#071D47] text-sky-400/40",
                      )}
                    >
                      {pin.length > idx ? "•" : "_"}
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    playBarcodeBeepSfx();
                    setPin("4860");
                    setStep("menu");
                  }}
                  className="text-[10px] font-bold text-sky-300 underline underline-offset-4 hover:text-white"
                >
                  Tap for quick PIN (••••)
                </button>
              </div>
            ) : null}

            {step === "menu" || step === "amount" ? (
              <div className="my-auto space-y-2 py-1">
                <p className="text-center text-[11px] font-black text-amber-300">
                  {step === "menu" ? "SELECT TRANSACTION" : "SELECT WITHDRAWAL AMOUNT"}
                </p>
                <div className="grid grid-cols-2 gap-x-3 gap-y-2">
                  {[0, 1, 2, 3].map((row) => {
                    const lk = leftKeys[row]!;
                    const rk = rightKeys[row]!;
                    return (
                      <div key={row} className="contents">
                        <button
                          type="button"
                          disabled={!lk.onClick}
                          onClick={lk.onClick}
                          className="flex h-8 items-center justify-start rounded border border-sky-300/35 bg-[#113A85] px-2 text-[10.5px] font-bold text-white transition-transform active:scale-95 hover:bg-[#194CA8] disabled:opacity-0"
                        >
                          ◂ {lk.label}
                        </button>
                        <button
                          type="button"
                          disabled={!rk.onClick}
                          onClick={rk.onClick}
                          className="flex h-8 items-center justify-end rounded border border-sky-300/35 bg-[#113A85] px-2 text-[10.5px] font-bold text-white transition-transform active:scale-95 hover:bg-[#194CA8] disabled:opacity-0"
                        >
                          {rk.label} ▸
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : null}

            {step === "balance" ? (
              <div className="my-auto space-y-2.5 py-2 text-center">
                <p className="text-[10.5px] font-bold text-sky-300">
                  OJT SAVINGS · AVAILABLE WALLET
                </p>
                <p className="text-3xl font-black text-emerald-300 tabular-nums">
                  ₱{walletBalance.toLocaleString()}
                </p>
                <div className="flex justify-center gap-2 pt-1">
                  <button
                    type="button"
                    onClick={() => setStep("amount")}
                    className="rounded border border-emerald-400/50 bg-emerald-600 px-3 py-1.5 text-[10.5px] font-bold"
                  >
                    Withdraw Cash
                  </button>
                  <button
                    type="button"
                    onClick={() => setStep("menu")}
                    className="rounded border border-sky-300/40 bg-[#113A85] px-3 py-1.5 text-[10.5px] font-bold"
                  >
                    Main Menu
                  </button>
                </div>
              </div>
            ) : null}

            {step === "dispensing" ? (
              <div className="my-auto space-y-2.5 py-4 text-center">
                <Banknote className="mx-auto h-8 w-8 animate-bounce text-emerald-300" aria-hidden="true" />
                <p className="text-xs font-black text-amber-300">
                  DISPENSING ₱{dispensedAmount.toLocaleString()}...
                </p>
                <p className="text-[10px] text-sky-200">
                  Please wait while bills are counted
                </p>
              </div>
            ) : null}

            {step === "receipt" ? (
              <div className="my-auto rounded-lg bg-white p-3 text-zinc-900 shadow-sm">
                <div className="flex items-center justify-between border-b border-dashed border-zinc-300 pb-1.5">
                  <span className="text-[10px] font-black text-[#008163]">
                    7-ELEVEN ATM RECEIPT
                  </span>
                  <CheckCircle2 className="h-3.5 w-3.5 text-emerald-600" aria-hidden="true" />
                </div>
                <div className="mt-2 space-y-1 text-[10.5px]">
                  <div className="flex justify-between">
                    <span className="text-zinc-500">TRACE NO</span>
                    <span className="font-bold tabular-nums">{traceNo}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-zinc-500">WITHDRAWN</span>
                    <span className="font-black text-[#008163] tabular-nums">
                      +₱{dispensedAmount.toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between border-t border-dashed border-zinc-300 pt-1">
                    <span className="text-zinc-500">NEW WALLET</span>
                    <span className="font-black tabular-nums">
                      ₱{newBalance.toLocaleString()}
                    </span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onClose}
                  className="mt-2.5 h-8 w-full rounded-md bg-[#008163] text-[11px] font-black text-white active:scale-95"
                >
                  TAKE CASH &amp; EJECT CARD
                </button>
              </div>
            ) : null}

            <div className="flex items-center justify-between border-t border-sky-400/20 pt-1 text-[9px] text-sky-300">
              <span>WALLET: ₱{walletBalance.toLocaleString()}</span>
              <span>24/7 ONLINE</span>
            </div>
          </div>

          {/* Right 4 Physical Bezel Keys */}
          <div className="flex flex-col justify-around py-4">
            {rightKeys.map((k, idx) => (
              <button
                key={`r-${idx}`}
                type="button"
                disabled={!k.onClick}
                onClick={k.onClick}
                aria-label={k.label || `Right ATM key ${idx + 1}`}
                className="h-7 rounded border border-slate-500/80 bg-gradient-to-b from-slate-300 to-slate-400 shadow-xs transition-transform active:scale-95 disabled:opacity-35"
              />
            ))}
          </div>
        </div>

        {/* Tactile Metallic PIN Pad + Card Reader & Cash Dispenser Slots */}
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-[1fr_140px]">
          <div className="grid grid-cols-4 gap-1.5 rounded-xl border border-white/10 bg-[#141922] p-2.5 font-mono">
            {(
              [
                "1", "2", "3", "CANCEL",
                "4", "5", "6", "CLEAR",
                "7", "8", "9", "ENTER",
                "", "0", "", "",
              ] as const
            ).map((key, idx) =>
              key ? (
                <button
                  key={`${key}-${idx}`}
                  type="button"
                  disabled={step !== "pin" && key !== "CANCEL"}
                  onClick={() => pressPinKey(key)}
                  className={cn(
                    "flex h-9 items-center justify-center rounded-md border text-[11px] font-black transition-transform active:scale-95 disabled:opacity-45",
                    key === "CANCEL"
                      ? "border-red-500/60 bg-red-600 text-white"
                      : key === "CLEAR"
                        ? "border-amber-400/60 bg-amber-500 text-zinc-950"
                        : key === "ENTER"
                          ? "border-emerald-400/60 bg-emerald-600 text-white"
                          : "border-slate-500/60 bg-slate-200 text-zinc-900",
                  )}
                >
                  {key}
                </button>
              ) : (
                <span key={`blank-${idx}`} className="h-9" />
              ),
            )}
          </div>

          <div className="flex flex-col justify-between gap-2 rounded-xl border border-white/10 bg-[#141922] p-2.5 font-mono text-[9.5px]">
            <div>
              <p className="text-slate-400">CARD READER</p>
              <div className="mt-1 flex h-6 items-center justify-between rounded border border-emerald-500/40 bg-black px-2">
                <span className="h-1.5 w-14 rounded-full bg-slate-700" />
                <span
                  className={cn(
                    "h-2 w-2 rounded-full",
                    step === "welcome" ? "animate-pulse bg-emerald-400" : "bg-emerald-600",
                  )}
                />
              </div>
            </div>
            <div>
              <p className="text-slate-400">CASH DISPENSER</p>
              <div className="mt-1 flex h-8 items-center justify-center rounded border border-slate-600 bg-black px-2">
                {step === "receipt" ? (
                  <span className="rounded bg-emerald-500/20 px-2 py-0.5 text-[10px] font-bold text-emerald-300">
                    ₱{dispensedAmount.toLocaleString()} READY
                  </span>
                ) : (
                  <span className="h-1.5 w-20 rounded-full bg-slate-700" />
                )}
              </div>
            </div>
            <p className="text-[8.5px] text-slate-400">
              Presets: {WITHDRAW_PRESETS.slice(0, 3).map((v) => `₱${v}`).join(" · ")}
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

"use client";

import { Check, Swords, X } from "lucide-react";
import {
  CHALLENGE_GAME_LABELS,
  type IncomingWorldChallenge,
} from "@/components/world/use-world-challenges";

interface WorldChallengeToastProps {
  incoming: IncomingWorldChallenge | null;
  notice: string | null;
  onAccept: () => void;
  onDecline: () => void;
  onDismissNotice: () => void;
}

export function WorldChallengeToast({
  incoming,
  notice,
  onAccept,
  onDecline,
  onDismissNotice,
}: WorldChallengeToastProps) {
  if (!incoming && !notice) return null;

  if (incoming) {
    return (
      <div className="pointer-events-none absolute top-14 right-3 left-3 z-45 flex justify-center [@media(max-height:520px)]:top-10">
        <div className="pointer-events-auto flex max-w-[min(30rem,calc(100vw-1.5rem))] items-center gap-2.5 rounded-xl border border-sky-400/50 bg-[#0B0F18]/96 px-3.5 py-2 text-zinc-100 shadow-2xl">
          <Swords className="h-4 w-4 shrink-0 text-sky-400" aria-hidden="true" />
          <div className="min-w-0 flex-1">
            <p className="truncate font-mono text-[11px] font-bold text-white">
              {incoming.fromName} challenged you!
            </p>
            <p className="font-mono text-[10px] text-sky-300">
              {CHALLENGE_GAME_LABELS[incoming.game]} · Tap Accept to jump in
            </p>
          </div>
          <button
            type="button"
            onClick={onAccept}
            className="inline-flex h-8 shrink-0 items-center gap-1 rounded-lg bg-emerald-500 px-3 font-mono text-[11px] font-bold text-zinc-950 transition-colors hover:bg-emerald-400 active:scale-95"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            Accept
          </button>
          <button
            type="button"
            onClick={onDecline}
            aria-label="Decline challenge"
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-white/12 bg-white/[0.04] text-zinc-300 hover:bg-white/10 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="pointer-events-none absolute top-14 right-3 left-3 z-45 flex justify-center [@media(max-height:520px)]:top-10">
      <button
        type="button"
        onClick={onDismissNotice}
        className="pointer-events-auto inline-flex items-center gap-2 rounded-xl border border-sky-400/35 bg-[#0B0F18]/96 px-3.5 py-2 font-mono text-[11px] font-semibold text-sky-200 shadow-2xl"
      >
        <Swords className="h-3.5 w-3.5 text-sky-400" aria-hidden="true" />
        <span>{notice}</span>
      </button>
    </div>
  );
}

"use client";

import { useCallback, useEffect, useState } from "react";
import { setTeammateChallengeHandler } from "@/lib/world/progression/world-grind-visual-bridge";
import { playWorldChime } from "@/lib/world/sfx";

export type ChallengeGameId = "badminton" | "kart" | "boxing" | "basketball";

export const CHALLENGE_GAME_LABELS: Record<ChallengeGameId, string> = {
  badminton: "Badminton",
  kart: "Karting GP",
  boxing: "Boxing Ring",
  basketball: "Basketball",
};

export interface IncomingWorldChallenge {
  readonly challengeId: string;
  readonly fromUserId: string;
  readonly fromName: string;
  readonly game: ChallengeGameId;
  readonly receivedAtMs: number;
}

interface UseWorldChallengesOptions {
  currentUserId: string;
  currentUserName: string;
  sendWorldEvent: (event: string, payload: Record<string, unknown>, allowSolo?: boolean) => void;
  subscribeWorldEvent: (
    event: string,
    handler: (payload: Record<string, unknown>) => void,
  ) => () => void;
  onLaunchGame: (game: ChallengeGameId) => void;
  onLogSelf?: (kind: "shop" | "note", text: string) => void;
}

const VALID_GAMES = new Set<ChallengeGameId>(["badminton", "kart", "boxing", "basketball"]);

export function useWorldChallenges({
  currentUserId,
  currentUserName,
  sendWorldEvent,
  subscribeWorldEvent,
  onLaunchGame,
  onLogSelf,
}: UseWorldChallengesOptions) {
  const [incoming, setIncoming] = useState<IncomingWorldChallenge | null>(null);
  const [notice, setNotice] = useState<string | null>(null);

  useEffect(() => {
    const unsub = subscribeWorldEvent("teammate_challenge", (raw) => {
      const kind = raw.kind;
      const toUserId = typeof raw.toUserId === "string" ? raw.toUserId : "";
      const fromUserId = typeof raw.fromUserId === "string" ? raw.fromUserId : "";
      const fromName = typeof raw.fromName === "string" ? raw.fromName : "Teammate";
      const game = raw.game as ChallengeGameId;
      if (toUserId !== currentUserId || fromUserId === currentUserId || !VALID_GAMES.has(game)) return;

      if (kind === "invite") {
        const challengeId = typeof raw.challengeId === "string" ? raw.challengeId : `${Date.now()}`;
        setIncoming({ challengeId, fromUserId, fromName, game, receivedAtMs: Date.now() });
        playWorldChime(784);
      } else if (kind === "accepted") {
        setNotice(`${fromName} accepted your ${CHALLENGE_GAME_LABELS[game]} challenge!`);
        playWorldChime(880);
        onLaunchGame(game);
      } else if (kind === "declined") {
        setNotice(`${fromName} declined the ${CHALLENGE_GAME_LABELS[game]} challenge.`);
      }
    });
    return unsub;
  }, [currentUserId, onLaunchGame, subscribeWorldEvent]);

  useEffect(() => {
    if (!incoming) return;
    const t = window.setTimeout(() => setIncoming(null), 20_000);
    return () => window.clearTimeout(t);
  }, [incoming]);

  useEffect(() => {
    if (!notice) return;
    const t = window.setTimeout(() => setNotice(null), 4200);
    return () => window.clearTimeout(t);
  }, [notice]);

  const sendChallenge = useCallback(
    (targetUserId: string, targetName: string, game: ChallengeGameId) => {
      if (targetUserId === currentUserId) return;
      const challengeId = `ch-${Date.now().toString(36)}-${Math.floor(Math.random() * 999)}`;
      sendWorldEvent("teammate_challenge", {
        kind: "invite",
        challengeId,
        fromUserId: currentUserId,
        fromName: currentUserName,
        toUserId: targetUserId,
        game,
      });
      playWorldChime(700);
      setNotice(`Sent ${CHALLENGE_GAME_LABELS[game]} challenge to ${targetName}!`);
      onLogSelf?.("shop", `challenged ${targetName} to ${CHALLENGE_GAME_LABELS[game]}`);
    },
    [currentUserId, currentUserName, onLogSelf, sendWorldEvent],
  );

  const acceptChallenge = useCallback(() => {
    if (!incoming) return;
    sendWorldEvent("teammate_challenge", {
      kind: "accepted",
      challengeId: incoming.challengeId,
      fromUserId: currentUserId,
      fromName: currentUserName,
      toUserId: incoming.fromUserId,
      game: incoming.game,
    });
    playWorldChime(880);
    const targetGame = incoming.game;
    setIncoming(null);
    onLaunchGame(targetGame);
  }, [currentUserId, currentUserName, incoming, onLaunchGame, sendWorldEvent]);

  const declineChallenge = useCallback(() => {
    if (!incoming) return;
    sendWorldEvent("teammate_challenge", {
      kind: "declined",
      challengeId: incoming.challengeId,
      fromUserId: currentUserId,
      fromName: currentUserName,
      toUserId: incoming.fromUserId,
      game: incoming.game,
    });
    setIncoming(null);
  }, [currentUserId, currentUserName, incoming, sendWorldEvent]);

  useEffect(() => {
    setTeammateChallengeHandler(sendChallenge);
    return () => setTeammateChallengeHandler(null);
  }, [sendChallenge]);

  return {
    incoming,
    notice,
    dismissNotice: () => setNotice(null),
    sendChallenge,
    acceptChallenge,
    declineChallenge,
  };
}

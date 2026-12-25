"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import {
  computeDeliveryNavMetrics,
  computeDeliveryPerformanceBonus,
  createActiveDeliveryRun,
  DELIVERY_DROPOFF_RADIUS_WX,
  DELIVERY_PICKUP_RADIUS_WX,
  getActiveDeliveryTarget,
  type ActiveDeliveryRun,
  type DeliveryContract,
} from "@/lib/world/progression/world-delivery";
import type { WorldGrindEventInput } from "@/lib/world/progression/world-progression";
import { playWorldChime } from "@/lib/world/sfx";

export interface DeliveryChainOffer {
  readonly nextCombo: number;
  readonly lastOrder: string;
  readonly lastSpeedTip: number;
}

interface UseWorldDeliveryOptions {
  initialPos: { x: number; y: number };
  onRecordDelivery: (input: WorldGrindEventInput) => void;
  onAvatarSay?: (text: string) => void;
}

export function useWorldDelivery({
  initialPos,
  onRecordDelivery,
  onAvatarSay,
}: UseWorldDeliveryOptions) {
  const [activeRun, setActiveRun] = useState<ActiveDeliveryRun | null>(null);
  const [chainOffer, setChainOffer] = useState<DeliveryChainOffer | null>(null);
  const [expiredMessage, setExpiredMessage] = useState<string | null>(null);
  const [navPos, setNavPos] = useState(initialPos);

  const activeRunRef = useRef<ActiveDeliveryRun | null>(null);
  const lastPosRef = useRef(initialPos);
  const onRecordRef = useRef(onRecordDelivery);
  const onSayRef = useRef(onAvatarSay);

  useEffect(() => {
    activeRunRef.current = activeRun;
  }, [activeRun]);

  useEffect(() => {
    onRecordRef.current = onRecordDelivery;
    onSayRef.current = onAvatarSay;
  }, [onRecordDelivery, onAvatarSay]);

  const startDelivery = useCallback(
    (preferredVendor?: DeliveryContract["vendorId"], combo = 1) => {
      const pos = lastPosRef.current;
      const run = createActiveDeliveryRun(pos.x, pos.y, combo, preferredVendor);
      activeRunRef.current = run;
      setActiveRun(run);
      setChainOffer(null);
      setExpiredMessage(null);
      setNavPos(pos);
      playWorldChime(660);
      if (run.phase === "dropoff") {
        onSayRef.current?.(`Picked up ${run.contract.orderName}! Off to ${run.contract.dropoff.label}!`);
      } else {
        onSayRef.current?.(`New delivery: pick up ${run.contract.orderName} at ${run.contract.vendorName}!`);
      }
    },
    [],
  );

  const cancelDelivery = useCallback(() => {
    activeRunRef.current = null;
    setActiveRun(null);
    setChainOffer(null);
  }, []);

  const chainNextDelivery = useCallback(() => {
    const nextCombo = chainOffer?.nextCombo ?? 2;
    startDelivery(undefined, nextCombo);
  }, [chainOffer, startDelivery]);

  const dismissChainOffer = useCallback(() => setChainOffer(null), []);

  const handlePlayerPos = useCallback((pos: { x: number; y: number }) => {
    lastPosRef.current = pos;
    const run = activeRunRef.current;
    if (!run) return;
    setNavPos(pos);

    if (run.phase === "pickup") {
      const d = Math.hypot(run.contract.pickup.wx - pos.x, run.contract.pickup.wy - pos.y);
      if (d <= DELIVERY_PICKUP_RADIUS_WX) {
        const next: ActiveDeliveryRun = { ...run, phase: "dropoff" };
        activeRunRef.current = next;
        setActiveRun(next);
        playWorldChime(740);
        onSayRef.current?.(`Picked up ${run.contract.orderName}! Heading to ${run.contract.dropoff.label}!`);
      }
      return;
    }

    const d = Math.hypot(run.contract.dropoff.wx - pos.x, run.contract.dropoff.wy - pos.y);
    if (d <= DELIVERY_DROPOFF_RADIUS_WX) {
      const perf = computeDeliveryPerformanceBonus(run);
      activeRunRef.current = null;
      setActiveRun(null);
      onRecordRef.current({
        activity: "delivery",
        won: true,
        performanceBonus: perf.totalBonus,
        deliveryCombo: run.combo,
      });
      onSayRef.current?.(`Delivered ${run.contract.orderName} to ${run.contract.customerName}!`);
      setChainOffer({
        nextCombo: run.combo + 1,
        lastOrder: run.contract.orderName,
        lastSpeedTip: perf.speedTip,
      });
    }
  }, []);

  // Countdown tick while a delivery contract is live
  const isRunActive = activeRun !== null;
  useEffect(() => {
    if (!isRunActive) return;
    const id = window.setInterval(() => {
      const cur = activeRunRef.current;
      if (!cur) return;
      if (cur.remainingSec <= 1) {
        activeRunRef.current = null;
        setActiveRun(null);
        setExpiredMessage(`Order timed out (${cur.contract.orderName}).`);
        playWorldChime(320);
        onSayRef.current?.("Delivery timed out! Combo reset.");
        return;
      }
      const next: ActiveDeliveryRun = { ...cur, remainingSec: cur.remainingSec - 1 };
      activeRunRef.current = next;
      setActiveRun(next);
    }, 1000);
    return () => window.clearInterval(id);
  }, [isRunActive]);

  // Auto-dismiss chain offer after 14s
  useEffect(() => {
    if (!chainOffer) return;
    const t = window.setTimeout(() => setChainOffer(null), 14_000);
    return () => window.clearTimeout(t);
  }, [chainOffer]);

  // Auto-dismiss expired notice after 3.5s
  useEffect(() => {
    if (!expiredMessage) return;
    const t = window.setTimeout(() => setExpiredMessage(null), 3500);
    return () => window.clearTimeout(t);
  }, [expiredMessage]);

  const navMetrics = useMemo(() => {
    if (!activeRun) return null;
    const target = getActiveDeliveryTarget(activeRun);
    return { target, ...computeDeliveryNavMetrics(navPos.x, navPos.y, target) };
  }, [activeRun, navPos]);

  return {
    activeRun,
    navMetrics,
    chainOffer,
    expiredMessage,
    startDelivery,
    cancelDelivery,
    chainNextDelivery,
    dismissChainOffer,
    handlePlayerPos,
  };
}

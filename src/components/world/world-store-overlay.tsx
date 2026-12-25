"use client";

import dynamic from "next/dynamic";
import type { useStoreExperience } from "@/components/world/use-store-experience";
import type { JabiliModalMode } from "@/components/world/world-jabili-modal";
import type { SevenModalMode } from "@/components/world/world-seven-modal";
import type { StarsbakModalMode } from "@/components/world/world-starsbak-modal";
import { WorldStoreGrindStrip } from "@/components/world/world-store-grind-strip";
import type { DeliveryContract } from "@/lib/world/progression/world-delivery";
import type { WorldActiveBuff } from "@/lib/world/progression/world-shop-catalog";
import type { WorldGraphicsQuality } from "@/lib/world/types";

const WorldStoreHud = dynamic(
  () => import("@/components/world/world-store-hud").then((m) => m.WorldStoreHud),
  { ssr: false },
);
const WorldJabiliModal = dynamic(
  () =>
    import("@/components/world/world-jabili-modal").then((m) => m.WorldJabiliModal),
  { ssr: false },
);
const WorldSevenModal = dynamic(
  () =>
    import("@/components/world/world-seven-modal").then((m) => m.WorldSevenModal),
  { ssr: false },
);
const WorldStarsbakModal = dynamic(
  () =>
    import("@/components/world/world-starsbak-modal").then((m) => m.WorldStarsbakModal),
  { ssr: false },
);

const JABILI_MODES: ReadonlySet<string> = new Set<JabiliModalMode>([
  "jabili-kiosk",
  "jabili-counter",
  "jabili-gravy",
  "jabili-kitchen",
]);

const STARSBAK_MODES: ReadonlySet<string> = new Set<StarsbakModalMode>([
  "starsbak-counter",
  "starsbak-pastry",
  "starsbak-condiment",
  "starsbak-merch",
]);

interface WorldStoreOverlayProps {
  store: ReturnType<typeof useStoreExperience>;
  firstName: string;
  graphicsQuality?: WorldGraphicsQuality;
  pesos?: number;
  activeBuff?: WorldActiveBuff | null;
  busyAction?: string | null;
  onBuyStoreBuff?: (itemId: string) => void;
  onDispatchStoreDelivery?: (vendorId: DeliveryContract["vendorId"]) => void;
  onWalkToStation: (stationId: string) => void;
  onStandUp: () => void;
}

export function WorldStoreOverlay({
  store,
  firstName,
  graphicsQuality = "balanced",
  pesos = 0,
  activeBuff = null,
  busyAction = null,
  onBuyStoreBuff,
  onDispatchStoreDelivery,
  onWalkToStation,
  onStandUp,
}: WorldStoreOverlayProps) {
  const { session, activeModal } = store;
  if (!session) return null;

  const isJabiliModal = activeModal !== null && JABILI_MODES.has(activeModal);
  const isStarsbakModal = activeModal !== null && STARSBAK_MODES.has(activeModal);
  const isSevenModal = activeModal !== null && !isJabiliModal && !isStarsbakModal;

  return (
    <>
      {!activeModal && !store.isPhotoOpMode && onBuyStoreBuff && onDispatchStoreDelivery ? (
        <WorldStoreGrindStrip
          shopId={session.shopId}
          pesos={pesos}
          activeBuff={activeBuff}
          busyAction={busyAction}
          onBuyBuff={onBuyStoreBuff}
          onDispatchDelivery={onDispatchStoreDelivery}
        />
      ) : null}
      <WorldStoreHud
        session={session}
        isOrderReady={store.isOrderReady}
        isSeated={store.isSeated}
        isPhotoOpMode={store.isPhotoOpMode}
        photoPose={store.photoPose}
        onWalkToStation={onWalkToStation}
        onEatItem={store.handleEatTableItem}
        onToggleLaptop={store.handleToggleStarsbakLaptop}
        onStandUp={onStandUp}
        onSetPhotoPose={store.setPhotoPose}
        onSnapPhoto={store.handleSnapMascotPhoto}
        onExitPhotoOp={store.exitPhotoOp}
      />

      {isJabiliModal ? (
        <WorldJabiliModal
          mode={activeModal as JabiliModalMode}
          session={session}
          isOrderReady={store.isOrderReady}
          graphicsQuality={graphicsQuality}
          onSubmitOrder={store.handleSubmitJabiliOrder}
          onClaimOrder={store.handleClaimOrder}
          onPumpGravy={store.handlePumpGravy}
          onToggleCondiment={store.handleToggleCondiment}
          onClaygoReturn={store.handleClaygoReturn}
          onWalkToStation={onWalkToStation}
          onClose={() => store.setActiveModal(null)}
        />
      ) : null}

      {isStarsbakModal ? (
        <WorldStarsbakModal
          mode={activeModal as StarsbakModalMode}
          firstName={firstName}
          session={session}
          isOrderReady={store.isOrderReady}
          graphicsQuality={graphicsQuality}
          onSubmitOrder={store.handleSubmitStarsbakOrder}
          onClaimOrder={store.handleClaimOrder}
          onToggleCondiment={store.handleToggleStarsbakCondiment}
          onBuyMerch={store.handleBuyStarsbakMerch}
          onClaygoReturn={store.handleClaygoReturn}
          onWalkToStation={onWalkToStation}
          onClose={() => store.setActiveModal(null)}
        />
      ) : null}

      {isSevenModal ? (
        <WorldSevenModal
          mode={activeModal as SevenModalMode}
          session={session}
          graphicsQuality={graphicsQuality}
          onAddBasket={store.handleAddBasket}
          onRemoveBasket={store.handleRemoveBasket}
          onDispenseSlurpee={store.handleDispenseSlurpee}
          onBrewCityCafe={store.handleBrewCityCafe}
          onStartMicrowave={store.handleStartMicrowave}
          onPrintCliqqSlip={store.handlePrintCliqqSlip}
          onWithdrawAtm={store.handleWithdrawAtm}
          onCheckout={store.handleSevenCheckout}
          onWalkToStation={onWalkToStation}
          onClose={() => store.setActiveModal(null)}
        />
      ) : null}
    </>
  );
}

# `/world` 3D Engine, Graphics-Tier & Multiplayer Invariants

> Load this doc + [world-map.md](file:///C:/SIDEPROJECTS/it-ojt/docs/world-map.md) before editing `src/lib/world/**` or `src/components/world/**`.

## 1. World Architecture Summary
- Lazy Three.js (`^0.187.0`) multiplayer PH city (`210m × 145m` / `8400 × 5800`, 2-lane boulevards), silent pre-boot GPU tiering (`potato|eco|balanced|high`) + persisted `ui_preferences.worldRenderSettings`.
- **Districts & Activities:** OJT Studio (customizable desks, corkboard, standup, server room, pantry w/ Damo Matcha, mailbox, Playroom UNO & Tic-Tac-Toe), 4 enterable shops (`Moby Gym` + Boxing Ring, `Seven Evelyn`, `Jabili`, `Starsbak` w/ Damo Matcha; portrait kiosks `StoreModalShell size="kiosk"` `440px`), `1v1–3v3` & Kuroko 1v1 Basketball, NW Meadow **Racket Rivals Badminton**, SE Meadow **Pickleball** (auto male-avatar glam + *kumekembot*), 6 expanded **Karting GP** circuits (`1.57–1.76 km`, `12.4 m` wide, 2-slot items, oscillating sweepers, aerial boost rings, pulsing hazards), PH urban streetscape (`Torbetet`, **Ilocos Empanada**, roaming **Malunggay Pandesal** vendor + spatial jingle), NPCs, multi-skin **BAYAN** Jeepneys, 5 PH bikes + TODA Tricycles (AudioWorklet synth + live cinema Montage), Petro-OJT, Biker Tambayan.

## 2. Draw-Call-Zero Batching, Sculpting & Switching
- Route static districts, exteriors, and shop shells through `optimizeStaticSubtree()` (`scene-optimizer.ts`) with `liveRoots`/`liveMaterials` + `matrixAutoUpdate = false`; supports merging opaque untextured `polygonOffset` layers keyed by `factor:units`.
- Instance repeated props (`InstancedMesh`) and call `enableInstancedFrustumCulling()` (`three-utils.ts`) on static world batches so off-screen scenery culls in 1 sphere test.
- Sculpt hero silhouettes (`softBox`, `turnedProfile`, `ExtrudeGeometry`, `bevelSegments <= 2`) without splitting batches: share `scene-optimizer.ts` quantized PBR tiers (`0.2` roughness / `0.25` metalness), use `MeshLambertMaterial` for diffuse matte surfaces (rubber, cloth, concrete, wood, plastic, asphalt, foliage), set `castShadow = true` on primary hulls only (never sub-texel trim), and add sub-pivots to `liveRoots` only when animated (fold static AI `frontForkPivot` into `bodyPivot`).
- Keep `shadowMap.autoUpdate = false` with `updateDynamicSunShadow` (`12m` rebake) & `updateDistanceLod`. Hide extra lights (`visible = false`) on `potato` boot; dim via `intensity = 0` on live switches (zero shader-recompile stalls). Keep unified `AgXToneMapping` and rAF-deferred PMREM.

## 3. Signage, UV Atlases & Shared Texture Caches
- Prefer `makeBatchableSignBox` (single-material `PlaneGeometry` face on vertex-colored housing) over multi-material `makeFrontSignBox` (2 unmergeable draws) on shops, carts, vendors, gantries, and vehicle signs.
- UV-atlas + merge repeated low-poly opaque decals/signs (`0.002–0.003` UV inset against mipmap bleed); share scene-scoped procedural `CanvasTexture` caches (`VehicleSharedTextureCache`) instead of `createSoftRadialTexture()` per entity.

## 4. 1:1 Proportions, Pure Anchors, Disposal & Audio
- Hitboxes only for 4-tier-visible geometry (zero invisible Potato/Eco walls); kiosks `<= 1.70m`; always pass `maxWidth` to `ctx.fillText()`.
- Account for `ExtrudeGeometry` `bevelSize`, `TorusGeometry` outer radius (`major + tube` flush at `y = 0`), and pole radii so grilles/tires/signs never sink or clip.
- Keep `*-anchors.ts` files pure data (zero runtime imports from `layout.ts`, `three-room.ts`, builders, or `three`) to prevent circular ESM TDZ crashes — enforced by `npm run audit` and `world-rendering.test.ts`.
- Detach shared-kit rigs (`rig.dispose()`) *before* `disposeObject3DTree()` so shared GPU buffers survive exits, sweeping `Mesh`, `InstancedMesh`, `LineSegments`, `Sprite`, and `emissiveMap`.
- Lazy-init Web Audio / `AudioWorklet` on user gesture, gate DSP by graphics tier, and tear down on dismount/unmount.

## 5. Zero-GC Hot Paths & Realtime Chaos Resilience
- **Zero per-frame allocations** (`{}`, `[]`, `new Vector3`) in `rAF`, physics, or collision loops (use scratch structs, `SpatialHitboxGrid.resolveCircleMoveInto`, squared-distance broadphase in `vehicle-hitboxes.ts`, hinted local-window spline projection `projectOntoGpLoopInto`).
- Ban `O(N×M)` `.filter()/.find()` inside React `.map()` — pre-index with `Map` + `useMemo`.
- **Multiplayer Chaos:** Handle (1) **simultaneous starts** (`shouldAdoptRemoteLobby`), (2) **out-of-order events** via upsert/bootstrap (`createRemoteAvatarFromMove`, `reconcilePresenceState` syncing `activeShopId`/interior/`activeActivity`, `sendWorldEvent` default `allowSolo = true`), (3) **inter-tick edge clicks** (`latchFullCourtInput`), (4) **disconnects/unmounts** (`leave` broadcast, bot handoff, `pickNextHumanHost` + 60fps smoothing).

## 6. 4-Tier Scaling (`potato | eco | balanced | high`)
Gate `/world` UI/FX via `getWorldUiFxProfile(quality)` / `isLowQuality` / `isPotatoQuality`:
- `potato`: solid scrims (no blur), no shadows/loops/particles/3D trails/sparks, instant transitions, 30 FPS cap.
- `eco`: no blur, light shadows, fast 2D flights (`~230ms`), no glows/confetti, halved trails & sparks.
- `balanced`: subtle `backdrop-blur-xs/sm`, curved flights + stagger + ambient tint, full 3D FX, no confetti.
- `high`: full `backdrop-blur-md`, layered glows/shadows, spring motion, confetti/particles, full 3D FX.

## 7. Visual & Regression Verification
- Never ship `/world` visual/HUD edits blind: run `npm run verify:visual -- --presets=badm,kart,island` (or `quick`/`all`), confirm `VISUAL_VERIFY_OK`, and inspect the generated `sheet-*.png` contact sheet(s).
- Lock every non-trivial fix with a Vitest test and maintain tight draw-call ceilings in `src/lib/world/world-rendering.test.ts`. Report exact deltas and state SwiftShader vs physical mobile GPU limits honestly.

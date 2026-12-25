# `/world` Codebase Map (Auto-Generated)

> Regenerate with `npm run map`. `[!495L]` marks files `>= 465` LOC — pre-split before expanding past 500 LOC.

## Test & Visual Verification Coupling

| Domain | Primary Test / Command |
| :--- | :--- |
| Rendering, meshes, batching, draw budgets, anchors | `src/lib/world/world-rendering.test.ts` |
| Graphics tiers (potato/eco/balanced/high), UI FX | `src/lib/world/graphics-profile.test.ts` |
| Badminton, Pickleball, Racket Rivals, waves, GP circuits | `src/lib/world/world-waves.test.ts` |
| Karting GP physics, 2-slot items, collisions, hazards | `src/lib/world/vehicles/kart-fx.test.ts` |
| Basketball Kuroko + full-court 1v1–3v3 | `src/lib/world/basketball/kuroko-engine.test.ts` |
| UNO, Tic-Tac-Toe, Boxing, Gym mini-games | `src/lib/world/games/world-games.test.ts` |
| Motorcycle & Tricycle AudioWorklet profiles | `src/lib/world/audio/moto-audio.test.ts` |
| Layout, hitboxes, pathfinding, realtime helpers | `src/lib/world/world.test.ts` |
| Visual WebGL2 + DOM HUD | `npm run verify:visual -- --presets=badm,kart,island` |

## `src/lib/world` (332 files)

### (root)
- `avatar-accessories.ts` (357L) — buildAvatarAccessory
- `control-settings.ts` (144L) — WORLD_CONTROLS_STORAGE_KEY, DEFAULT_WORLD_CONTROL_SETTINGS, DEFAULT_CONTROL_SLOT_POSITIONS
- `game-feel.ts` (93L) — triggerWorldHaptic, createInputBuffer
- `graphics-profile.ts` ([!496L]) — WORLD_QUALITY_TIERS, isLowQuality, isPotatoQuality
- `gym-minigames.ts` (28L)
- `hitboxes.ts` (329L) — aabbFromRect, aabbFromCenter, circleHitbox
- `label-projector.ts` (267L) — WorldLabelProjector
- `layout.ts` (99L)
- `member-state-helpers.ts` (109L) — createFallbackWorldMember, applyShiftUpdateToMembers, deriveWorldStats
- `model-geometry.ts` (39L) — softBox, turnedProfile
- `pathfinding.ts` (422L) — WorldPathfinder
- `ph-food-showcase-props.ts` (147L) — buildPhFoodShowcaseProp
- `realtime-channel-bind.ts` (323L) — quantizeMovePayload, attachWorldChannelListeners
- `realtime-helpers.ts` (458L) — computeShopSpawnOffset, makeWorldActivityId, normalizeAvatarStyle
- `sfx-basketball.ts` (193L) — releaseBasketballAudio, playBasketballSfx
- `sfx-desk.ts` (105L) — playDeskCustomizeSfx, releaseDeskAudio
- `sfx-fps.ts` (209L) — playFpsSoundCues, releaseFpsAudio
- `sfx-kart.ts` (377L) — suspendKartSfxAudio, playKartBoxShatterSfx, playKartRouletteTickSfx
- `sfx-racquet.ts` (280L) — releaseRacquetAudio, playRacquetSfx
- `sfx.ts` (453L) — playWorldChime, playShopDoorChime, playJumpBoing
- `sky.ts` (272L) — getManilaDecimalHour, resolveSkyPhaseFromHour, lerpHexColor
- `store-experience.ts` (78L)
- `test-helpers.ts` (30L) — stubWorldCanvasDocument, findNonFiniteIndex, countVisibleDrawCalls
- `three-avatar.ts` (138L) — createThreeAvatarRig
- `three-desks.ts` (190L) — buildThreeDesks
- `three-engine.ts` ([!479L]) — startThreeOfficeEngine, startThreeOfficeEngineAsync
- `three-graphics.ts` (288L) — getRimLightParams, createProceduralEnvCache, createWaterBumpTexture
- `three-interior-textures.ts` (19L)
- `three-outdoors.ts` (327L) — buildThreeIslandOutdoors, buildThreeIslandOutdoorsAsync
- `three-room.ts` (160L) — buildThreeOfficeRoom
- `three-shop-interiors.ts` (133L) — getInteriorStationDistance, preloadShopInterior, loadShopInterior
- `three-showcase-props.ts` (399L) — buildShowcaseProp
- `three-textures.ts` (57L)
- `three-town-shops.ts` (127L) — buildThreeTownShops
- `three-utils.ts` (201L) — createHitProxyKit, makeHitProxy, makeFaceBox
- `three-vfx.ts` (399L) — createWorldVfxSystem
- `types.ts` ([!487L]) — t:WorldSkyMood, t:ResolvedSkyPhase
- `world-queries.ts` (373L) — getWorldInitialData

### audio
- `audio/audio-mixer.ts` (198L) — WORLD_AUDIO_STORAGE_KEY, DEFAULT_WORLD_AUDIO_SETTINGS, volumeToGain
- `audio/audio-unlock.ts` (36L) — bindWorldSoundscapeWithUnlock
- `audio/kart-soundtrack.ts` (253L) — startKartRaceMusic, startKartVictoryMusic, setKartMusicFinalLap
- `audio/moto-audio-engine.ts` (302L) — setMotoExhaustUpgrade, updateMotoAudio, stopMotoAudio
- `audio/moto-audio-graph.ts` (363L) — resolveMotoAudioTier, setMotoWorkletParam, buildLiveMotoSynth
- `audio/moto-audio-profiles.ts` (377L) — ACOUSTIC_PROFILES, createExhaustCanisterIrSamples, getExhaustCanisterIrBuffer
- `audio/moto-audio-sfx.ts` (383L) — ensureMotoAudioCtx, closeMotoAudioCtx, getMotoNoiseBuffer
- `audio/moto-audio-worklet.ts` (309L) — MOTO_WORKLET_PROCESSOR_NAME, sampleCombustionPulse, evaluateCombustionExcitation
- `audio/moto-montage-audio.ts` (253L) — startMotoMontageAudio, setMotoMontageAudioMuted, triggerMotoMontageCutWhoosh
- `audio/pandesal-audio.ts` (311L) — computePandesalAudioMix, updatePandesalSpatialAudio, stopPandesalAudio
- `audio/spatial-ambience.ts` (270L) — computeSpatialAmbienceMix, applySpatialAmbienceAudio, stopSpatialAmbienceAudio
- `audio/surface-audio.ts` (179L) — detectWorldSurface, playSurfaceFootstepAudio
- `audio/world-soundtrack-themes.ts` (114L) — SOUNDTRACK_THEMES
- `audio/world-soundtrack-voices.ts` (228L) — connectPanned, playRhodesChord, playAcousticPluck
- `audio/world-soundtrack.ts` (293L) — setSoundtrackSkyPhase, setSoundtrackDuck, startWorldSoundtrack

### avatar
- `avatar/avatar-animation.ts` (451L) — updateAvatarPose
- `avatar/avatar-body-meshes.ts` (218L) — createCurvedTorsoGeometry, buildAvatarBodyFeatures
- `avatar/avatar-custom-meshes.ts` (65L) — buildAvatarHeadFeatures
- `avatar/avatar-face-meshes.ts` (350L) — buildAvatarFaceDetails
- `avatar/avatar-hair-meshes.ts` (250L) — buildAvatarHairGroup
- `avatar/avatar-head-sculpt.ts` (104L) — createSculptedHeadGeometry, createAllSculptedHeadGeos
- `avatar/avatar-kit.ts` (147L) — createAvatarSharedKit
- `avatar/avatar-pickleball-glam.ts` (176L) — PICKLEBALL_GLAM_CALLOUTS, isMaleAvatarStyle, buildPickleballGlamOverlay
- `avatar/avatar-pose-basketball.ts` (199L) — applyBasketballPose
- `avatar/avatar-pose-racquet.ts` (395L) — evaluateRacquetSwingCurve, applyRacquetAvatarPose
- `avatar/avatar-pose-special.ts` ([!476L]) — setAvatarFaceExpression, applyWorkoutPose, applyStoreActionPose
- `avatar/avatar-rig-builder.ts` ([!493L]) — buildAvatarRigParts
- `avatar/avatar-style-catalog.ts` (463L) — resolveAvatarStyle, avatarStyleMeshKey, AVATAR_SKIN_SWATCHES
- `avatar/avatar-types.ts` (236L) — t:AvatarSharedKit, t:RacquetAvatarPose
- `avatar/avatar-wheelchair.ts` (111L) — buildWheelchairRig

### basketball
- `basketball/fullcourt-ai.ts` (442L) — getAttackHoop, getRimPos, projectFcMove
- `basketball/fullcourt-roles.ts` (107L) — ROLE_ORDER, ROLE_SPECS, getRoleSpec
- `basketball/fullcourt-sim.ts` ([!498L]) — EMPTY_FC_INPUT, createFullCourtMatch, stepFullCourtMatch
- `basketball/fullcourt-sync.ts` (114L) — packFullCourtSync, applyFullCourtSync, stepFullCourtClientVisuals
- `basketball/fullcourt-types.ts` (248L) — FC_MIN_DX, FC_MAX_DX, FC_MIN_DZ
- `basketball/kuroko-bot-ai.ts` (408L) — computePlayerDefenseContest, stepBotDefense, stepBotOffense
- `basketball/kuroko-engine.ts` (464L) — createBasketballMatchState, selectBasketballStyle, setBasketballMeterOff
- `basketball/kuroko-sim-step.ts` (395L) — stepBasketballMatch
- `basketball/kuroko-snapshot.ts` (395L) — clampBasketballValue, canTriggerDunk, computeContestLevel
- `basketball/kuroko-styles.ts` (222L) — BASKETBALL_TARGET_SCORE, BASKETBALL_SHOT_CLOCK_SEC, BASKETBALL_ZONE_DURATION_SEC
- `basketball/kuroko-types.ts` (219L) — t:KurokoStyleId, t:KurokoShotKind
- `basketball/shot-mechanics.ts` (233L) — classifyShotQuality, rollDynamicShotWindow, evaluateRealisticShot

### engine
- `engine/boot-warmup.ts` (184L) — BOOT_COMPILE_TIMEOUT_MS, DEFAULT_MIN_WARMUP_FRAMES, WARMUP_SWEEP_YAW_OFFSETS
- `engine/dynamic-resolution.ts` (114L) — DRS_SCALE_STEPS, createDrsState, resetDrsState
- `engine/engine-activities.ts` ([!493L]) — startKartRace, restartKartRace, stopKartRace
- `engine/engine-badminton.ts` (85L) — ensureBadmintonArena, teardownBadmintonArena, handleSetRacquetFrame
- `engine/engine-basketball.ts` (196L) — ensureBasketballArena, teardownBasketballArena, handleSetBasketballPose
- `engine/engine-context.ts` (361L) — createInitialEngineContext
- `engine/engine-fps-input.ts` (148L) — attachFpsInputs
- `engine/engine-fps.ts` ([!497L]) — createFpsEngineRuntime, startFpsMatch, stopFpsMatch
- `engine/engine-frame-avatars.ts` ([!498L]) — stepAvatarsAndAmbient
- `engine/engine-frame-camera.ts` ([!498L]) — stepCamera
- `engine/engine-frame-sim.ts` ([!497L]) — stepSimulation
- `engine/engine-handle.ts` ([!499L]) — createWorld3DHandle, updateEngineState, destroyEngine
- `engine/engine-input.ts` ([!483L]) — isEditableElement, clearTransientInputs, attachEngineInputs
- `engine/engine-lighting.ts` (396L) — applyRenderQuality, applyInteriorLighting, teardownInterior
- `engine/engine-moto-montage.ts` (261L) — startMotoMontage, stopMotoMontage, toggleMotoMontage
- `engine/engine-path-trail.ts` (178L) — createPathTrailAndRipple, clearPathTrail, cancelWalkTargets
- `engine/engine-props.ts` ([!468L]) — getOrCreateRig, endShowcase, clearWorkoutHandProps
- `engine/engine-remote-avatars.ts` (334L) — buildCurrentMovePayload, broadcastCurrentMove, stepRemoteAvatars
- `engine/engine-stations.ts` ([!476L]) — setSitting, unseatInteriorPlayer, unseatOutdoorPlayer
- `engine/engine-types.ts` ([!499L]) — MAX_TRAIL_PIPS
- `engine/engine-vehicle-hud.ts` (224L) — buildVehicleHudState, emitVehicleHudState, setActiveMotorcycleDriveMode
- `engine/engine-vehicles.ts` ([!491L]) — mountMotorcycle, boardJeepney, setJeepneyDestination
- `engine/scene-optimizer.ts` ([!482L]) — optimizeStaticSubtree
- `engine/world-shaders.ts` (333L) — createWorldShaderUniforms, syncWorldShaderSkyUniforms, attachFoliageWindShader

### exteriors
- `exteriors/exterior-sign-textures.ts` (228L) — createSevenLogoBoxTexture, createJabiliPylonTexture, createDriveThruBannerTexture
- `exteriors/exterior-surface-textures.ts` (418L) — createCorrugatedMetalTexture, createStoneCladdingTexture, createPlazaMedallionTexture
- `exteriors/exterior-textures.ts` (14L)
- `exteriors/jabili-exterior.ts` ([!485L]) — buildJabiliExterior
- `exteriors/jabili-mascot-statue.ts` (103L) — buildJabiliBeeStatue
- `exteriors/moby-gym-exterior.ts` (361L) — buildMobyGymExterior
- `exteriors/seven-evelyn-exterior.ts` (325L) — buildSevenEvelynExterior
- `exteriors/shop-compound-anchors.ts` (259L) — JABILI_PARKING_BAYS, JABILI_PARKED_SEDANS, JABILI_DELIVERY_SCOOTERS
- `exteriors/shop-compound-props.ts` ([!497L]) — addCompoundParkingBays, addCompoundParkedSedans, addCompoundScooters
- `exteriors/shop-exterior-kit.ts` (401L) — createShopExteriorKit, createStorefrontGlowMaterial, addBush
- `exteriors/starsbak-exterior.ts` (379L) — buildStarsbakExterior

### fps
- `fps/fps-bot-ai.ts` (265L) — computeFpsBotInputInto
- `fps/fps-canyon-layout.ts` (182L) — FPS_CANYON_HALF_X, FPS_CANYON_HALF_Z, FPS_CANYON_FORT_ROOF_Y
- `fps/fps-combat.ts` (381L) — handleFpsKill, fireCombatantWeapon, applyMobileAimAssist
- `fps/fps-deathmap-layout.ts` (238L) — FPS_ARENA_HALF_SIZE, FPS_CATWALK_Y, FPS_DEATHMAP_BOXES
- `fps/fps-economy.ts` (338L) — FPS_MAX_MONEY, FPS_BUY_CATALOG, getKillCashReward
- `fps/fps-leaderboard-service.ts` (201L) — fpsMatchResultSchema, parseFpsCareerStats, mergeFpsMatchIntoCareer
- `fps/fps-leaderboard-types.ts` (99L) — createEmptyModeBucket, createEmptyFpsCareerStats, computeFpsRankTier
- `fps/fps-maps.ts` (102L) — FPS_MAPS, FPS_MAP_LIST, getActiveFpsMap
- `fps/fps-net.ts` (279L) — computeFpsSpatialPan, emitFpsMovementAudio, stepRemoteFpsCombatant
- `fps/fps-physics.ts` (293L) — FPS_PLAYER_RADIUS, FPS_STAND_HEIGHT, FPS_CROUCH_HEIGHT
- `fps/fps-raycast.ts` (245L) — raycastFpsWorld, raycastFpsShotInto, hasFpsLineOfSight
- `fps/fps-sim.ts` ([!471L]) — createDefaultFpsConfig, createCombatant, createFpsMatchState
- `fps/fps-types.ts` ([!482L]) — FPS_CONTROLS_STORAGE_KEY, DEFAULT_FPS_KEYBINDS, DEFAULT_FPS_CONTROL_SETTINGS
- `fps/fps-weapons.ts` (429L) — FPS_WEAPONS, FPS_PRIMARY_WEAPON_IDS, getFpsWeaponSpec

### games
- `games/boxing-sim.ts` ([!497L]) — createBoxingSim, joinBoxingSimRed, startNextBoxingSimRound
- `games/minigame-tutorials.ts` (396L) — MINIGAME_TUTORIAL_STORAGE_KEY, MINIGAME_TUTORIALS, createPracticeState
- `games/multiplayer-sync.ts` (99L) — shouldAdoptRemoteLobby, latchFullCourtInput, consumeFullCourtLatchedInputs
- `games/racquet-camera.ts` (123L) — createRacquetCameraPoseOut, computeRacquetCameraPoseInto
- `games/racquet-doubles.ts` (199L) — createDoublesPartner, evaluateBwfHitQuality, evaluateNetTapeContact
- `games/racquet-mechanics.ts` ([!489L]) — RACQUET_JUMP_VY, RACQUET_JUMP_GRAVITY, RACQUET_JUMP_COST
- `games/racquet-sim.ts` ([!497L]) — createRacquetMatch, triggerRacquetShot, triggerRacquetJump
- `games/racquet-types.ts` (423L) — RACQUET_SPORT_SPECS, BADMINTON_SPIRITS, RACQUET_STRIKE_COOLDOWN
- `games/ttt-engine.ts` (166L) — evaluateTttBoard, createTttState, applyTttMove
- `games/uno-engine.ts` ([!499L]) — UNO_COLORS, createUnoDeck, createUnoLobby

### gym
- `gym/gym-catalog.ts` (304L) — PUNCH_SEQUENCE, GYM_MINIGAME_SPECS, ALL_SHOP_MINIGAMES
- `gym/gym-engine.ts` (335L) — createGymSimState, applyGymAction, releaseGymHold

### interiors
- `interiors/jabili.ts` (221L) — buildJabiliInterior
- `interiors/jabili/jabili-counter.ts` (338L) — buildJabiliCounterAndKitchen
- `interiors/jabili/jabili-dining.ts` (246L) — buildJabiliKioskAndDining
- `interiors/jabili/jabili-layout.ts` (206L) — JABILI_META, JABILI_CAMERA_CONFIG, buildJabiliLayoutData
- `interiors/jabili/jabili-mascot.ts` (212L) — buildJabiliMascotAndParty
- `interiors/jabili/jabili-shell.ts` (312L) — createJabiliShellContext, buildJabiliOverhead
- `interiors/moby-gym.ts` (290L) — buildMobyGymInterior
- `interiors/moby-gym/gym-boxing-arena-3d.ts` ([!490L]) — buildGymBoxingArena3d
- `interiors/moby-gym/gym-boxing-ring.ts` (284L) — GYM_BOXING_RING_CENTER, buildGymBoxingRing
- `interiors/moby-gym/gym-cardio-machines.ts` (231L) — buildGymLockersAndCardio
- `interiors/moby-gym/gym-layout.ts` (253L) — MOBY_GYM_EXPANDED_BOUNDS, MOBY_GYM_META, MOBY_GYM_CAMERA_CONFIG
- `interiors/moby-gym/gym-shell.ts` (444L) — createGymShellContext, buildGymReception, buildGymOverhead
- `interiors/moby-gym/gym-weights-ring.ts` (403L) — buildGymWeightsAndTurf
- `interiors/seven-evelyn.ts` (277L) — buildSevenEvelynInterior
- `interiors/seven-evelyn/seven-aisles.ts` (260L) — buildSevenEvelynAisles
- `interiors/seven-evelyn/seven-counter-bar.ts` (333L) — buildSevenEvelynCounterBar
- `interiors/seven-evelyn/seven-layout.ts` (240L) — SEVEN_EVELYN_META, SEVEN_EVELYN_CAMERA_CONFIG, buildSevenEvelynLayoutData
- `interiors/seven-evelyn/seven-shell.ts` (170L) — createSevenEvelynMaterials, buildSevenEvelynShellDecor, buildSevenEvelynCeiling
- `interiors/shop-shell.ts` (237L) — FLAGSHIP_ROOM_W, FLAGSHIP_ROOM_D, FLAGSHIP_CAMERA_CONFIG
- `interiors/starsbak.ts` (207L) — buildStarsbakInterior
- `interiors/starsbak/starsbak-layout.ts` (207L) — STARSBAK_META, STARSBAK_CAMERA_CONFIG, buildStarsbakLayoutData
- `interiors/starsbak/starsbak-seating-merch.ts` (248L) — buildStarsbakSeatingAndMerch
- `interiors/starsbak/starsbak-shell-bar.ts` (364L) — createStarsbakMaterials, buildStarsbakBarSpine, buildStarsbakCeilingAndLights

### layout
- `layout/layout-anchors.ts` (418L) — SHOP_ZONE_IDS, isShopZoneId, SHOP_INTERIOR_BOUNDS
- `layout/layout-colliders.ts` (294L) — resolveInteriorMovement, buildWorldHitboxes, buildWorldHitboxGrid
- `layout/layout-stations.ts` (463L) — EXPEDITION_MILESTONES, DESK_TIER_LABELS, OJT_FORTUNES
- `layout/layout-street-anchors.ts` (182L) — POSTE_COORDS, VINTAGE_LAMP_COORDS, TRAFFIC_SIGNAL_COORDS

### npc
- `npc/town-npc-ai.ts` (303L) — speakNpcNow, applyNpcScheduleForPhase, handleNpcDramaReaction
- `npc/town-npc-catalog.ts` (458L) — TOWN_NPC_SPECS, TOWN_NPC_BY_ID
- `npc/town-npc-dialogs.ts` (267L) — NPC_CONVERSATION_SCRIPTS, generateNpcReplyToMessage
- `npc/town-npc-relations.ts` (144L) — NPC_RELATIONSHIPS, getNpcRelations
- `npc/town-npc-relationships.ts` (249L) — NPC_FRIENDSHIP_TIERS, resetNpcBondsForTests, subscribeNpcBondChanges
- `npc/town-npc-schedules.ts` (323L) — TOWN_VENUES, TOWN_COMMUNITY_EVENTS, resolveNpcSchedule
- `npc/town-npcs.ts` (417L) — buildTownNpcs

### outdoors
- `outdoors/badminton-arena-props.ts` (350L) — BWF_PAD_W, BWF_PAD_L, createBwfCourtTexture
- `outdoors/badminton-arena.ts` (330L) — buildFullScaleBadmintonArena
- `outdoors/basketball-arena-props.ts` ([!496L]) — ARENA_PAD_W, ARENA_PAD_L, createProArenaCourtTexture
- `outdoors/basketball-arena.ts` (433L) — buildFullScaleBasketballArena
- `outdoors/basketball-hooper-anim.ts` (289L) — animateArticulatedHooper, syncKurokoPairInto
- `outdoors/campus-parked-sedan.ts` (212L) — buildCampusParkedSedan, addCampusSculptedHedges
- `outdoors/coastal-landmarks.ts` (75L) — buildCoastalLandmarks
- `outdoors/coastal-ocean-wildlife.ts` (356L) — buildCoastalOceanWildlife
- `outdoors/coastal-park-features.ts` ([!475L]) — buildCoastalParkFeatures
- `outdoors/contact-ao-decals.ts` (154L) — buildOutdoorContactAoSpecs, buildOutdoorContactAo
- `outdoors/district-basketball-bot.ts` (266L) — buildBasketballBotRig
- `outdoors/district-basketball-fx.ts` ([!469L]) — createCourtTexture, createBasketballTexture, buildBasketballCourtFx
- `outdoors/district-basketball-team.ts` (426L) — buildBasketballTeamPool
- `outdoors/district-basketball.ts` ([!478L]) — buildBasketballDistrict
- `outdoors/district-campus-waterfront.ts` (418L) — buildCampusAndWaterfrontDistrict
- `outdoors/district-jeepney.ts` (312L) — buildJeepneyDistrict
- `outdoors/district-shared.ts` (86L) — createDistrictMaterials, createMiniSignTexture
- `outdoors/filipino-acnh-anchors.ts` (115L) — PH_STREET_SIGN_SPECS, SARI_SARI_POS, BAYSIDE_SHED_POS
- `outdoors/filipino-acnh-flora.ts` (230L) — buildFilipinoAcnhFlora
- `outdoors/filipino-acnh-village.ts` (120L) — buildFilipinoAcnhVillage
- `outdoors/foliage-instanced.ts` (460L) — buildInstancedFoliage
- `outdoors/fps-arena-fx.ts` (306L) — createFpsArenaFxPool
- `outdoors/fps-arena-props.ts` (212L) — addFpsArenaTacticalProps, addFpsCanyonTacticalProps
- `outdoors/fps-compound.ts` (212L) — FPS_COMPOUND_POS, FPS_INTERACT_POS, buildFpsCompoundHitboxes
- `outdoors/fps-deathmap-arena.ts` (339L) — buildFullScaleFpsDeathmapArena
- `outdoors/fps-opponent-rig.ts` (359L) — createFpsOpponentAssetCache, createArticulatedOpponentRig, syncArticulatedOpponentRig
- `outdoors/fps-viewmodel.ts` (293L) — createFpsViewmodelRig
- `outdoors/fps-weapon-models-extra.ts` (194L) — buildExtraFpsWeaponModel
- `outdoors/fps-weapon-models.ts` (372L) — createFpsWeaponMaterials, buildDetailedFpsWeaponModel
- `outdoors/island-geometry.ts` (112L) — palmLeaf, palmTrunk, lagoonGeometry
- `outdoors/jeepney-builder.ts` (366L) — buildPhilippineJeepneyRig
- `outdoors/jeepney-parts.ts` (413L) — extrudeSideProfileZ, buildJeepneyFrontAndRoof, buildJeepneyWheels
- `outdoors/jeepney-textures.ts` (347L) — JEEPNEY_LIVERIES, getJeepneyLiverySpec, createVehicleSharedTextureCache
- `outdoors/karting-chassis-kits-extra.ts` (178L) — buildExtraKartChassisHull
- `outdoors/karting-chassis-kits.ts` (241L) — getChassisWheelTuning, buildKartChassisHull
- `outdoors/karting-gp-adventure.ts` (330L) — addGpAdventureSetpieces
- `outdoors/karting-gp-arena-structures.ts` ([!496L]) — addGpPitComplexAndLandmarks, addGpStartGantryStructure, addGpStaticObstacles
- `outdoors/karting-gp-arena.ts` ([!471L]) — buildFullScaleKartGpArena
- `outdoors/karting-gp-dizzy-fx.ts` (311L) — createFivePointStarGeometry, createDizzySpiralGeometry, createGpDizzyHeadFx
- `outdoors/karting-gp-fx.ts` (388L) — evalItemBoxRespawnScale, createExtrudedQuestionMarkGeometry, createGpItemBoxVisuals
- `outdoors/karting-gp-item-vfx.ts` (236L) — createGpItemVfxController
- `outdoors/karting-gp-nonlinear-props.ts` (223L) — createGpNonLinearPropsController
- `outdoors/karting-gp-props-extra.ts` ([!467L]) — createGpExtraPropsController
- `outdoors/karting-gp-props.ts` (452L) — createGpTrackPropsController
- `outdoors/karting-gp-textures.ts` (378L) — makeGpGroundTex, makeGpAsphaltTex, makeGpCheckeredTex
- `outdoors/karting-models.ts` (424L) — makeBoostPadTexture, buildSculptedGoKartMesh, poseSculptedGoKartRig
- `outdoors/karting-track.ts` ([!472L]) — KARTING_TRACK_POS, KARTING_PIT_POS, KARTING_TRACK_HALF_WIDTH
- `outdoors/moto-underglow.ts` (110L) — syncActiveMotoUnderglow, hideMotoUnderglow, stepMotorcycleGrindExtras
- `outdoors/motorcycle-parts.ts` (409L) — createCurvedWindscreenGeometry, buildSculptedMotoWheel, buildFrontSteeringAssembly
- `outdoors/motorcycle-profiles.ts` (447L) — createSculptedProfileGeometry, buildModelSculptedBody
- `outdoors/motorcycle-specs.ts` (394L) — MOTORCYCLE_MODEL_SPECS, createShowcaseMotorcycleSpec, generateRandomMotorcycleFleet
- `outdoors/outer-expansion.ts` (301L) — buildOuterExpansionDistrict
- `outdoors/outer-landmarks.ts` (204L) — buildPetroStationChunk
- `outdoors/pandesal-vendor.ts` (408L) — buildPandesalVendor
- `outdoors/ph-street-carts-extra.ts` (376L) — buildExtraPhStreetCartsAndSheds
- `outdoors/ph-street-carts.ts` (337L) — buildPhStreetCartsAndSheds
- `outdoors/ph-street-prop-textures.ts` (434L) — POSTE_FLYER_UV_RECTS, PH_SIGN_UV_RECTS, createPosteFlyerAtlasTexture
- `outdoors/ph-street-textures.ts` (142L) — createSariSariSachetsTexture, createSodaCoolerGlassTexture, createCorrugatedYeroTexture
- `outdoors/ph-street-vendors.ts` (310L) — buildPhStreetVendors
- `outdoors/ph-urban-road-props.ts` (324L) — buildPhUrbanRoadProps
- `outdoors/racquet-equipment-props.ts` (420L) — RACQUET_OPT_OPTS, createBubbleGuardTexture, createBadmintonRacketProp
- `outdoors/racquet-rival-rig.ts` (172L) — buildArticulatedRivalRig
- `outdoors/racquet-spirit-vfx.ts` (389L) — createRacquetSpiritVfx
- `outdoors/racquet-vfx.ts` (458L) — createRacquetMatchVisuals
- `outdoors/rideable-bikes.ts` (155L) — buildRideableBikes
- `outdoors/road-loops.ts` (234L) — OUTER_RING_CCW_LOOP, OUTER_RING_CW_LOOP, INNER_DISTRICT_CW_LOOP
- `outdoors/sports-complex-slots.ts` (303L) — addBadmintonComplexExpansion, addPickleballComplexExpansion, buildSportsComplexExpansionHitboxes
- `outdoors/sports-court-props.ts` (350L) — createCourtNetTexture, createPickleballTexture, addStadiumFloodlights
- `outdoors/sports-courts.ts` (238L) — BADMINTON_COURT_POS, BADMINTON_INTERACT_POS, PICKLEBALL_COURT_POS
- `outdoors/street-details.ts` (330L) — buildStreetDetails
- `outdoors/street-motorcycles.ts` (336L) — buildMotorcycleMesh
- `outdoors/street-poste.ts` (458L) — buildStreetPostes
- `outdoors/street-traffic-signs.ts` (417L) — getIntersectionSignalPhase, buildStreetTrafficSigns
- `outdoors/street-tricycles.ts` ([!479L]) — buildTricycleMesh
- `outdoors/terrain-atmosphere.ts` (380L) — buildTerrainAtmosphere
- `outdoors/terrain-campfire.ts` (343L) — buildCampfireHangout
- `outdoors/terrain-hangouts.ts` (358L) — buildTerrainHangouts
- `outdoors/town-districts.ts` (295L) — buildTownDistricts, buildTownDistrictsAsync
- `outdoors/town-plaza.ts` ([!491L]) — buildTownPlaza
- `outdoors/traffic-ai.ts` (295L) — getTrafficDimensions, evaluateSmartTrafficGuidance, fillTrafficAgentsSnapshot
- `outdoors/traffic-conflicts.ts` (248L) — KAMOTE_RED_LIGHT_TAUNTS, ENFORCER_BUST_SCRIPTS, JEEP_CLASH_SCRIPTS
- `outdoors/traffic-fleet.ts` ([!466L]) — buildRoamingMotoFleet, syncRoamingMotoPose, syncRoamingMotoVisibility
- `outdoors/vehicle-traffic.ts` ([!495L]) — buildTownTraffic
- `outdoors/weather-system.ts` (240L) — buildWeatherSystem
- `outdoors/world-grind-props.ts` (228L) — buildWorldGrindProps

### progression
- `progression/world-delivery.ts` (195L) — DELIVERY_PICKUP_RADIUS_WX, DELIVERY_DROPOFF_RADIUS_WX, getDeliveryComboMultiplier
- `progression/world-grind-visual-bridge.ts` (129L) — getWorldGrindVisualState, setDeliveryWaypointVisual, subscribeDeliveryWaypointVisual
- `progression/world-perya.ts` (55L) — PERYA_COLORS, PERYA_COLOR_BY_ID, PERYA_STAKES
- `progression/world-progression-service.ts` (383L) — worldGrindPostSchema, parseWorldGrindProfile, getWorldGrindLeaderboard
- `progression/world-progression.ts` (447L) — SHIFT_BONUS_PESOS, SHIFT_BONUS_XP, VALID_GRIND_ACTIVITIES
- `progression/world-shop-actions.ts` (376L) — WORLD_CROWN_LABELS, assignIslandCrowns, applyBuyShopItem
- `progression/world-shop-catalog.ts` (276L) — SUPPLY_CRATE_PRICE_PESOS, SUPPLY_CRATE_DUPLICATE_REFUND, WORLD_SHOP_ITEMS
- `progression/world-speed-traps.ts` (81L) — SPEED_TRAP_COOLDOWN_MS, WORLD_SPEED_TRAPS, checkSpeedTrapCrossing

### store
- `store/catalog-index.ts` (31L) — STORE_CATALOG, getStoreCatalogItem, getCatalogByShop
- `store/catalog-jabili.ts` (187L) — JABILI_HERO_IMAGE, JABILI_LOGO_IMAGE, JABILI_DRINK_UPGRADES
- `store/catalog-seven.ts` (221L) — SLURPEE_FLAVORS, SEVEN_EVELYN_CATALOG_ITEMS
- `store/catalog-starsbak.ts` (246L) — STARSBAK_LOGO_IMAGE, STARSBAK_MERCH_ITEMS, STARSBAK_TOPPINGS
- `store/session-actions.ts` (184L) — toggleStarsbakCondiment, buyStarsbakMerch, toggleStarsbakLaptop
- `store/session-orders.ts` (304L) — createInitialStoreSession, computeCartTotal, addItemToBasket
- `store/store-types.ts` (137L) — t:RoleplayShopId, t:StoreDiningMode

### studio
- `studio/desk-animations.ts` (252L) — evalElasticPopScale, triggerDeskRigAnimation, triggerDeskStyleDeltaAnimation
- `studio/desk-batches.ts` (73L) — batchDeskFurniture, deskContactShadows
- `studio/desk-catalog.ts` (218L) — DESK_WOOD_OPTIONS, DESK_WOOD_BY_ID, DESK_WALLPAPER_OPTIONS
- `studio/desk-custom-props.ts` (285L) — createDeskWallpaperTexture, buildDeskCompanionProp, buildDeskLampProp
- `studio/desk-grind-upgrades.ts` (180L) — buildDeskGrindUpgrades
- `studio/desk-kit.ts` (391L) — createDeskSharedKit, getDeskScreenMaterial, getDeskStatusMaterial
- `studio/desk-showcase-camera.ts` (86L) — createDeskShowcaseCameraOut, computeDeskShowcaseCameraInto
- `studio/desk-workstation.ts` ([!467L]) — buildDeskWorkstation
- `studio/playroom-layout.ts` (145L) — PLAYROOM_ARCH_NORTH_Y, PLAYROOM_ARCH_SOUTH_Y, PLAYROOM_NORTH_WALL_DEPTH
- `studio/room-decor.ts` (418L) — buildRoomDecor
- `studio/room-shell.ts` (462L) — buildRoomShell
- `studio/room-types.ts` (86L) — SCALE_3D, to3dX, to3dZ
- `studio/studio-zones.ts` (143L) — buildStudioZones
- `studio/zone-pantry.ts` (223L) — buildPantryZone
- `studio/zone-playroom-props.ts` (199L) — buildPlayroomTttAndArcade
- `studio/zone-playroom-textures.ts` (172L) — createUnoTableFeltTexture, createArcadeScreenTexture, createArcadeMarqueeTexture
- `studio/zone-playroom.ts` (378L) — buildPlayroomWing
- `studio/zone-server-lounge.ts` (348L) — buildServerRoomZone, buildCredenzaAndLoungeZone

### textures
- `textures/architectural-textures.ts` (307L) — createPlasterWallTexture, createRoofShingleTexture, createCedarSlatTexture
- `textures/atmosphere-textures.ts` (400L) — createSkyDomeTexture, createMoonSurfaceTexture, createMountainRidgeTexture
- `textures/emblem-textures.ts` (229L) — createCircularEmblemTexture
- `textures/fps-canyon-textures.ts` (129L) — createFpsCanyonGrassTexture, createFpsStoneBrickTexture, createFpsSlateDividerTexture
- `textures/fps-textures.ts` (256L) — createFpsSandstoneTexture, createFpsMasonryBumpTexture, createFpsCrateTexture
- `textures/fps-weapon-textures.ts` (100L) — createFpsWeaponTexturePack
- `textures/ground-textures.ts` (328L) — createHoneyOakTexture, createCloverMeadowTexture, createCobblestoneTexture
- `textures/interior-menu-textures.ts` (397L) — createJabiliQueueTexture, createJabiliKioskTexture, createJabiliMuralTexture
- `textures/interior-shop-textures.ts` (235L) — createShopFloorTileTexture, createCharcoalBrickTexture, createGymTurfTexture
- `textures/procedural-surface-textures.ts` ([!466L]) — createAsphaltBumpTexture, createCobbleBumpTexture, createWoodPlankBumpTexture
- `textures/road-sign-textures.ts` (269L) — createAsphaltRoadTexture, createLaneArrowTexture, createRoadSignTexture
- `textures/sign-textures.ts` (355L) — createShopSignTexture, createWhiteboardTexture, createExpeditionMapTexture
- `textures/stylized-court-textures.ts` (175L) — createCourtAcrylicTexture, createSlatePaverDeckTexture, createWindscreenMeshTexture
- `textures/texture-helpers.ts` (93L) — hash2d, makeCanvasTexture, drawWrapped

### vehicles
- `vehicles/kart-abilities.ts` (274L) — activateKartSignatureAbility
- `vehicles/kart-collisions.ts` (421L) — computeEasedSpinYaw, computeDizzyIntensity, triggerPlayerSpinOut
- `vehicles/kart-gameplay-craft.ts` (250L) — updateIncomingThreatAndParryWindow, tryParryIncomingThreat, stepWrongWayAndStuckRescue
- `vehicles/kart-gp-course-profiles.ts` (137L) — KART_COURSE_PROFILES, getKartCourseProfile
- `vehicles/kart-gp-hazards.ts` (237L) — GP_AIR_RING_HEIGHT_M, GP_AIR_RING_RADIUS_M, GP_AIR_RING_MIN_AIR_Y
- `vehicles/kart-gp-layout.ts` ([!479L]) — GP_TRACK_HALF_WIDTH_M, GP_CURB_OUTER_M, GP_WALL_HALF_WIDTH_M
- `vehicles/kart-gp-nonlinear.ts` ([!476L]) — evalLaserGatePhase, buildTrackNonLinearFeatures, createInitialCrateStates
- `vehicles/kart-gp-track-blueprints.ts` (352L) — BIOME_TRACK_BLUEPRINTS
- `vehicles/kart-gp-tracks.ts` (363L) — KART_TRACK_IDS, KART_TRACK_CATALOG, getKartTrackSpec
- `vehicles/kart-intro-montage.ts` (137L) — computeKartIntroCameraInto, applyKartIntroMontageCamera
- `vehicles/kart-items.ts` ([!495L]) — KART_ROULETTE_DURATION_SEC, KART_ITEM_ROULETTE_CYCLE, KART_ITEM_LABELS
- `vehicles/kart-physics.ts` ([!492L]) — createKartRaceState, activatePlayerKartItem, activatePlayerKartAbility
- `vehicles/kart-powerups.ts` (432L) — findRaceLeaderId, activateKartPowerItem, stepKartCoins
- `vehicles/kart-race-init.ts` (312L) — createKartRaceStateImpl, stepKartBoxesAndPads, stepAllRivalsAndBumps
- `vehicles/kart-rivals-ai.ts` (463L) — createInitialRivals, resolveRivalPackSpacing, stepRivalKart
- `vehicles/kart-rivals-hazards.ts` (196L) — resolveKartTrackObstacles
- `vehicles/kart-rivals-steer.ts` (184L) — computeRivalSteerBiasInto
- `vehicles/kart-roster.ts` (409L) — deriveTrueChassisStats, KART_CHASSIS_IDS, KART_CHASSIS_CATALOG
- `vehicles/kart-snapshot.ts` (336L) — snapshotKartRaceFrame, cloneKartFrameForReact
- `vehicles/kart-winner-montage.ts` (278L) — KART_WINNER_MONTAGE_BPM, KART_WINNER_BEAT_SEC, KART_WINNER_SHOTS
- `vehicles/moto-montage.ts` (359L) — MOTO_MONTAGE_BPM, MOTO_MONTAGE_BEAT_SEC, MOTO_MONTAGE_SHOTS
- `vehicles/motorcycle-drivetrain-specs.ts` (419L) — MOTO_DRIVETRAIN_SPECS, createInitialMotoDrivetrain, kphToWorldPxPerSec
- `vehicles/motorcycle-physics.ts` ([!483L]) — stepMotoDrivetrain
- `vehicles/speed-hump-physics.ts` (126L) — createHumpSuspensionState, stepVehicleHumpSuspension
- `vehicles/vehicle-hitboxes.ts` (382L) — MOTO_CAPSULE_HALF_LEN, MOTO_CAPSULE_RADIUS, TRICYCLE_SIDECAR_OFFSET_X

## `src/components/world` (133 files)

### (root)
- `use-store-experience.ts` (339L) — useStoreExperience
- `use-store-shop-actions.ts` (386L) — useStoreShopActions
- `use-world-actions.ts` (457L) — useWorldActions
- `use-world-challenges.ts` (146L) — CHALLENGE_GAME_LABELS, useWorldChallenges
- `use-world-control-settings.ts` (80L) — useWorldControlSettings
- `use-world-delivery.ts` (176L) — useWorldDelivery
- `use-world-extras.ts` (278L) — useWorldExtras
- `use-world-progression.ts` ([!495L]) — useWorldProgression
- `use-world-realtime.ts` ([!476L]) — useWorldRealtime
- `use-world-session.ts` ([!493L]) — useWorldSessionEffects
- `use-world-viewport.ts` (262L) — useWorldOnboarding, useWorldViewport
- `world-active-modal.tsx` (366L) — WorldActiveModal
- `world-audio-controls.tsx` (134L) — useWorldAudioSettings, WorldAudioVolumeSliders
- `world-avatar-preview-3d.tsx` (357L) — WorldAvatarPreview3D
- `world-avatar-style-controls.tsx` (212L) — AvatarSwatchGrid, AvatarOptionChips, AvatarPresetCard
- `world-basketball-fullcourt-hud.tsx` (402L) — formatCourtClock, FullCourtScorebug, FullCourtControlsOverlay
- `world-basketball-hud.tsx` ([!485L]) — WorldBasketballHud
- `world-basketball-multiplayer.tsx` (349L) — WorldBasketballMultiplayer
- `world-basketball-scorebug.tsx` (300L) — BasketballScorebug, BasketballDesktopActionBar
- `world-basketball-setup.tsx` (368L) — BasketballPreMatchSetup
- `world-basketball-style-bar.tsx` (457L) — BasketballStyleIcon, BasketballStyleDock, BasketballShotMeter
- `world-boxing-controls.tsx` (342L) — BoxingActiveHud
- `world-boxing-hud.tsx` ([!488L]) — WorldBoxingHud
- `world-boxing-setup.tsx` (327L) — BoxingPreMatchSetup
- `world-challenge-toast.tsx` (72L) — WorldChallengeToast
- `world-city-map-svg.tsx` (310L) — WorldCityMapSvg
- `world-controls-editor.tsx` (396L) — WorldControlsEditor
- `world-corkboard-panel.tsx` (303L) — WorldCorkboardPanel
- `world-delivery-hud.tsx` (185L) — WorldDeliveryHud
- `world-desk-customizer.tsx` (378L) — WorldDeskCustomizer, DeskShowcaseViewBar
- `world-desk-panel.tsx` (464L) — WorldDeskPanel
- `world-expedition-panel.tsx` (239L) — WorldExpeditionPanel
- `world-game-launcher.tsx` (123L) — GameSettingRow, GameSegmentedControl, GameOpenInviteBanner
- `world-game-themes.tsx` (266L) — GAME_THEME_SPECS, GameThemeHeaderArt
- `world-grind-delivery-tab.tsx` (143L) — WorldGrindDeliveryTab
- `world-grind-modal.tsx` (457L) — WorldGrindWalletButton, WorldGrindToast, WorldGrindModal
- `world-grind-ranks-tab.tsx` (222L) — WorldGrindRanksTab
- `world-grind-shop-tab.tsx` (392L) — WorldGrindShopTab
- `world-gym-minigame-hud.tsx` (442L) — WorldGymMinigameHud
- `world-hud.tsx` ([!494L]) — WORLD_EMOTES, WorldFloatingTopHud, WorldFloatingBottomHud
- `world-jabili-checkout-views.tsx` (439L) — JabiliReviewView, JabiliPaymentView, JabiliReceiptView
- `world-jabili-customize-view.tsx` (340L) — JabiliCustomizeView
- `world-jabili-menu-views.tsx` (278L) — JabiliWelcomeView, JabiliMenuView
- `world-jabili-modal.tsx` (337L) — WorldJabiliModal
- `world-jabili-secondary-stations.tsx` (158L) — JabiliSecondaryStations
- `world-kart-hud.tsx` (462L) — WorldKartHud
- `world-kart-item-art.tsx` (337L) — ITEM_FRAME_TONE, KartPowerItemArt
- `world-kart-item-roulette.tsx` (342L) — WorldKartItemRoulette
- `world-kart-setup.tsx` (453L) — WorldKartSetup
- `world-kart-winner-montage.tsx` (254L) — WorldKartWinnerMontage
- `world-live-chatbox.tsx` (400L) — countUnreadChatEntries, WorldLiveChatbox
- `world-mailbox-panel.tsx` (190L) — WorldMailboxPanel
- `world-menu-controls-section.tsx` (264L) — WorldMenuControlsSection
- `world-menu-graphics-section.tsx` (257L) — SettingSwitch, WorldMenuGraphicsSection
- `world-menu-log-prefs-tabs.tsx` (335L) — WorldMenuPrefsTab
- `world-menu-log-tab.tsx` (86L) — WorldMenuLogTab
- `world-menu-map-tab.tsx` (349L) — WorldMenuMapTab
- `world-menu-shortcuts-section.tsx` (62L) — WorldMenuShortcutsSection
- `world-menu-style-tab.tsx` (454L) — WorldMenuStyleTab
- `world-menu-team-tab.tsx` (230L) — WorldMenuTeamTab
- `world-minigame-pause.tsx` (204L) — MinigameMatchMenu
- `world-minigame-setup.tsx` (5L)
- `world-minigame-tutorial.tsx` ([!484L]) — useMinigamePractice, MinigameTutorialButton, WorldMinigamePracticeBanner
- `world-minimap-avatars.tsx` (149L) — WorldCityMapAvatarPins
- `world-minimap.tsx` (99L) — WorldMiniMap
- `world-mobile-controls.tsx` (243L) — WorldMobileControls
- `world-moto-compact-cluster.tsx` (450L) — CompactMotoGaugeCard, MobileMotoTopPill, MobileBottomCockpitCluster
- `world-moto-controls.tsx` (304L) — getMotoModeLabel, MotoSwitchgearPopover, DesktopMotoActionRow
- `world-moto-montage-overlay.tsx` (287L) — WorldMotoMontageOverlay
- `world-moto-pedal-icons.tsx` (145L) — BrakeRotorIcon, ThrottleChevronIcon, DriftSlideIcon
- `world-moto-thumb-pads.tsx` ([!498L]) — MobileMotoThumbPads
- `world-npc-card.tsx` (137L) — WorldNpcCard
- `world-office-canvas.tsx` (361L) — WorldOfficeCanvas
- `world-onboarding-overlay.tsx` (303L) — WorldOnboardingOverlay
- `world-overlays.tsx` (456L) — resolveInteractPanel, WorldViewportControls
- `world-perya-modal.tsx` (226L) — WorldPeryaModal
- `world-peso-mark.tsx` (46L) — PesoMark, PesoAmount
- `world-racquet-desktop-hud.tsx` (344L) — WorldRacquetDesktopHud
- `world-racquet-hotbar.tsx` (392L) — WorldRacquetHotbar
- `world-racquet-hud.tsx` ([!470L]) — WorldRacquetHud
- `world-racquet-mobile-controls.tsx` (215L) — ShuttlecockIcon, SpiritIcon, WorldRacquetMobileControls
- `world-racquet-setup.tsx` (393L) — WorldRacquetSetup
- `world-roster-drawer.tsx` ([!477L]) — WorldRosterDrawer
- `world-seven-atm-modal.tsx` (450L) — WorldSevenAtmModal
- `world-seven-cliqq-data.ts` (243L) — CLIQQ_SERVICES, PROVIDERS_BY_SERVICE, CLIQQ_FEATURED_PICKS
- `world-seven-cliqq-kiosk.tsx` (417L) — WorldSevenCliqqKiosk
- `world-seven-cliqq-steps.tsx` (322L) — CliqqInputView, CliqqConfirmView, CliqqSlipView
- `world-seven-fountain-view.tsx` (216L) — WorldSevenFountainView
- `world-seven-microwave-view.tsx` (253L) — WorldSevenMicrowaveView
- `world-seven-modal.tsx` (299L) — WorldSevenModal
- `world-seven-service-views.tsx` (368L) — WorldSevenServiceViews
- `world-shop-interior-hud.tsx` (101L) — WorldShopInteriorHud
- `world-shop-panel.tsx` (190L) — WorldShopPanel
- `world-shop-transition.tsx` (249L) — WorldShopTransition
- `world-starsbak-checkout-views.tsx` (423L) — StarsbakCondimentModal, StarsbakReviewView, StarsbakTrackerView
- `world-starsbak-customize-view.tsx` (446L) — StarsbakCustomizeView
- `world-starsbak-modal.tsx` ([!482L]) — WorldStarsbakModal
- `world-station-panels.tsx` (223L) — WorldOutdoorStationPanel
- `world-store-grind-strip.tsx` (91L) — WorldStoreGrindStrip
- `world-store-hud.tsx` (335L) — WorldStoreHud
- `world-store-overlay.tsx` (158L) — WorldStoreOverlay
- `world-store-ui.tsx` (274L) — StoreModalShell, KioskStepBar, StoreProductImage
- `world-telemetry-panel.tsx` (243L) — WorldTelemetryPanel
- `world-town-pulse-tab.tsx` (234L) — WorldTownPulseTab
- `world-ttt-modal.tsx` ([!472L]) — WorldTttModal
- `world-uno-card.tsx` ([!483L]) — UNO_CARD_PALETTE, UnoCardFace, UnoCardBack
- `world-uno-fx.tsx` (445L) — pickNextUnoBotName, hashUnoCardAngle, formatUnoClock
- `world-uno-hand.tsx` (331L) — UnoBottomHandTray, UnoDiscardStage
- `world-uno-modal.tsx` ([!480L]) — WorldUnoModal
- `world-uno-setup.tsx` (401L) — UnoPreMatchSetup, UnoFinishedOverlay
- `world-vehicle-hud.tsx` (425L) — WorldVehicleHud
- `world-whiteboard-panel.tsx` (278L) — WorldWhiteboardPanel
- `world-win-celebration.tsx` (394L) — UnoWinHero, TttWinLineOverlay, TttWinBanner
- `world-workspace.tsx` ([!494L]) — WorldWorkspace

### fps
- `fps/fps-buy-menu.tsx` (366L) — FpsBuyMenu
- `fps/fps-controls-sheet.tsx` (306L) — FpsControlsSheet
- `fps/fps-crosshair-overlay.tsx` (110L) — FpsCrosshairOverlay
- `fps/fps-hud-bottom-bar.tsx` (211L) — FpsHudBottomBar
- `fps/fps-hud.tsx` ([!488L]) — FpsHud
- `fps/fps-icons.tsx` (222L) — FpsWeaponIcon, FpsFireIcon, FpsScopeIcon
- `fps/fps-leaderboard-panel.tsx` (360L) — FpsPlayerFaceAvatar, FpsLeaderboardPanel
- `fps/fps-lobby-loadout-tab.tsx` (213L) — FpsLobbyLoadoutTab
- `fps/fps-lobby-modal.tsx` ([!465L]) — FpsLobbyModal
- `fps/fps-map-blueprint.tsx` (139L) — FpsMapBlueprint
- `fps/fps-mobile-controls.tsx` (452L) — FpsMobileControls
- `fps/fps-pause-menu.tsx` (94L) — FpsPauseMenu
- `fps/fps-post-match-modal.tsx` (135L) — FpsPostMatchModal
- `fps/fps-radar-minimap.tsx` (110L) — FpsRadarMinimap
- `fps/use-fps-controls.ts` (80L) — useFpsControlSettings
- `fps/world-fps-layer.tsx` (314L) — WorldFpsLayer

### moto-clusters
- `moto-clusters/cluster-icons.tsx` (40L) — TurnArrowIcon, HighBeamIcon, FuelPumpIcon
- `moto-clusters/realistic-moto-dash.tsx` (256L) — RealisticMotoDash
- `moto-clusters/yamaha-r15-cluster.tsx` (48L) — SteppedTachBar

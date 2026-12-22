import type * as THREE from "three";
import { describe, expect, it, vi } from "vitest";
import {
  DEFAULT_WORLD_AUDIO_SETTINGS,
  getWorldAudioSettings,
  setWorldAudioSettings,
  subscribeWorldAudioSettings,
  volumeToGain,
} from "@/lib/world/audio/audio-mixer";
import { computeSpatialAmbienceMix } from "@/lib/world/audio/spatial-ambience";
import { SOUNDTRACK_THEMES } from "@/lib/world/audio/world-soundtrack-themes";
import {
  DEFAULT_MIN_WARMUP_FRAMES,
  prewarmOppositeAngle,
  prewarmSceneTextures,
  WARMUP_SWEEP_YAW_OFFSETS,
} from "@/lib/world/engine/boot-warmup";

describe("world audio mixer, Animal Crossing themes & 360° warmup", () => {
  it("clamps volume settings, persists state, and notifies subscribers", () => {
    const spy = vi.fn();
    const unsub = subscribeWorldAudioSettings(spy);

    const updated = setWorldAudioSettings({ master: 1.5, ambience: -0.2, music: 0.7, muted: true });
    expect(updated.master).toBe(1);
    expect(updated.ambience).toBe(0);
    expect(updated.music).toBe(0.7);
    expect(updated.muted).toBe(true);
    expect(getWorldAudioSettings()).toEqual(updated);
    expect(spy).toHaveBeenCalledTimes(1);

    expect(volumeToGain(0)).toBe(0);
    expect(volumeToGain(0.5)).toBeGreaterThan(0.25);
    expect(volumeToGain(1)).toBeCloseTo(1, 5);

    unsub();
    setWorldAudioSettings(DEFAULT_WORLD_AUDIO_SETTINGS);
  });

  it("defines distinct Animal Crossing hourly themes for all 4 sky phases", () => {
    const phases = ["dawn", "day", "uwian", "night"] as const;
    const tempos = new Set<number>();
    for (const phase of phases) {
      const theme = SOUNDTRACK_THEMES[phase];
      expect(theme.id).toBe(phase);
      expect(theme.bars.length).toBe(8);
      expect(theme.beatSec).toBeGreaterThan(0.4);
      tempos.add(theme.beatSec);
      for (const bar of theme.bars) {
        expect(bar.bass).toBeGreaterThan(50);
        expect(bar.chord.length).toBeGreaterThanOrEqual(4);
        expect(bar.arp.length).toBe(4);
      }
    }
    expect(tempos.size).toBe(4);
  });

  it("provides audible island-wide ocean ambience outdoors and silences indoors", () => {
    const outdoor = computeSpatialAmbienceMix({
      listenerX3d: 0,
      listenerZ3d: 0,
      listenerYaw: 0,
      isInterior: false,
      isRidingVehicle: false,
    });
    expect(outdoor.oceanGain).toBeGreaterThanOrEqual(0.014);

    const coast = computeSpatialAmbienceMix({
      listenerX3d: 108,
      listenerZ3d: 0,
      listenerYaw: 0,
      isInterior: false,
      isRidingVehicle: false,
    });
    expect(coast.oceanGain).toBeGreaterThan(0.09);

    const indoor = computeSpatialAmbienceMix({
      listenerX3d: 0,
      listenerZ3d: 0,
      listenerYaw: 0,
      isInterior: true,
      isRidingVehicle: false,
    });
    expect(indoor.oceanGain).toBe(0);
  });

  it("sweeps 4 cardinal angles including 180° and deduplicates texture pre-uploads", () => {
    expect(DEFAULT_MIN_WARMUP_FRAMES).toBe(4);
    expect(WARMUP_SWEEP_YAW_OFFSETS).toContain(Math.PI);

    const texA = { isTexture: true } as unknown as THREE.Texture;
    const texB = { isTexture: true } as unknown as THREE.Texture;
    const initTexture = vi.fn();
    const renderer = { initTexture, render: vi.fn() } as unknown as THREE.WebGLRenderer;
    const root = {
      traverse(cb: (obj: unknown) => void) {
        cb({ material: { map: texA, bumpMap: texB } });
        cb({ material: [{ map: texA }, { emissiveMap: texB }] });
      },
    } as unknown as THREE.Object3D;

    const uploaded = prewarmSceneTextures(renderer, root);
    expect(uploaded).toBe(2);
    expect(initTexture).toHaveBeenCalledTimes(2);

    const yaws: number[] = [];
    prewarmOppositeAngle(
      renderer,
      {} as THREE.Scene,
      {} as THREE.Camera,
      [root],
      (yaw) => yaws.push(yaw),
      0.5,
    );
    expect(yaws).toEqual([0.5 + Math.PI, 0.5]);
    expect(renderer.render).toHaveBeenCalledTimes(1);
  });
});

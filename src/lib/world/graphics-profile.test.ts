import { describe, expect, it } from "vitest";
import {
  areRenderSettingsEqual,
  cleanGpuLabel,
  getWorldUiFxProfile,
  isLowQuality,
  isPotatoQuality,
  normalizeRenderSettings,
  scoreDeviceGraphicsCapabilities,
  stepDownGraphicsQuality,
  WORLD_QUALITY_TIERS,
} from "@/lib/world/graphics-profile";
import {
  avatarStyleMeshKey,
  HAT_ACCESSORY_OPTIONS,
  isLightHexColor,
  normalizeStyleForEditor,
  resolveAvatarStyle,
} from "@/lib/world/avatar/avatar-style-catalog";

describe("device graphics detection & Potato Mode tiers", () => {
  it("routes software renderers and WebGL1-only devices straight to Potato Mode at 30 FPS", () => {
    const sw = scoreDeviceGraphicsCapabilities({
      renderer: "ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)",
      vendor: "Google Inc.",
      isWebGL2: true,
      maxTextureSize: 8192,
      hardwareConcurrency: 4,
      deviceMemoryGb: 4,
      devicePixelRatio: 1,
      isCompactTouch: false,
      prefersReducedMotion: false,
      saveData: false,
    });
    expect(sw.quality).toBe("potato");
    expect(sw.fpsCap).toBe(30);
    expect(sw.isSoftwareRenderer).toBe(true);

    const webgl1 = scoreDeviceGraphicsCapabilities({
      renderer: "Intel HD Graphics 4000",
      vendor: "Intel",
      isWebGL2: false,
      maxTextureSize: 4096,
      hardwareConcurrency: 4,
      deviceMemoryGb: 4,
      devicePixelRatio: 1,
      isCompactTouch: false,
      prefersReducedMotion: false,
      saveData: false,
    });
    expect(webgl1.quality).toBe("potato");
    expect(webgl1.fpsCap).toBe(30);
  });

  it("assigns Potato Mode to low-RAM / dual-core / old Intel HD or Mali-G31 hardware", () => {
    const budgetPhone = scoreDeviceGraphicsCapabilities({
      renderer: "Mali-G31",
      vendor: "ARM",
      isWebGL2: true,
      maxTextureSize: 4096,
      hardwareConcurrency: 4,
      deviceMemoryGb: 2,
      devicePixelRatio: 2,
      isCompactTouch: true,
      prefersReducedMotion: false,
      saveData: false,
    });
    expect(budgetPhone.quality).toBe("potato");
    expect(budgetPhone.fpsCap).toBe(30);

    const oldLaptop = scoreDeviceGraphicsCapabilities({
      renderer: "ANGLE (Intel, Intel(R) UHD Graphics 600 Direct3D11 vs_5_0 ps_5_0, D3D11)",
      vendor: "Intel",
      isWebGL2: true,
      maxTextureSize: 8192,
      hardwareConcurrency: 2,
      deviceMemoryGb: 4,
      devicePixelRatio: 1,
      isCompactTouch: false,
      prefersReducedMotion: false,
      saveData: false,
    });
    expect(oldLaptop.quality).toBe("potato");
    expect(oldLaptop.gpuLabel).toContain("Intel");
  });

  it("assigns Eco to mid-tier touch phones and High to discrete desktop GPUs", () => {
    const midMobile = scoreDeviceGraphicsCapabilities({
      renderer: "Adreno (TM) 619",
      vendor: "Qualcomm",
      isWebGL2: true,
      maxTextureSize: 8192,
      hardwareConcurrency: 4,
      deviceMemoryGb: 4,
      devicePixelRatio: 2.5,
      isCompactTouch: true,
      prefersReducedMotion: false,
      saveData: false,
    });
    expect(midMobile.quality).toBe("eco");
    expect(midMobile.fpsCap).toBe(60);

    const desktopRtx = scoreDeviceGraphicsCapabilities({
      renderer: "ANGLE (NVIDIA, NVIDIA GeForce RTX 4060 Direct3D11 vs_5_0 ps_5_0, D3D11)",
      vendor: "NVIDIA",
      isWebGL2: true,
      maxTextureSize: 16384,
      hardwareConcurrency: 12,
      deviceMemoryGb: 8,
      devicePixelRatio: 1.5,
      isCompactTouch: false,
      prefersReducedMotion: false,
      saveData: false,
    });
    expect(desktopRtx.quality).toBe("high");
    expect(desktopRtx.fpsCap).toBe(60);
  });

  it("classifies quality tier helpers and runtime auto-downgrade ladder cleanly", () => {
    expect(WORLD_QUALITY_TIERS.map((t) => t.id)).toEqual([
      "potato",
      "eco",
      "balanced",
      "high",
    ]);
    expect(isPotatoQuality("potato")).toBe(true);
    expect(isPotatoQuality("eco")).toBe(false);
    expect(isLowQuality("potato")).toBe(true);
    expect(isLowQuality("eco")).toBe(true);
    expect(isLowQuality("balanced")).toBe(false);
    expect(stepDownGraphicsQuality("high")).toBe("balanced");
    expect(stepDownGraphicsQuality("balanced")).toBe("eco");
    expect(stepDownGraphicsQuality("eco")).toBe("potato");
    expect(stepDownGraphicsQuality("potato")).toBeNull();
    expect(
      cleanGpuLabel("ANGLE (Intel, Intel(R) UHD Graphics 620 Direct3D11 vs_5_0 ps_5_0, D3D11)"),
    ).toBe("Intel UHD Graphics 620");
  });

  it("scales UI/FX profile capabilities strictly across potato, eco, balanced, and high tiers", () => {
    const potato = getWorldUiFxProfile("potato");
    const eco = getWorldUiFxProfile("eco");
    const balanced = getWorldUiFxProfile("balanced");
    const high = getWorldUiFxProfile("high");

    expect(potato.backdropBlur).toBe(false);
    expect(potato.cardFlightAnim).toBe(false);
    expect(potato.cardShadows).toBe(false);
    expect(potato.celebrationParticles).toBe(false);
    expect(potato.scrimClass).not.toContain("backdrop-blur");

    expect(eco.backdropBlur).toBe(false);
    expect(eco.cardFlightAnim).toBe(true);
    expect(eco.dealStagger).toBe(false);
    expect(eco.ringSpinAnim).toBe(false);

    expect(balanced.backdropBlur).toBe(true);
    expect(balanced.dealStagger).toBe(true);
    expect(balanced.ambientGlow).toBe(true);
    expect(balanced.celebrationParticles).toBe(false);

    expect(high.backdropBlur).toBe(true);
    expect(high.celebrationParticles).toBe(true);
    expect(high.fxScale).toBe(1);
    expect(high.flightDurationMs).toBeGreaterThan(eco.flightDurationMs);
  });

  it("normalizes and compares saved graphics preferences including DB fallback presets", () => {
    const profile = scoreDeviceGraphicsCapabilities({
      renderer: "Adreno (TM) 619",
      vendor: "Qualcomm",
      isWebGL2: true,
      maxTextureSize: 8192,
      hardwareConcurrency: 4,
      deviceMemoryGb: 4,
      devicePixelRatio: 2,
      isCompactTouch: true,
      prefersReducedMotion: false,
      saveData: false,
    });
    const manual = normalizeRenderSettings(
      { quality: "potato", fpsCap: 30, showFps: true, autoQuality: false },
      profile,
    );
    expect(manual).toEqual({
      quality: "potato",
      fpsCap: 30,
      showFps: true,
      autoQuality: false,
    });
    const autoSaved = normalizeRenderSettings(
      { quality: "high", fpsCap: 30, showFps: true, autoQuality: true },
      profile,
    );
    expect(autoSaved).toEqual({
      quality: profile.quality,
      fpsCap: 30,
      showFps: true,
      autoQuality: true,
    });
    expect(areRenderSettingsEqual(manual, { ...manual })).toBe(true);
    expect(areRenderSettingsEqual(manual, autoSaved)).toBe(false);
  });
});

describe("avatar style edge-case normalization & swatch contrast", () => {
  it("deduplicates legacy glasses accessory into eyewear and excludes glasses from hat list", () => {
    expect(HAT_ACCESSORY_OPTIONS.some((o) => o.id === "glasses")).toBe(false);
    const normalized = normalizeStyleForEditor({
      shirtColor: "#5B8DEF",
      skinColor: "#F5D0B5",
      accessory: "glasses",
    });
    expect(normalized.accessory).toBe("none");
    expect(normalized.eyewear).toBe("glasses");
  });

  it("flags light hex swatches for dark checkmark contrast and updates mesh key on long-chin skin change", () => {
    expect(isLightHexColor("#F8FAFC")).toBe(true);
    expect(isLightHexColor("#FDE8D8")).toBe(true);
    expect(isLightHexColor("#2D1B14")).toBe(false);
    expect(isLightHexColor("#1E293B")).toBe(false);

    const k1 = avatarStyleMeshKey(
      resolveAvatarStyle({
        shirtColor: "#5B8DEF",
        skinColor: "#FDE8D8",
        accessory: "none",
        chinStyle: "long",
      }),
    );
    const k2 = avatarStyleMeshKey(
      resolveAvatarStyle({
        shirtColor: "#5B8DEF",
        skinColor: "#2D1B14",
        accessory: "none",
        chinStyle: "long",
      }),
    );
    expect(k1).not.toBe(k2);
  });
});

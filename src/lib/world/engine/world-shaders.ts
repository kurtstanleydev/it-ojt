import type * as THREE from "three";
import type { SkyPalette } from "@/lib/world/sky";

export interface WorldShaderUniforms {
  uOjtTime: { value: number };
  uOjtWind: { value: number };
  uOjtWetness: { value: number };
  uOjtCloudOffset: { value: number };
  uOjtSunDir: { value: THREE.Vector3 };
  uOjtSunColor: { value: THREE.Color };
  uOjtSkyHorizon: { value: THREE.Color };
}

export function createWorldShaderUniforms(three: typeof THREE): WorldShaderUniforms {
  return {
    uOjtTime: { value: 0 },
    uOjtWind: { value: 1 },
    uOjtWetness: { value: 0 },
    uOjtCloudOffset: { value: 0 },
    uOjtSunDir: { value: new three.Vector3(0.5, 0.72, -0.45).normalize() },
    uOjtSunColor: { value: new three.Color("#FFF8E1") },
    uOjtSkyHorizon: { value: new three.Color("#CEF2FF") },
  };
}

export function syncWorldShaderSkyUniforms(
  uniforms: WorldShaderUniforms,
  sky: SkyPalette,
): void {
  uniforms.uOjtSunDir.value
    .set(sky.sunPos[0], sky.sunPos[1], sky.sunPos[2])
    .normalize();
  uniforms.uOjtSunColor.value.set(sky.sunColor);
  uniforms.uOjtSkyHorizon.value.set(sky.skyHorizon);
}

export interface FoliageWindOptions {
  readonly amp: number;
  readonly freq: number;
  readonly baseOffset?: number;
  readonly span?: number;
  readonly radialAxis?: "z";
  readonly backlight?: number;
  readonly keySuffix: string;
}

/**
 * Attaches zero-CPU GPU vertex wind + subtle sun-aligned foliage wrap backlighting
 * via Three.js `onBeforeCompile`. Works identically on instanced and static Lambert meshes,
 * preserves batching, and disables cleanly when `uOjtWind == 0` (Potato / reducedMotion).
 */
export function attachFoliageWindShader(
  mat: THREE.MeshLambertMaterial,
  uniforms: WorldShaderUniforms,
  opts: FoliageWindOptions,
): void {
  const amp = opts.amp.toFixed(4);
  const freq = opts.freq.toFixed(3);
  const baseOff = (opts.baseOffset ?? -0.5).toFixed(3);
  const invSpan = (1 / Math.max(0.05, opts.span ?? 1.5)).toFixed(4);
  const backlight = (opts.backlight ?? 0.11).toFixed(3);
  const isRadialZ = opts.radialAxis === "z";
  const cacheKey = `ojt-foliage-wind-v1:${opts.keySuffix}`;

  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOjtTime = uniforms.uOjtTime;
    shader.uniforms.uOjtWind = uniforms.uOjtWind;
    shader.uniforms.uOjtWetness = uniforms.uOjtWetness;
    shader.uniforms.uOjtSunDir = uniforms.uOjtSunDir;
    shader.uniforms.uOjtSunColor = uniforms.uOjtSunColor;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uOjtTime;
uniform float uOjtWind;
varying vec3 vOjtWorldNormal;
varying float vOjtTipFactor;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
vec3 ojtNormTmp = objectNormal;
vec2 ojtAnchorXZ = modelMatrix[3].xz;
#ifdef USE_INSTANCING
  ojtNormTmp = mat3( instanceMatrix ) * ojtNormTmp;
  ojtAnchorXZ = ( modelMatrix * vec4( instanceMatrix[3].xyz, 1.0 ) ).xz;
#endif
vOjtWorldNormal = normalize( mat3( modelMatrix ) * ojtNormTmp );
float ojtTip = ${
          isRadialZ
            ? `clamp( abs( position.z ) * ${invSpan}, 0.0, 1.0 )`
            : `clamp( ( position.y - (${baseOff}) ) * ${invSpan}, 0.0, 1.0 )`
        };
vOjtTipFactor = ojtTip;
float ojtPhase = uOjtTime * ${freq} + ojtAnchorXZ.x * 0.21 + ojtAnchorXZ.y * 0.17;
float ojtGust = 0.78 + 0.28 * sin( uOjtTime * 0.55 + ojtAnchorXZ.x * 0.055 );
float ojtSway = ( sin( ojtPhase ) + 0.35 * sin( ojtPhase * 1.9 + 1.1 ) ) * ojtGust * ${amp} * ojtTip * uOjtWind;
transformed.x += ojtSway;
transformed.z += cos( ojtPhase * 0.85 ) * ${amp} * 0.45 * ojtTip * uOjtWind;
${isRadialZ ? "transformed.y -= abs( ojtSway ) * 0.32;" : ""}`,
      );

    if (opts.backlight !== 0) {
      shader.fragmentShader = shader.fragmentShader
        .replace(
          "#include <common>",
          `#include <common>
uniform vec3 uOjtSunDir;
uniform vec3 uOjtSunColor;
uniform float uOjtWetness;
varying vec3 vOjtWorldNormal;
varying float vOjtTipFactor;`,
        )
        .replace(
          "#include <lights_fragment_end>",
          `#include <lights_fragment_end>
float ojtSunUp = smoothstep( -0.05, 0.25, uOjtSunDir.y );
float ojtWrap = clamp( ( dot( normalize( vOjtWorldNormal ), uOjtSunDir ) + 0.42 ) / 1.42, 0.0, 1.0 );
reflectedLight.directDiffuse += diffuseColor.rgb * uOjtSunColor * ( ojtWrap * vOjtTipFactor * ${backlight} * ojtSunUp * ( 1.0 - uOjtWetness * 0.65 ) );`,
        );
    }
  };
  mat.needsUpdate = true;
}

export interface GroundMacroOptions {
  readonly kind: "grass" | "asphalt" | "cobble";
  readonly wetDarken: number;
  readonly cloudStrength: number;
  readonly puddleBoost?: number;
}

/**
 * Attaches world-space anti-tiling macro variation, subtle drifting cloud dapple,
 * physical wet-surface darkening, and organic wet rain puddle roughness patches
 * onto ground/road/cobblestone materials at 0 extra draw calls.
 */
export function attachGroundMacroShader(
  mat: THREE.MeshLambertMaterial | THREE.MeshStandardMaterial,
  uniforms: WorldShaderUniforms,
  opts: GroundMacroOptions,
): void {
  const isStandard = "roughness" in mat && typeof mat.roughness === "number";
  const wetMin = (1 - opts.wetDarken).toFixed(3);
  const cloudStr = opts.cloudStrength.toFixed(3);
  const puddleBoost = (opts.puddleBoost ?? 0).toFixed(3);
  const cacheKey = `ojt-ground-macro-v1:${opts.kind}:${isStandard ? "std" : "lam"}`;

  const macroTintSnippet =
    opts.kind === "grass"
      ? "diffuseColor.rgb *= vec3( 1.0 + ojtMacro * 0.045, 1.0 + ojtMacro * 0.055, 1.0 - ojtMacro * 0.024 );"
      : "diffuseColor.rgb *= ( 1.0 + ojtMacro * 0.042 );";

  mat.customProgramCacheKey = () => cacheKey;
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOjtWetness = uniforms.uOjtWetness;
    shader.uniforms.uOjtCloudOffset = uniforms.uOjtCloudOffset;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
varying vec3 vOjtWorldPos;`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
vec4 ojtWp = vec4( transformed, 1.0 );
#ifdef USE_INSTANCING
  ojtWp = instanceMatrix * ojtWp;
#endif
ojtWp = modelMatrix * ojtWp;
vOjtWorldPos = ojtWp.xyz;`,
      );

    let frag = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uOjtWetness;
uniform float uOjtCloudOffset;
varying vec3 vOjtWorldPos;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float ojtM1 = sin( vOjtWorldPos.x * 0.072 + cos( vOjtWorldPos.z * 0.061 ) * 1.35 ) * cos( vOjtWorldPos.z * 0.079 - sin( vOjtWorldPos.x * 0.047 ) * 1.15 );
float ojtM2 = sin( vOjtWorldPos.x * 0.19 - vOjtWorldPos.z * 0.16 ) * 0.5;
float ojtMacro = ojtM1 * 0.65 + ojtM2 * 0.35;
${macroTintSnippet}
float ojtCloudWave = sin( ( vOjtWorldPos.x - uOjtCloudOffset ) * 0.038 + vOjtWorldPos.z * 0.017 ) * cos( vOjtWorldPos.z * 0.032 - ( vOjtWorldPos.x - uOjtCloudOffset ) * 0.013 );
float ojtCloudMask = smoothstep( 0.22, 0.86, ojtCloudWave );
diffuseColor.rgb *= ( 1.0 - ojtCloudMask * ${cloudStr} * ( 1.0 - uOjtWetness ) );
diffuseColor.rgb *= mix( 1.0, ${wetMin}, uOjtWetness );`,
      );

    if (isStandard && opts.puddleBoost && opts.puddleBoost > 0) {
      frag = frag.replace(
        "#include <roughnessmap_fragment>",
        `#include <roughnessmap_fragment>
if ( uOjtWetness > 0.01 ) {
  float ojtPuddleNoise = sin( vOjtWorldPos.x * 0.27 + sin( vOjtWorldPos.z * 0.19 ) * 1.4 ) * cos( vOjtWorldPos.z * 0.24 - cos( vOjtWorldPos.x * 0.18 ) * 1.3 );
  float ojtPuddle = smoothstep( 0.12, 0.68, ojtPuddleNoise );
  roughnessFactor = clamp( roughnessFactor - ojtPuddle * uOjtWetness * ${puddleBoost}, 0.14, 1.0 );
}`,
      );
    }

    shader.fragmentShader = frag;
  };
  mat.needsUpdate = true;
}

/**
 * Attaches gentle shoreline wave vertex undulation, grazing-angle Fresnel sky reflection,
 * and dual-scrolling shallow turquoise lagoon caustics onto the island ocean mesh
 * at 0 extra draw calls.
 */
export function attachLagoonWaterShader(
  mat: THREE.MeshStandardMaterial,
  uniforms: WorldShaderUniforms,
): void {
  mat.customProgramCacheKey = () => "ojt-lagoon-water-v1";
  mat.onBeforeCompile = (shader) => {
    shader.uniforms.uOjtTime = uniforms.uOjtTime;
    shader.uniforms.uOjtWind = uniforms.uOjtWind;
    shader.uniforms.uOjtSunDir = uniforms.uOjtSunDir;
    shader.uniforms.uOjtSunColor = uniforms.uOjtSunColor;
    shader.uniforms.uOjtSkyHorizon = uniforms.uOjtSkyHorizon;
    shader.uniforms.uOjtWetness = uniforms.uOjtWetness;

    shader.vertexShader = shader.vertexShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uOjtTime;
uniform float uOjtWind;
varying vec3 vOjtWorldPos;
varying float vOjtShoreDist;`,
      )
      .replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>
float ojtEdgeX = max( 0.0, abs( position.x ) - 117.0 );
float ojtEdgeZ = max( 0.0, abs( position.z - 7.5 ) - 85.0 );
float ojtShore = max( ojtEdgeX, ojtEdgeZ );
vOjtShoreDist = ojtShore;
float ojtWaveMask = smoothstep( 0.5, 10.0, ojtShore ) * min( 1.25, uOjtWind );
float ojtSwell = ( sin( position.x * 0.16 + uOjtTime * 1.35 ) * 0.55 + cos( position.z * 0.14 - uOjtTime * 1.05 ) * 0.45 ) * 0.065 * ojtWaveMask;
transformed.y += ojtSwell;`,
      )
      .replace(
        "#include <project_vertex>",
        `#include <project_vertex>
vec4 ojtWaterWp = modelMatrix * vec4( transformed, 1.0 );
vOjtWorldPos = ojtWaterWp.xyz;`,
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        "#include <common>",
        `#include <common>
uniform float uOjtTime;
uniform vec3 uOjtSunDir;
uniform vec3 uOjtSunColor;
uniform vec3 uOjtSkyHorizon;
uniform float uOjtWetness;
varying vec3 vOjtWorldPos;
varying float vOjtShoreDist;`,
      )
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
float ojtShallowBand = 1.0 - smoothstep( 0.4, 16.5, vOjtShoreDist );
if ( ojtShallowBand > 0.01 ) {
  vec2 ojtCp1 = vOjtWorldPos.xz * 0.48 + vec2( uOjtTime * 0.34, uOjtTime * 0.21 );
  vec2 ojtCp2 = vOjtWorldPos.xz * 0.39 - vec2( uOjtTime * 0.26, -uOjtTime * 0.29 );
  float ojtC1 = sin( ojtCp1.x + cos( ojtCp1.y * 1.3 ) );
  float ojtC2 = sin( ojtCp2.y + cos( ojtCp2.x * 1.2 ) );
  float ojtCaustic = pow( clamp( 0.5 + 0.5 * ( ojtC1 * ojtC2 ), 0.0, 1.0 ), 3.2 );
  float ojtDayFactor = smoothstep( -0.05, 0.28, uOjtSunDir.y ) * ( 1.0 - uOjtWetness * 0.55 );
  diffuseColor.rgb += uOjtSunColor * ( ojtCaustic * ojtShallowBand * 0.16 * ojtDayFactor );
}
float ojtCrest = smoothstep( 0.0, 2.2, vOjtShoreDist ) * ( 1.0 - smoothstep( 2.2, 5.2, vOjtShoreDist ) );
float ojtCrestWave = smoothstep( 0.45, 0.95, sin( vOjtShoreDist * 2.4 - uOjtTime * 2.1 + vOjtWorldPos.x * 0.08 ) );
diffuseColor.rgb += vec3( 0.11, 0.15, 0.16 ) * ( ojtCrest * ojtCrestWave );`,
      )
      .replace(
        "#include <opaque_fragment>",
        `vec3 ojtViewVec = normalize( cameraPosition - vOjtWorldPos );
float ojtFresnel = pow( 1.0 - clamp( ojtViewVec.y, 0.0, 1.0 ), 3.2 );
outgoingLight = mix( outgoingLight, uOjtSkyHorizon * ( 0.88 - uOjtWetness * 0.12 ), ojtFresnel * 0.34 );
#include <opaque_fragment>`,
      );
  };
  mat.needsUpdate = true;
}

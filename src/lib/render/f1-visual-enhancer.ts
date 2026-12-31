/**
 * Phase 4 WebGL2 / Three.js visual enhancement planner:
 * - Calibrated ACES Filmic GLSL & CPU curve
 * - Smooth dynamic exposure adaptation across sun elevation, overcast/rain, and glare
 * - Preset-scaled lighting, shadow resolution, PMREM resolution, bloom, era broadcast grade,
 *   dynamic speed FOV, floor sparks, lockup smoke, and wet spray visibility.
 *
 * Preset `low` falls back cleanly with heavy post-processing disabled for stable 60 FPS.
 */
import type { EraId } from "@/career/types";
import {
  resolveActiveBroadcastLook,
  type ActiveBroadcastLook,
  type F1VisualSettings,
} from "@/lib/settings/f1-visual-settings";

export const ACES_FILMIC_CALIBRATED_GLSL = /* glsl */ `
#ifndef ACES_FILMIC_CALIBRATED_INCLUDED
#define ACES_FILMIC_CALIBRATED_INCLUDED
vec3 acesFilmicCalibrated(vec3 x) {
  // Reject non-finite HDR samples via IEEE exponent bits (matches finite-guard.ts).
  vec3 c = any(equal(floatBitsToUint(x) & 0x7f800000u, uvec3(0x7f800000u))) ? vec3(0.0) : max(x, vec3(0.0));
  c *= 0.96;
  const float a = 2.51;
  const float b = 0.03;
  const float d = 2.43;
  const float e = 0.59;
  const float f = 0.14;
  return clamp((c * (a * c + b)) / (c * (d * c + e) + f), 0.0, 1.0);
}
#endif
`;

/** CPU reference of the calibrated ACES Filmic tone-mapping curve (used by verification tests). */
export function acesFilmicChannel(x: number): number {
  if (!Number.isFinite(x) || x <= 0) return 0;
  const c = x * 0.96;
  const num = c * (2.51 * c + 0.03);
  const den = c * (2.43 * c + 0.59) + 0.14;
  return Math.min(1, Math.max(0, num / den));
}

export function acesFilmicRgb(r: number, g: number, b: number): [number, number, number] {
  return [acesFilmicChannel(r), acesFilmicChannel(g), acesFilmicChannel(b)];
}

/** Smooth exposure controller avoiding abrupt brightness jumps when entering shadows or glare. */
export class F1DynamicExposureController {
  private currentScale = 1.0;

  get value(): number {
    return this.currentScale;
  }

  reset(): void {
    this.currentScale = 1.0;
  }

  step(
    dtS: number,
    enabled: boolean,
    ctx: { sunElevationDeg: number; cloud: number; rain: number; sunGlare: number },
  ): number {
    const dt = Number.isFinite(dtS) ? Math.min(0.25, Math.max(0, dtS)) : 0;
    if (!enabled) {
      this.currentScale = 1.0;
      return 1.0;
    }

    const elev = Number.isFinite(ctx.sunElevationDeg) ? ctx.sunElevationDeg : 20;
    const cloud = Math.min(1, Math.max(0, ctx.cloud));
    const rain = Math.min(1, Math.max(0, ctx.rain));
    const glare = Math.min(1, Math.max(0, ctx.sunGlare));

    // Gently lift overcast/rain/low-dusk scenes and pull back slightly when facing bright sun glare.
    const lowSunLift = elev > -2 && elev < 16 ? (16 - elev) / 18 : 0;
    const rawTarget = 1.0 + cloud * 0.07 + rain * 0.05 + lowSunLift * 0.05 - glare * 0.11;
    const target = Math.min(1.14, Math.max(0.92, rawTarget));

    const tau = target > this.currentScale ? 1.1 : 0.65;
    const k = dt > 0 ? 1 - Math.exp(-dt / tau) : 1;
    this.currentScale += (target - this.currentScale) * k;
    return this.currentScale;
  }
}

export interface F1VisualFramePlan {
  preset: "low" | "medium" | "high";
  acesFilmic: boolean;
  dynamicExposure: boolean;
  broadcastLook: ActiveBroadcastLook;
  gradeContrast: number;
  gradeSaturation: number;
  /** -1 (cool neutral) .. +1 (warm classic TV highlights / cooler shadows) */
  gradeWarmSplit: number;
  bloomEnabled: boolean;
  bloomIntensity: number;
  bloomThreshold: number;
  shadowMapSize: 1024 | 2048 | 3072;
  shadowRadius: number;
  pmremSize: 256 | 512;
  envIntensityMult: number;
  sparkClearanceM: number;
  sparkGain: number;
  lockupSmokeEnabled: boolean;
  wetSprayBoost: number;
  /** Minimum speed-FOV slider share added subtly in non-VR single-screen driving views. */
  minSpeedFovShare: number;
}

/** Computes all preset-scaled Phase 4 WebGL2 visual parameters. Low always disables heavy post effects. */
export function computeF1VisualFramePlan(
  preset: "low" | "medium" | "high",
  settings: F1VisualSettings,
  eraId: EraId | null,
  speedKmh: number,
  wetness: number,
  suspensionCompressionMm = 0,
): F1VisualFramePlan {
  if (preset === "low") {
    return {
      preset,
      acesFilmic: false,
      dynamicExposure: false,
      broadcastLook: "off",
      gradeContrast: 0,
      gradeSaturation: 0,
      gradeWarmSplit: 0,
      bloomEnabled: false,
      bloomIntensity: 0,
      bloomThreshold: 1.25,
      shadowMapSize: 1024,
      shadowRadius: 1.5,
      pmremSize: 256,
      envIntensityMult: 1.0,
      sparkClearanceM: 0,
      sparkGain: 1.0,
      lockupSmokeEnabled: false,
      wetSprayBoost: 1.0,
      minSpeedFovShare: 0,
    };
  }

  const broadcastLook = resolveActiveBroadcastLook(settings.broadcastLook, preset, eraId);
  const gradeContrast =
    broadcastLook === "classic_2000s" ? 0.085 : broadcastLook === "modern_clean" ? 0.025 : 0;
  const gradeSaturation =
    broadcastLook === "classic_2000s" ? 0.11 : broadcastLook === "modern_clean" ? 0.02 : 0;
  const gradeWarmSplit =
    broadcastLook === "classic_2000s" ? 0.42 : broadcastLook === "modern_clean" ? -0.06 : 0;

  const isHigh = preset === "high";
  const highSpeed = Number.isFinite(speedKmh) ? speedKmh : 0;
  const compressed = Number.isFinite(suspensionCompressionMm) && suspensionCompressionMm >= 28;
  const sparkThresholdKmh = isHigh ? 205 : 215;
  const sparkBaseClear = isHigh ? 0.0045 : 0.0025;
  const sparkClearanceM =
    settings.enhancedSparks && highSpeed >= sparkThresholdKmh
      ? sparkBaseClear + (compressed ? 0.002 : 0)
      : 0;

  const wetBoost =
    settings.enhancedWetSpray && wetness > 0.12
      ? isHigh
        ? 1.6
        : 1.35
      : 1.0;

  return {
    preset,
    acesFilmic: settings.toneMapping === "aces_filmic",
    dynamicExposure: settings.dynamicExposure,
    broadcastLook,
    gradeContrast,
    gradeSaturation,
    gradeWarmSplit,
    bloomEnabled: true,
    bloomIntensity: isHigh ? 0.32 : 0.22,
    bloomThreshold: isHigh ? 1.08 : 1.18,
    shadowMapSize: isHigh ? 3072 : 2048,
    shadowRadius: isHigh ? 10 : 3.5,
    pmremSize: isHigh ? 512 : 256,
    envIntensityMult: isHigh ? 1.12 : 1.06,
    sparkClearanceM,
    sparkGain: settings.enhancedSparks ? (isHigh ? 1.35 : 1.15) : 1.0,
    lockupSmokeEnabled: settings.lockupSmoke,
    wetSprayBoost: wetBoost,
    minSpeedFovShare: settings.dynamicSpeedFov ? (isHigh ? 0.38 : 0.3) : 0,
  };
}

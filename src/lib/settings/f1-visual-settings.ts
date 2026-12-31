/**
 * Device-local visual & historical HUD settings for the F1 Career & AI Overhaul (Phase 4).
 * Stored under its own device-only key (`lc.f1VisualSettings`) so `DEFAULT_PLAYER_SETTINGS`
 * and cloud account sync schemas stay untouched and backward compatible.
 */
import { useSyncExternalStore } from "react";
import type { EraId, HudThemeId } from "@/career/types";
import type { GraphicsQuality } from "@/lib/render/graphics-preset";

export const F1_VISUAL_SETTINGS_KEY = "lc.f1VisualSettings";

export type HistoricalHudChoice = "auto" | "off" | HudThemeId;
export type F1GraphicsPresetOverride = "follow_game" | "low" | "medium" | "high";
export type F1ToneMappingMode = "aces_filmic" | "gt7";
export type F1BroadcastLookChoice = "auto" | "off" | "classic_2000s" | "modern_clean";
export type ActiveBroadcastLook = "off" | "classic_2000s" | "modern_clean";

export interface F1VisualSettings {
  /** Auto selects `era.defaultHudTheme` in Career mode and leaves Quick Race on standard HUD. */
  hudTheme: HistoricalHudChoice;
  /** Scales shadows, PMREM, bloom, color grade, and particle effects. */
  presetOverride: F1GraphicsPresetOverride;
  /** ACES Filmic calibrated curve or LibreCorsa's default GT7 curve. */
  toneMapping: F1ToneMappingMode;
  /** Smooth exposure adaptation across sun elevation, clouds, rain, and glare. */
  dynamicExposure: boolean;
  /** Era broadcast color grading (warm 2000s TV vs clean modern broadcast). */
  broadcastLook: F1BroadcastLookChoice;
  /** Subtle speed-proportional dynamic FOV (disabled in VR/triple-screen/menus). */
  dynamicSpeedFov: boolean;
  /** Enhanced high-speed / suspension-compression floor sparks. */
  enhancedSparks: boolean;
  /** Light front-wheel lockup smoke on player hard braking and AI `PressErr` lockups. */
  lockupSmoke: boolean;
  /** More visible rooster-tail spray behind cars in wet weather. */
  enhancedWetSpray: boolean;
}

export const DEFAULT_F1_VISUAL_SETTINGS: Readonly<F1VisualSettings> = {
  hudTheme: "auto",
  presetOverride: "follow_game",
  toneMapping: "aces_filmic",
  dynamicExposure: true,
  broadcastLook: "auto",
  dynamicSpeedFov: true,
  enhancedSparks: true,
  lockupSmoke: true,
  enhancedWetSpray: true,
};

const VALID_HUD_CHOICES: ReadonlySet<string> = new Set([
  "auto",
  "off",
  "era_2000_classic",
  "era_2007_v8",
  "era_2011_kers",
  "era_2018_modern",
]);

const VALID_PRESET_OVERRIDES: ReadonlySet<string> = new Set([
  "follow_game",
  "low",
  "medium",
  "high",
]);

const VALID_TONE_MAPPINGS: ReadonlySet<string> = new Set(["aces_filmic", "gt7"]);

const VALID_BROADCAST_LOOKS: ReadonlySet<string> = new Set([
  "auto",
  "off",
  "classic_2000s",
  "modern_clean",
]);

export function parseF1VisualSettings(raw: unknown): F1VisualSettings {
  const o = raw && typeof raw === "object" ? (raw as Record<string, unknown>) : {};
  return {
    hudTheme: typeof o.hudTheme === "string" && VALID_HUD_CHOICES.has(o.hudTheme)
      ? (o.hudTheme as HistoricalHudChoice)
      : DEFAULT_F1_VISUAL_SETTINGS.hudTheme,
    presetOverride: typeof o.presetOverride === "string" && VALID_PRESET_OVERRIDES.has(o.presetOverride)
      ? (o.presetOverride as F1GraphicsPresetOverride)
      : DEFAULT_F1_VISUAL_SETTINGS.presetOverride,
    toneMapping: typeof o.toneMapping === "string" && VALID_TONE_MAPPINGS.has(o.toneMapping)
      ? (o.toneMapping as F1ToneMappingMode)
      : DEFAULT_F1_VISUAL_SETTINGS.toneMapping,
    dynamicExposure: typeof o.dynamicExposure === "boolean"
      ? o.dynamicExposure
      : DEFAULT_F1_VISUAL_SETTINGS.dynamicExposure,
    broadcastLook: typeof o.broadcastLook === "string" && VALID_BROADCAST_LOOKS.has(o.broadcastLook)
      ? (o.broadcastLook as F1BroadcastLookChoice)
      : DEFAULT_F1_VISUAL_SETTINGS.broadcastLook,
    dynamicSpeedFov: typeof o.dynamicSpeedFov === "boolean"
      ? o.dynamicSpeedFov
      : DEFAULT_F1_VISUAL_SETTINGS.dynamicSpeedFov,
    enhancedSparks: typeof o.enhancedSparks === "boolean"
      ? o.enhancedSparks
      : DEFAULT_F1_VISUAL_SETTINGS.enhancedSparks,
    lockupSmoke: typeof o.lockupSmoke === "boolean"
      ? o.lockupSmoke
      : DEFAULT_F1_VISUAL_SETTINGS.lockupSmoke,
    enhancedWetSpray: typeof o.enhancedWetSpray === "boolean"
      ? o.enhancedWetSpray
      : DEFAULT_F1_VISUAL_SETTINGS.enhancedWetSpray,
  };
}

let cachedSettings: F1VisualSettings | null = null;
const listeners = new Set<() => void>();

function readFromStorage(): F1VisualSettings {
  if (typeof window === "undefined") return { ...DEFAULT_F1_VISUAL_SETTINGS };
  try {
    const raw = window.localStorage.getItem(F1_VISUAL_SETTINGS_KEY);
    if (!raw) return { ...DEFAULT_F1_VISUAL_SETTINGS };
    return parseF1VisualSettings(JSON.parse(raw));
  } catch {
    return { ...DEFAULT_F1_VISUAL_SETTINGS };
  }
}

function writeToStorage(next: F1VisualSettings): void {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(F1_VISUAL_SETTINGS_KEY, JSON.stringify(next));
  } catch {
    // Storage unavailable or full
  }
}

export function getF1VisualSettings(): F1VisualSettings {
  if (cachedSettings === null) {
    cachedSettings = readFromStorage();
  }
  return cachedSettings;
}

export function updateF1VisualSettings(
  patch: Partial<F1VisualSettings> | ((prev: F1VisualSettings) => F1VisualSettings),
): F1VisualSettings {
  const prev = getF1VisualSettings();
  const nextRaw = typeof patch === "function" ? patch(prev) : { ...prev, ...patch };
  const next = parseF1VisualSettings(nextRaw);
  cachedSettings = next;
  writeToStorage(next);
  for (const l of listeners) l();
  return next;
}

export function resetF1VisualSettings(): F1VisualSettings {
  const next = { ...DEFAULT_F1_VISUAL_SETTINGS };
  cachedSettings = next;
  if (typeof window !== "undefined") {
    try {
      window.localStorage.removeItem(F1_VISUAL_SETTINGS_KEY);
    } catch {
      // Storage unavailable
    }
  }
  for (const l of listeners) l();
  return next;
}

export function subscribeF1VisualSettings(listener: () => void): () => void {
  listeners.add(listener);
  const onStorage = (ev: StorageEvent) => {
    if (ev.key === F1_VISUAL_SETTINGS_KEY) {
      cachedSettings = readFromStorage();
      listener();
    }
  };
  if (typeof window !== "undefined") {
    window.addEventListener("storage", onStorage);
  }
  return () => {
    listeners.delete(listener);
    if (typeof window !== "undefined") {
      window.removeEventListener("storage", onStorage);
    }
  };
}

const SERVER_SNAPSHOT: Readonly<F1VisualSettings> = DEFAULT_F1_VISUAL_SETTINGS;

export function useF1VisualSettings(): F1VisualSettings {
  return useSyncExternalStore(
    subscribeF1VisualSettings,
    getF1VisualSettings,
    () => SERVER_SNAPSHOT as F1VisualSettings,
  );
}

/** Resolves the effective Low / Medium / High tier for F1 Phase 4 visual enhancements. */
export function resolveEffectiveF1Preset(
  gameQuality: GraphicsQuality,
  settings: F1VisualSettings,
): "low" | "medium" | "high" {
  if (settings.presetOverride !== "follow_game") return settings.presetOverride;
  if (gameQuality === "verylow" || gameQuality === "low") return "low";
  if (gameQuality === "medium") return "medium";
  return "high";
}

/** Resolves which historical HUD theme is active (null keeps LibreCorsa's built-in HUD layout). */
export function resolveActiveHistoricalHudTheme(
  choice: HistoricalHudChoice,
  careerDefaultTheme: HudThemeId | null,
): HudThemeId | null {
  if (choice === "off") return null;
  if (choice === "auto") return careerDefaultTheme;
  return choice;
}

/** Resolves the active era broadcast color grade; automatically turns off on Low preset. */
export function resolveActiveBroadcastLook(
  choice: F1BroadcastLookChoice,
  preset: "low" | "medium" | "high",
  eraId: EraId | null,
): ActiveBroadcastLook {
  if (preset === "low" || choice === "off") return "off";
  if (choice === "classic_2000s" || choice === "modern_clean") return choice;
  if (eraId === "v10_2004" || eraId === "v8_2007" || eraId === "v8_kers_2011") {
    return "classic_2000s";
  }
  return "modern_clean";
}

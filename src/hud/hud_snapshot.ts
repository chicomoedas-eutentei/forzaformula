/**
 * Clean, decoupled telemetry snapshot shared by all 4 historical HUD themes.
 * Zero Three.js, React, WebGL, or DriveSession dependencies.
 */
import type {
  CareerTyreCompound,
  HudFlagStatus,
  HudTelemetrySnapshot,
} from "@/career/types";
import type { ActiveF1CareerHudContext } from "@/lib/settings/f1-career-hud-context";
import type { CarTelemetry, TireCompound } from "@/types/f1";

export interface HudTowerRow {
  position: number;
  code: string;
  teamColor: string;
  gapToLeaderS: number;
  intervalS: number | null;
  compound: CareerTyreCompound;
  isPlayer: boolean;
  inPit: boolean;
  retired: boolean;
}

export interface HistoricalHudSnapshot extends HudTelemetrySnapshot {
  throttle: number;
  brake: number;
  deltaS: number | null;
  currentLapTimeMs: number;
  lastLapTimeMs: number | null;
  bestLapTimeMs: number | null;
  hasKers: boolean;
  hasErs: boolean;
  hasDrs: boolean;
  eraLabel: string;
  seasonYear: number;
  playerCode: string;
  teamName: string;
  teamColor: string;
  radioMessage: string | null;
  tower: HudTowerRow[];
}

export interface HudSnapshotSource {
  telemetry: CarTelemetry;
  compound: TireCompound;
  deltaS?: number | null;
  careerContext?: ActiveF1CareerHudContext | null;
}

const COMPOUND_SHORT_MAP: Readonly<Record<CareerTyreCompound, string>> = {
  supersoft: "SS",
  soft: "S",
  medium: "M",
  hard: "H",
  intermediate: "I",
  wet: "W",
};

const COMPOUND_RGB_MAP: Readonly<Record<CareerTyreCompound, string>> = {
  supersoft: "rgb(239 68 68)",
  soft: "rgb(220 38 38)",
  medium: "rgb(250 204 21)",
  hard: "rgb(229 231 235)",
  intermediate: "rgb(34 197 94)",
  wet: "rgb(59 130 246)",
};

export function compoundShortBadge(compound: CareerTyreCompound): string {
  return COMPOUND_SHORT_MAP[compound] ?? "M";
}

export function compoundBadgeRgb(compound: CareerTyreCompound): string {
  return COMPOUND_RGB_MAP[compound] ?? "rgb(229 231 235)";
}

export function formatLapTimeMs(ms: number | null | undefined): string {
  if (ms === null || ms === undefined || !Number.isFinite(ms) || ms <= 0) {
    return "--:--.---";
  }
  const totalS = ms / 1000;
  const mins = Math.floor(totalS / 60);
  const remS = totalS - mins * 60;
  const secs = Math.floor(remS);
  const millis = Math.round((remS - secs) * 1000);
  if (millis >= 1000) {
    return `${mins}:${String(secs + 1).padStart(2, "0")}.000`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}.${String(millis).padStart(3, "0")}`;
}

export function formatGapSeconds(gapS: number | null | undefined, showSign = false): string {
  if (gapS === null || gapS === undefined || !Number.isFinite(gapS)) return "--";
  const sign = showSign ? (gapS >= 0 ? "+" : "-") : "";
  return `${sign}${Math.abs(gapS).toFixed(gapS >= 10 ? 1 : 2)}s`;
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}

function deriveFlagStatus(t: CarTelemetry): HudFlagStatus {
  const race = t.race;
  if (!race) return "green";
  if (race.phase === "finished") return "chequered";
  if (race.raceFlag?.kind === "red") return "red";
  if (race.raceFlag?.kind === "chequered") return "chequered";
  if (race.raceFlag?.kind === "vsc" || race.vsc) return "vsc";
  if (race.raceFlag?.kind === "fcy" || race.yellow || race.doubleYellow) return "yellow";
  return "green";
}

function deriveMaxRpm(t: CarTelemetry, ctx: ActiveF1CareerHudContext | null | undefined): number {
  if (ctx?.era.id === "v10_2004" || ctx?.era.id === "v8_2007" || ctx?.era.id === "v8_kers_2011") {
    return 19200;
  }
  if (ctx?.era.baseChassisId === "f1-2007") return 19000;
  if (t.f12026?.carId === "f1-2007") return 19000;
  return 15000;
}

function deriveReliabilityAlert(
  t: CarTelemetry,
  ctx: ActiveF1CareerHudContext | null | undefined,
): string | undefined {
  if (ctx?.failedComponent) {
    return `FALHA ${ctx.failedComponent.toUpperCase()}`;
  }
  if (ctx && ctx.maxComponentWear >= 0.78) {
    return `DESGASTE PU ${Math.round(ctx.maxComponentWear * 100)}%`;
  }
  const maxTyreWear = Array.isArray(t.tireWearPct) && t.tireWearPct.length > 0 ? Math.max(...t.tireWearPct) : 0;
  if (maxTyreWear >= 75) {
    return `PNEU CRITICO ${Math.round(maxTyreWear)}%`;
  }
  const maxBrakeTemp = Array.isArray(t.brakeTempsC) && t.brakeTempsC.length > 0 ? Math.max(...t.brakeTempsC) : 0;
  if (maxBrakeTemp >= 950) {
    return `FREIO ${Math.round(maxBrakeTemp)} C`;
  }
  if (t.recovery?.cause === "fuel" || (t.fuelKg > 0 && t.fuelKg < 2.5)) {
    return "COMBUSTIVEL BAIXO";
  }
  return undefined;
}

/** Transforms live `CarTelemetry` + optional career context into a unified `HistoricalHudSnapshot`. */
export function buildHudTelemetrySnapshot(source: HudSnapshotSource): HistoricalHudSnapshot {
  const { telemetry: t, compound, deltaS = null, careerContext: ctx = null } = source;
  const race = t.race;
  const standings = race?.standings ?? [];
  const playerIdx = standings.findIndex((s) => s.isPlayer);
  const position = race ? Math.max(1, race.position || (playerIdx >= 0 ? playerIdx + 1 : 1)) : 1;
  const totalCars = race ? Math.max(1, race.fieldSize || standings.length || 1) : 1;
  const playerStanding = playerIdx >= 0 ? standings[playerIdx] : undefined;
  const aheadStanding = playerIdx > 0 ? standings[playerIdx - 1] : undefined;
  const behindStanding = playerIdx >= 0 && playerIdx + 1 < standings.length ? standings[playerIdx + 1] : undefined;

  const gapToLeaderS = playerStanding ? Math.max(0, playerStanding.gapToLeaderS) : 0;
  const gapAheadS = race?.splits?.ahead?.gapS ?? (aheadStanding ? Math.max(0, gapToLeaderS - aheadStanding.gapToLeaderS) : null);
  const gapBehindS = race?.splits?.behind?.gapS ?? (behindStanding ? Math.max(0, behindStanding.gapToLeaderS - gapToLeaderS) : null);

  const hasKers = ctx ? ctx.era.rules.hasKers : false;
  const hasErs = ctx ? ctx.era.rules.hasErs : Boolean(t.f12026?.hasErs || t.f12026?.hasBattery);
  const hasDrs = ctx ? ctx.era.rules.hasDrs : Boolean(t.f12026?.hasDrs || t.overtakingRules === "drs-rear" || t.overtakingRules === "straight-mode-2026");

  const maxRpm = deriveMaxRpm(t, ctx);
  const fuelKg = Math.max(0, Number.isFinite(t.fuelKg) ? t.fuelKg : 0);
  const estFuelPerLapKg = ctx?.era.baseChassisId === "f1-2007" ? 2.6 : 1.9;
  const fuelLapsRemaining = estFuelPerLapKg > 0 ? Number((fuelKg / estFuelPerLapKg).toFixed(1)) : 0;

  const energySoc = clamp((Number.isFinite(t.ersBatteryPercent) ? t.ersBatteryPercent : 0) / 100, 0, 1);
  const energyDeploying = Boolean(
    t.manualOverrideActive || t.ersBoostActive || t.overtakeInUse || (t.mgukPowerKw ?? 0) > 15,
  );
  const drsAvailable = Boolean(hasDrs && (t.f12026?.drsAvailable || t.overtakeAvailable));
  const drsActive = Boolean(hasDrs && (t.f12026?.CHANGED_DRS_OPEN || t.activeAeroMode === "X_MODE"));

  const latestRc = race?.raceControl?.[0];
  const radioMessage = latestRc
    ? latestRc.text
    : t.trackLimits?.message?.text ?? (ctx ? `${ctx.teamName} | Telemetria ativa` : null);

  const tower: HudTowerRow[] = standings.slice(0, 20).map((row, idx) => ({
    position: idx + 1,
    code: row.driverCode,
    teamColor: row.teamColorHex || "rgb(148 163 184)",
    gapToLeaderS: Math.max(0, row.gapToLeaderS),
    intervalS: row.intervalS ?? (idx === 0 ? null : Math.max(0, row.gapToLeaderS - (standings[idx - 1]?.gapToLeaderS ?? 0))),
    compound: (row.compound ?? compound) as CareerTyreCompound,
    isPlayer: Boolean(row.isPlayer),
    inPit: Boolean(row.inPit),
    retired: Boolean(row.retired || row.dq),
  }));

  return {
    position,
    totalCars,
    currentLap: Math.max(1, race ? race.lap : t.lapCount || 1),
    totalLaps: Math.max(1, race?.totalLaps ?? Math.max(1, t.lapCount || 1)),
    gapToLeaderS,
    gapAheadS: gapAheadS !== null && Number.isFinite(gapAheadS) ? gapAheadS : null,
    gapBehindS: gapBehindS !== null && Number.isFinite(gapBehindS) ? gapBehindS : null,
    speedKmh: Math.max(0, Math.round(Number.isFinite(t.speedKmh) ? t.speedKmh : 0)),
    rpm: Math.max(0, Math.round(Number.isFinite(t.rpm) ? t.rpm : 0)),
    maxRpm,
    gear: Math.round(Number.isFinite(t.gear) ? t.gear : 0),
    tyreCompound: compound,
    tyreSurfaceTempC: [
      Math.round(t.tireTempsC[0] ?? 0),
      Math.round(t.tireTempsC[1] ?? 0),
      Math.round(t.tireTempsC[2] ?? 0),
      Math.round(t.tireTempsC[3] ?? 0),
    ],
    tyreWearFraction: [
      clamp((t.tireWearPct[0] ?? 0) / 100, 0, 1),
      clamp((t.tireWearPct[1] ?? 0) / 100, 0, 1),
      clamp((t.tireWearPct[2] ?? 0) / 100, 0, 1),
      clamp((t.tireWearPct[3] ?? 0) / 100, 0, 1),
    ],
    fuelKg: Number(fuelKg.toFixed(1)),
    fuelLapsRemaining,
    energySoc,
    energyDeploying,
    drsAvailable,
    drsActive,
    flagStatus: deriveFlagStatus(t),
    reliabilityAlert: deriveReliabilityAlert(t, ctx),
    throttle: clamp(Number.isFinite(t.throttle) ? t.throttle : 0, 0, 1),
    brake: clamp(Number.isFinite(t.brake) ? t.brake : 0, 0, 1),
    deltaS: deltaS !== null && Number.isFinite(deltaS) ? deltaS : null,
    currentLapTimeMs: Number.isFinite(t.currentLapTimeMs) ? t.currentLapTimeMs : 0,
    lastLapTimeMs: t.lastLapTimeMs,
    bestLapTimeMs: t.bestLapTimeMs,
    hasKers,
    hasErs,
    hasDrs,
    eraLabel: ctx?.era.name ?? "Quick Race",
    seasonYear: ctx?.era.seasonYear ?? 2025,
    playerCode: ctx?.playerCode ?? "DRV",
    teamName: ctx?.teamName ?? "LibreCorsa",
    teamColor: ctx?.teamColor ?? "rgb(250 204 21)",
    radioMessage,
    tower,
  };
}

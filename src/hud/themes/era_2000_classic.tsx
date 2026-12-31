"use client";

import React from "react";
import {
  compoundShortBadge,
  formatGapSeconds,
  formatLapTimeMs,
  type HistoricalHudSnapshot,
} from "../hud_snapshot";

export interface HistoricalHudThemeProps {
  snapshot: HistoricalHudSnapshot;
}

const FLAG_STYLES: Readonly<Record<HistoricalHudSnapshot["flagStatus"], { label: string; bg: string; fg: string }>> = {
  green: { label: "GREEN", bg: "rgb(34 197 94)", fg: "rgb(17 17 17)" },
  yellow: { label: "YELLOW", bg: "rgb(250 204 21)", fg: "rgb(17 17 17)" },
  vsc: { label: "VSC", bg: "rgb(250 204 21)", fg: "rgb(17 17 17)" },
  sc: { label: "SC", bg: "rgb(250 204 21)", fg: "rgb(17 17 17)" },
  red: { label: "RED FLAG", bg: "rgb(220 38 38)", fg: "rgb(255 255 255)" },
  chequered: { label: "FINISH", bg: "rgb(244 244 245)", fg: "rgb(17 17 17)" },
};

function gearText(gear: number): string {
  if (gear < 0) return "R";
  if (gear === 0) return "N";
  return String(gear);
}

/**
 * 2004-2005 Classic Broadcast HUD: sharp rectangular matte-black blocks, yellow telemetry accents,
 * metallic grey borders, NO side tower — horizontal ticker along the base and compact speed/gear block.
 */
export const Era2000ClassicHud: React.FC<HistoricalHudThemeProps> = ({ snapshot }) => {
  const flag = FLAG_STYLES[snapshot.flagStatus];
  const rpmRatio = Math.min(1, snapshot.rpm / Math.max(1000, snapshot.maxRpm));
  const activeSegs = Math.round(rpmRatio * 18);
  const tickerRows = snapshot.tower.slice(0, 8);
  const avgWearPct = Math.round(
    ((snapshot.tyreWearFraction[0] +
      snapshot.tyreWearFraction[1] +
      snapshot.tyreWearFraction[2] +
      snapshot.tyreWearFraction[3]) /
      4) *
      100,
  );

  return (
    <div
      data-hud-theme="era_2000_classic"
      className="pointer-events-none fixed inset-0 z-(--z-lc-hud) flex flex-col justify-between p-4 select-none"
    >
      {/* Top bar: compact position/lap/flag block (no side tower) */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="flex items-stretch rounded-none border"
          style={{
            backgroundColor: "rgb(17 17 17 / 0.94)",
            borderColor: "rgb(161 161 170 / 0.65)",
          }}
        >
          <div
            className="flex flex-col justify-center px-3 py-1.5"
            style={{ backgroundColor: "rgb(250 204 21)", color: "rgb(17 17 17)" }}
          >
            <span className="lc-micro font-bold tracking-widest uppercase">POS</span>
            <span className="lc-data text-lc-panel leading-none font-black tabular-nums">
              {snapshot.position}
            </span>
          </div>
          <div className="flex flex-col justify-center px-3 py-1.5" style={{ color: "rgb(244 244 245)" }}>
            <span className="lc-micro tracking-widest uppercase" style={{ color: "rgb(161 161 170)" }}>
              LAP {snapshot.currentLap}/{snapshot.totalLaps}
            </span>
            <span className="lc-mono text-lc-ui font-bold tabular-nums">
              {formatLapTimeMs(snapshot.currentLapTimeMs)}
            </span>
          </div>
          <div
            className="flex flex-col justify-center border-l px-3 py-1.5"
            style={{ borderColor: "rgb(82 82 91)", color: "rgb(244 244 245)" }}
          >
            <span className="lc-micro tracking-widest uppercase" style={{ color: "rgb(161 161 170)" }}>
              LAST / BEST
            </span>
            <span className="lc-mono text-lc-caption tabular-nums">
              {formatLapTimeMs(snapshot.lastLapTimeMs)} | {formatLapTimeMs(snapshot.bestLapTimeMs)}
            </span>
          </div>
          {snapshot.flagStatus !== "green" ? (
            <div
              className="flex items-center px-3 py-1.5 text-lc-caption font-black tracking-widest uppercase"
              style={{ backgroundColor: flag.bg, color: flag.fg }}
            >
              {flag.label}
            </div>
          ) : null}
        </div>

        {snapshot.reliabilityAlert ? (
          <div
            className="rounded-none border px-3 py-1.5 text-lc-caption font-bold tracking-wider uppercase"
            style={{
              backgroundColor: "rgb(17 17 17 / 0.94)",
              borderColor: "rgb(250 204 21)",
              color: "rgb(250 204 21)",
            }}
          >
            {snapshot.reliabilityAlert}
          </div>
        ) : null}
      </div>

      {/* Bottom band: horizontal classification ticker + compact dry speed/gear block */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div
          className="flex min-w-0 flex-1 items-center overflow-hidden rounded-none border"
          style={{
            backgroundColor: "rgb(17 17 17 / 0.92)",
            borderColor: "rgb(161 161 170 / 0.6)",
          }}
        >
          <div
            className="shrink-0 px-2.5 py-2 text-lc-micro font-black tracking-widest uppercase"
            style={{ backgroundColor: "rgb(63 63 70)", color: "rgb(250 204 21)" }}
          >
            {snapshot.seasonYear} TIMING
          </div>
          <div className="flex flex-1 items-center gap-4 overflow-hidden px-3 py-1.5">
            {tickerRows.length > 0 ? (
              tickerRows.map((row) => (
                <div
                  key={`${row.position}-${row.code}`}
                  className="flex shrink-0 items-center gap-1.5 border-r pr-4"
                  style={{
                    borderColor: "rgb(82 82 91 / 0.65)",
                    color: row.isPlayer ? "rgb(250 204 21)" : "rgb(228 228 231)",
                  }}
                >
                  <span className="lc-mono text-lc-caption font-bold tabular-nums">{row.position}</span>
                  <span className="lc-mono text-lc-ui-sm font-black tracking-wide">{row.code}</span>
                  <span className="lc-mono text-lc-micro tabular-nums" style={{ color: "rgb(161 161 170)" }}>
                    {row.retired ? "OUT" : row.inPit ? "PIT" : row.position === 1 ? "LDR" : formatGapSeconds(row.gapToLeaderS)}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex items-center gap-4 text-lc-caption" style={{ color: "rgb(228 228 231)" }}>
                <span className="lc-mono font-bold">{snapshot.playerCode}</span>
                <span className="lc-mono tabular-nums" style={{ color: "rgb(250 204 21)" }}>
                  {snapshot.deltaS !== null ? `DELTA ${formatGapSeconds(snapshot.deltaS, true)}` : snapshot.eraLabel}
                </span>
                <span className="lc-mono" style={{ color: "rgb(161 161 170)" }}>
                  FUEL {snapshot.fuelKg.toFixed(1)} KG ({snapshot.fuelLapsRemaining.toFixed(1)} L)
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Compact Speed / Gear / RPM block */}
        <div
          className="flex shrink-0 flex-col gap-1.5 rounded-none border px-3 py-2"
          style={{
            backgroundColor: "rgb(17 17 17 / 0.94)",
            borderColor: "rgb(161 161 170 / 0.7)",
            minWidth: "15rem",
          }}
        >
          <div className="flex items-end justify-between gap-4">
            <div className="flex flex-col">
              <span className="lc-micro tracking-widest uppercase" style={{ color: "rgb(161 161 170)" }}>
                KM/H
              </span>
              <span
                className="lc-data text-lc-hero leading-none font-black tabular-nums"
                style={{ color: "rgb(250 204 21)" }}
              >
                {snapshot.speedKmh}
              </span>
            </div>
            <div
              className="flex h-12 w-12 items-center justify-center rounded-none border"
              style={{
                borderColor: "rgb(161 161 170 / 0.65)",
                backgroundColor: "rgb(39 39 42)",
                color: "rgb(255 255 255)",
              }}
            >
              <span className="lc-data text-lc-panel leading-none font-black tabular-nums">
                {gearText(snapshot.gear)}
              </span>
            </div>
          </div>

          {/* Dry segmented RPM bar */}
          <div className="flex gap-0.5">
            {Array.from({ length: 18 }).map((_, i) => {
              const lit = i < activeSegs;
              const segColor = !lit
                ? "rgb(39 39 42)"
                : i >= 14
                  ? "rgb(220 38 38)"
                  : i >= 10
                    ? "rgb(250 204 21)"
                    : "rgb(228 228 231)";
              return <span key={i} className="h-2 flex-1 rounded-none" style={{ backgroundColor: segColor }} />;
            })}
          </div>

          <div
            className="flex items-center justify-between text-lc-micro tabular-nums"
            style={{ color: "rgb(161 161 170)" }}
          >
            <span className="lc-mono">{snapshot.rpm.toLocaleString("en-US")} RPM</span>
            <span className="lc-mono">
              {compoundShortBadge(snapshot.tyreCompound)} {avgWearPct}% | {snapshot.fuelKg.toFixed(1)}kg
            </span>
          </div>
        </div>
      </div>
    </div>
  );
};

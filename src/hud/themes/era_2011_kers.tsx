"use client";

import React from "react";
import {
  compoundBadgeRgb,
  compoundShortBadge,
  formatGapSeconds,
  formatLapTimeMs,
} from "../hud_snapshot";
import type { HistoricalHudThemeProps } from "./era_2000_classic";

function gearText(gear: number): string {
  if (gear < 0) return "R";
  if (gear === 0) return "N";
  return String(gear);
}

/**
 * 2010-2013 KERS & DRS Broadcast HUD: clean lower timing bar plus high-visibility
 * KERS battery bar and DRS availability/active light.
 */
export const Era2011KersHud: React.FC<HistoricalHudThemeProps> = ({ snapshot }) => {
  const drsLabel = snapshot.drsActive ? "DRS ON" : snapshot.drsAvailable ? "DRS RDY" : "DRS";
  const drsBg = snapshot.drsActive
    ? "rgb(34 197 94)"
    : snapshot.drsAvailable
      ? "rgb(250 204 21)"
      : "rgb(39 39 42)";
  const drsFg = snapshot.drsActive || snapshot.drsAvailable ? "rgb(17 17 17)" : "rgb(148 163 184)";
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
      data-hud-theme="era_2011_kers"
      className="pointer-events-none fixed inset-0 z-(--z-lc-hud) flex flex-col justify-between p-4 select-none"
    >
      {/* Top minimal alert row */}
      <div className="flex items-start justify-end gap-3">
        {snapshot.flagStatus !== "green" ? (
          <div
            className="rounded-lc-nub px-3 py-1 text-lc-caption font-bold uppercase"
            style={{
              backgroundColor: snapshot.flagStatus === "red" ? "rgb(220 38 38)" : "rgb(250 204 21)",
              color: snapshot.flagStatus === "red" ? "rgb(255 255 255)" : "rgb(17 17 17)",
            }}
          >
            {snapshot.flagStatus.toUpperCase()}
          </div>
        ) : null}
        {snapshot.reliabilityAlert ? (
          <div
            className="rounded-lc-nub border px-3 py-1 text-lc-caption font-semibold uppercase"
            style={{
              backgroundColor: "rgb(15 23 42 / 0.90)",
              borderColor: "rgb(250 204 21)",
              color: "rgb(250 204 21)",
            }}
          >
            {snapshot.reliabilityAlert}
          </div>
        ) : null}
      </div>

      {/* Bottom: clean timing bar + KERS/DRS cluster */}
      <div className="flex flex-wrap items-end justify-between gap-3">
        {/* Clean lower timing bar */}
        <div
          className="flex min-w-0 flex-1 flex-wrap items-center gap-4 rounded-lc-tile border px-4 py-2.5"
          style={{
            backgroundColor: "rgb(15 23 42 / 0.88)",
            borderColor: "rgb(148 163 184 / 0.28)",
            color: "rgb(248 250 252)",
          }}
        >
          <div className="flex items-baseline gap-2">
            <span className="lc-data text-lc-panel leading-none font-black tabular-nums">
              P{snapshot.position}
            </span>
            <span className="lc-mono text-lc-caption" style={{ color: "rgb(148 163 184)" }}>
              /{snapshot.totalCars}
            </span>
          </div>

          <div className="flex flex-col border-l pl-4" style={{ borderColor: "rgb(148 163 184 / 0.22)" }}>
            <span className="lc-micro uppercase" style={{ color: "rgb(148 163 184)" }}>
              LAP
            </span>
            <span className="lc-mono text-lc-ui font-bold tabular-nums">
              {snapshot.currentLap}/{snapshot.totalLaps}
            </span>
          </div>

          <div className="flex flex-col border-l pl-4" style={{ borderColor: "rgb(148 163 184 / 0.22)" }}>
            <span className="lc-micro uppercase" style={{ color: "rgb(148 163 184)" }}>
              GAP AHEAD / BEHIND
            </span>
            <span className="lc-mono text-lc-ui-sm font-semibold tabular-nums">
              {snapshot.gapAheadS !== null ? formatGapSeconds(snapshot.gapAheadS) : "LEAD"} |{" "}
              {snapshot.gapBehindS !== null ? formatGapSeconds(snapshot.gapBehindS) : "--"}
            </span>
          </div>

          <div className="flex flex-col border-l pl-4" style={{ borderColor: "rgb(148 163 184 / 0.22)" }}>
            <span className="lc-micro uppercase" style={{ color: "rgb(148 163 184)" }}>
              LAP / BEST
            </span>
            <span className="lc-mono text-lc-ui-sm tabular-nums">
              {formatLapTimeMs(snapshot.currentLapTimeMs)} | {formatLapTimeMs(snapshot.bestLapTimeMs)}
            </span>
          </div>

          <div className="ml-auto flex items-center gap-2">
            <span
              className="flex h-6 w-6 items-center justify-center rounded-full text-lc-micro font-black"
              style={{
                backgroundColor: compoundBadgeRgb(snapshot.tyreCompound),
                color: "rgb(17 17 17)",
              }}
            >
              {compoundShortBadge(snapshot.tyreCompound)}
            </span>
            <span className="lc-mono text-lc-caption tabular-nums" style={{ color: "rgb(203 213 225)" }}>
              {avgWearPct}% | {snapshot.fuelKg.toFixed(1)}kg
            </span>
          </div>
        </div>

        {/* Dedicated KERS + DRS + Speed cluster */}
        <div
          className="flex shrink-0 items-center gap-4 rounded-lc-tile border px-4 py-2.5"
          style={{
            backgroundColor: "rgb(15 23 42 / 0.92)",
            borderColor: "rgb(148 163 184 / 0.3)",
            color: "rgb(248 250 252)",
          }}
        >
          <div className="flex items-baseline gap-2">
            <span className="lc-data text-lc-panel leading-none font-black tabular-nums">
              {snapshot.speedKmh}
            </span>
            <span className="lc-micro uppercase" style={{ color: "rgb(148 163 184)" }}>
              KM/H
            </span>
            <span
              className="ml-1 rounded-lc-nub px-2 py-0.5 lc-data text-lc-stat font-black tabular-nums"
              style={{ backgroundColor: "rgb(30 41 59)", color: "rgb(248 250 252)" }}
            >
              {gearText(snapshot.gear)}
            </span>
          </div>

          {/* KERS Battery */}
          <div className="flex min-w-28 flex-col gap-1">
            <div className="flex items-center justify-between text-lc-micro font-bold uppercase">
              <span style={{ color: snapshot.energyDeploying ? "rgb(56 189 248)" : "rgb(148 163 184)" }}>
                KERS
              </span>
              <span className="lc-mono tabular-nums">{Math.round(snapshot.energySoc * 100)}%</span>
            </div>
            <div className="h-2.5 w-full overflow-hidden rounded-full" style={{ backgroundColor: "rgb(30 41 59)" }}>
              <div
                className="h-full transition-all duration-lc-fast"
                style={{
                  width: `${Math.round(snapshot.energySoc * 100)}%`,
                  backgroundColor: snapshot.energyDeploying ? "rgb(56 189 248)" : "rgb(34 197 94)",
                }}
              />
            </div>
          </div>

          {/* DRS light */}
          <div
            className="rounded-lc-nub px-3 py-2 lc-mono text-lc-ui-sm font-black tracking-wider uppercase"
            style={{ backgroundColor: drsBg, color: drsFg }}
          >
            {drsLabel}
          </div>
        </div>
      </div>
    </div>
  );
};

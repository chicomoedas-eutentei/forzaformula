"use client";

import React from "react";
import {
  compoundShortBadge,
  formatGapSeconds,
  formatLapTimeMs,
  type HistoricalHudSnapshot,
} from "../hud_snapshot";
import type { HistoricalHudThemeProps } from "./era_2000_classic";

function gearText(gear: number): string {
  if (gear < 0) return "R";
  if (gear === 0) return "N";
  return String(gear);
}

/**
 * 2006-2009 V8 Broadcast HUD: graphite, crisp white, discreet red accent,
 * semi-circular tachometer arc with 19,000 RPM highlight and optional KERS meter.
 */
export const Era2007V8Hud: React.FC<HistoricalHudThemeProps> = ({ snapshot }) => {
  const redlineRpm = 19000;
  const maxRpm = Math.max(redlineRpm, snapshot.maxRpm);
  const rpmRatio = Math.min(1, snapshot.rpm / maxRpm);
  const arcRadius = 56;
  const arcLen = Math.PI * arcRadius;
  const dashOffset = arcLen * (1 - rpmRatio);
  const inRedline = snapshot.rpm >= 17600;
  const showKers = snapshot.hasKers || snapshot.energySoc > 0;
  const avgTemp = Math.round(
    (snapshot.tyreSurfaceTempC[0] +
      snapshot.tyreSurfaceTempC[1] +
      snapshot.tyreSurfaceTempC[2] +
      snapshot.tyreSurfaceTempC[3]) /
      4,
  );

  return (
    <div
      data-hud-theme="era_2007_v8"
      className="pointer-events-none fixed inset-0 z-(--z-lc-hud) flex flex-col justify-between p-4 select-none"
    >
      {/* Top strip: discreet graphite/white position & timing */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="flex items-center gap-3 rounded-lc-nub border px-3 py-2"
          style={{
            backgroundColor: "rgb(30 32 36 / 0.90)",
            borderColor: "rgb(248 250 252 / 0.22)",
            color: "rgb(248 250 252)",
          }}
        >
          <span
            className="rounded-lc-nub px-2 py-0.5 lc-data text-lc-stat font-bold tabular-nums"
            style={{ backgroundColor: "rgb(220 38 38)", color: "rgb(255 255 255)" }}
          >
            P{snapshot.position}
          </span>
          <div className="flex flex-col">
            <span className="lc-micro uppercase" style={{ color: "rgb(203 213 225)" }}>
              LAP {snapshot.currentLap} / {snapshot.totalLaps}
            </span>
            <span className="lc-mono text-lc-ui-sm font-semibold tabular-nums">
              {formatLapTimeMs(snapshot.currentLapTimeMs)}
            </span>
          </div>
          <div
            className="flex flex-col border-l pl-3"
            style={{ borderColor: "rgb(248 250 252 / 0.16)" }}
          >
            <span className="lc-micro uppercase" style={{ color: "rgb(203 213 225)" }}>
              INT / LDR
            </span>
            <span className="lc-mono text-lc-caption tabular-nums">
              {snapshot.gapAheadS !== null ? formatGapSeconds(snapshot.gapAheadS) : "LEAD"} /{" "}
              {formatGapSeconds(snapshot.gapToLeaderS)}
            </span>
          </div>
          {snapshot.flagStatus !== "green" ? (
            <span
              className="rounded-lc-nub px-2 py-0.5 text-lc-micro font-bold uppercase"
              style={{
                backgroundColor: snapshot.flagStatus === "red" ? "rgb(220 38 38)" : "rgb(250 204 21)",
                color: snapshot.flagStatus === "red" ? "rgb(255 255 255)" : "rgb(17 17 17)",
              }}
            >
              {snapshot.flagStatus.toUpperCase()}
            </span>
          ) : null}
        </div>

        {snapshot.reliabilityAlert ? (
          <div
            className="rounded-lc-nub border px-3 py-1.5 text-lc-caption font-semibold uppercase"
            style={{
              backgroundColor: "rgb(30 32 36 / 0.92)",
              borderColor: "rgb(220 38 38)",
              color: "rgb(254 202 202)",
            }}
          >
            {snapshot.reliabilityAlert}
          </div>
        ) : null}
      </div>

      {/* Bottom-right semi-circular tachometer cluster */}
      <div className="flex items-end justify-between gap-4">
        <div
          className="hidden items-center gap-3 rounded-lc-nub border px-3 py-2 sm:flex"
          style={{
            backgroundColor: "rgb(30 32 36 / 0.85)",
            borderColor: "rgb(248 250 252 / 0.16)",
            color: "rgb(248 250 252)",
          }}
        >
          <span className="lc-micro uppercase" style={{ color: "rgb(148 163 184)" }}>
            BEST {formatLapTimeMs(snapshot.bestLapTimeMs)}
          </span>
          <span className="lc-mono text-lc-caption tabular-nums" style={{ color: "rgb(226 232 240)" }}>
            {compoundShortBadge(snapshot.tyreCompound)} {avgTemp} C | FUEL {snapshot.fuelKg.toFixed(1)} KG
          </span>
        </div>

        <div
          className="flex flex-col gap-2 rounded-lc-card border px-4 py-3"
          style={{
            backgroundColor: "rgb(30 32 36 / 0.92)",
            borderColor: "rgb(248 250 252 / 0.25)",
            color: "rgb(248 250 252)",
            minWidth: "16rem",
          }}
        >
          <div className="relative flex flex-col items-center">
            <svg viewBox="0 0 140 82" className="h-24 w-44" aria-hidden="true">
              <path
                d="M 14 70 A 56 56 0 0 1 126 70"
                fill="none"
                stroke="rgb(71 85 105 / 0.65)"
                strokeWidth="9"
                strokeLinecap="butt"
              />
              <path
                d="M 111 32 A 56 56 0 0 1 126 70"
                fill="none"
                stroke="rgb(220 38 38 / 0.45)"
                strokeWidth="9"
                strokeLinecap="butt"
              />
              <path
                d="M 14 70 A 56 56 0 0 1 126 70"
                fill="none"
                stroke={inRedline ? "rgb(220 38 38)" : "rgb(248 250 252)"}
                strokeWidth="9"
                strokeLinecap="butt"
                strokeDasharray={arcLen}
                strokeDashoffset={dashOffset}
              />
              <text
                x="122"
                y="26"
                textAnchor="end"
                fill="rgb(220 38 38)"
                style={{ fontSize: "11px", fontWeight: 700 }}
              >
                19K
              </text>
            </svg>
            <div className="-mt-12 flex flex-col items-center">
              <span className="lc-data text-lc-panel leading-none font-black tabular-nums">
                {gearText(snapshot.gear)}
              </span>
              <span className="lc-data text-lc-ui font-bold tabular-nums" style={{ color: "rgb(203 213 225)" }}>
                {snapshot.speedKmh} KM/H
              </span>
            </div>
          </div>

          {/* Linear RPM strip with 19,000 RPM highlight */}
          <div className="flex flex-col gap-1">
            <div className="flex items-center justify-between text-lc-micro tabular-nums">
              <span className="lc-mono" style={{ color: inRedline ? "rgb(248 113 113)" : "rgb(203 213 225)" }}>
                {snapshot.rpm.toLocaleString("en-US")} RPM
              </span>
              <span className="lc-mono font-bold" style={{ color: "rgb(220 38 38)" }}>
                19,000 MAX
              </span>
            </div>
            <div className="h-2 w-full overflow-hidden rounded-none" style={{ backgroundColor: "rgb(15 23 42)" }}>
              <div
                className="h-full transition-all duration-lc-fast"
                style={{
                  width: `${Math.round(rpmRatio * 100)}%`,
                  backgroundColor: inRedline ? "rgb(220 38 38)" : "rgb(248 250 252)",
                }}
              />
            </div>
          </div>

          {/* Throttle / Brake */}
          <div className="grid grid-cols-2 gap-2">
            <div className="h-1.5 overflow-hidden" style={{ backgroundColor: "rgb(15 23 42)" }}>
              <div
                className="h-full"
                style={{ width: `${Math.round(snapshot.throttle * 100)}%`, backgroundColor: "rgb(34 197 94)" }}
              />
            </div>
            <div className="h-1.5 overflow-hidden" style={{ backgroundColor: "rgb(15 23 42)" }}>
              <div
                className="h-full"
                style={{ width: `${Math.round(snapshot.brake * 100)}%`, backgroundColor: "rgb(220 38 38)" }}
              />
            </div>
          </div>

          {/* Optional KERS indicator */}
          {showKers ? (
            <div className="flex items-center gap-2 pt-0.5">
              <span
                className="lc-micro font-bold tracking-widest uppercase"
                style={{ color: snapshot.energyDeploying ? "rgb(250 204 21)" : "rgb(203 213 225)" }}
              >
                KERS
              </span>
              <div className="h-2 flex-1 overflow-hidden" style={{ backgroundColor: "rgb(15 23 42)" }}>
                <div
                  className="h-full"
                  style={{
                    width: `${Math.round(snapshot.energySoc * 100)}%`,
                    backgroundColor: snapshot.energyDeploying ? "rgb(250 204 21)" : "rgb(226 232 240)",
                  }}
                />
              </div>
              <span className="lc-mono text-lc-micro tabular-nums">{Math.round(snapshot.energySoc * 100)}%</span>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
};

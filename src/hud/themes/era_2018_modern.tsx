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
 * 2014+ Modern Hybrid Broadcast HUD: left vertical timing tower with team colors,
 * 3-letter codes, live intervals & S/M/H/I/W badges, plus radio/reliability panel
 * and hybrid ERS/DRS telemetry cluster.
 */
export const Era2018ModernHud: React.FC<HistoricalHudThemeProps> = ({ snapshot }) => {
  const towerRows = snapshot.tower.slice(0, 12);
  const rpmRatio = Math.min(1, snapshot.rpm / Math.max(1000, snapshot.maxRpm));
  const ledsLit = Math.round(rpmRatio * 15);
  const cornerLabels = ["FL", "FR", "RL", "RR"] as const;

  return (
    <div
      data-hud-theme="era_2018_modern"
      className="pointer-events-none fixed inset-0 z-(--z-lc-hud) flex flex-col justify-between p-4 select-none"
    >
      {/* Top row: Left vertical timing tower + Right radio/reliability panel */}
      <div className="flex items-start justify-between gap-4">
        <div
          className="flex w-56 flex-col overflow-hidden rounded-lc-tile border"
          style={{
            backgroundColor: "rgb(15 23 42 / 0.88)",
            borderColor: "rgb(148 163 184 / 0.25)",
            color: "rgb(248 250 252)",
          }}
        >
          <div
            className="flex items-center justify-between border-b px-3 py-1.5"
            style={{ borderColor: "rgb(148 163 184 / 0.2)", backgroundColor: "rgb(15 23 42 / 0.96)" }}
          >
            <span className="lc-micro font-bold tracking-widest uppercase">
              LAP {snapshot.currentLap}/{snapshot.totalLaps}
            </span>
            {snapshot.flagStatus !== "green" ? (
              <span
                className="rounded-lc-nub px-1.5 py-0.5 text-lc-micro font-black uppercase"
                style={{
                  backgroundColor: snapshot.flagStatus === "red" ? "rgb(220 38 38)" : "rgb(250 204 21)",
                  color: snapshot.flagStatus === "red" ? "rgb(255 255 255)" : "rgb(17 17 17)",
                }}
              >
                {snapshot.flagStatus.toUpperCase()}
              </span>
            ) : (
              <span className="lc-mono text-lc-micro" style={{ color: "rgb(34 197 94)" }}>
                LIVE
              </span>
            )}
          </div>

          <div className="flex flex-col divide-y" style={{ borderColor: "rgb(148 163 184 / 0.1)" }}>
            {towerRows.length > 0 ? (
              towerRows.map((row) => (
                <div
                  key={`${row.position}-${row.code}`}
                  className="flex items-center gap-2 px-2 py-1"
                  style={{
                    backgroundColor: row.isPlayer ? "rgb(248 250 252 / 0.14)" : "transparent",
                  }}
                >
                  <span className="w-5 text-right lc-mono text-lc-caption font-bold tabular-nums">
                    {row.position}
                  </span>
                  <span className="h-3.5 w-1 shrink-0" style={{ backgroundColor: row.teamColor }} />
                  <span className="lc-mono text-lc-caption font-black tracking-wide">{row.code}</span>
                  <span
                    className="ml-auto lc-mono text-lc-micro tabular-nums"
                    style={{ color: "rgb(203 213 225)" }}
                  >
                    {row.retired
                      ? "OUT"
                      : row.inPit
                        ? "PIT"
                        : row.position === 1
                          ? "INT"
                          : formatGapSeconds(row.intervalS ?? row.gapToLeaderS)}
                  </span>
                  <span
                    className="flex h-4 w-4 shrink-0 items-center justify-center rounded-full text-lc-micro font-black"
                    style={{
                      backgroundColor: compoundBadgeRgb(row.compound),
                      color: "rgb(17 17 17)",
                    }}
                  >
                    {compoundShortBadge(row.compound).slice(0, 1)}
                  </span>
                </div>
              ))
            ) : (
              <div className="flex items-center gap-2 px-2.5 py-2">
                <span className="lc-mono text-lc-caption font-bold">P{snapshot.position}</span>
                <span className="h-3.5 w-1 shrink-0" style={{ backgroundColor: snapshot.teamColor }} />
                <span className="lc-mono text-lc-caption font-black">{snapshot.playerCode}</span>
                <span className="ml-auto lc-mono text-lc-micro tabular-nums">
                  {formatLapTimeMs(snapshot.currentLapTimeMs)}
                </span>
              </div>
            )}
          </div>
        </div>

        {/* Radio & reliability alerts */}
        <div className="flex max-w-xs flex-col items-end gap-2">
          {snapshot.reliabilityAlert ? (
            <div
              className="rounded-lc-tile border px-3 py-2 text-right"
              style={{
                backgroundColor: "rgb(127 29 29 / 0.90)",
                borderColor: "rgb(248 113 113 / 0.65)",
                color: "rgb(254 242 242)",
              }}
            >
              <span className="block lc-micro font-bold tracking-widest uppercase">ALERTA PU</span>
              <span className="lc-mono text-lc-caption font-bold">{snapshot.reliabilityAlert}</span>
            </div>
          ) : null}

          {snapshot.radioMessage ? (
            <div
              className="rounded-lc-tile border px-3 py-2 text-right"
              style={{
                backgroundColor: "rgb(15 23 42 / 0.86)",
                borderColor: snapshot.teamColor,
                color: "rgb(248 250 252)",
              }}
            >
              <span className="block lc-micro font-bold tracking-widest uppercase" style={{ color: snapshot.teamColor }}>
                TEAM RADIO | {snapshot.teamName}
              </span>
              <span className="lc-body text-lc-caption">{snapshot.radioMessage}</span>
            </div>
          ) : null}
        </div>
      </div>

      {/* Bottom-right: Modern hybrid cluster */}
      <div className="flex items-end justify-end">
        <div
          className="flex flex-col gap-2 rounded-lc-card border px-4 py-3"
          style={{
            backgroundColor: "rgb(15 23 42 / 0.90)",
            borderColor: "rgb(148 163 184 / 0.25)",
            color: "rgb(248 250 252)",
            minWidth: "18rem",
          }}
        >
          {/* RPM LEDs */}
          <div className="flex gap-1">
            {Array.from({ length: 15 }).map((_, i) => {
              const lit = i < ledsLit;
              const col = !lit
                ? "rgb(30 41 59)"
                : i >= 10
                  ? "rgb(59 130 246)"
                  : i >= 5
                    ? "rgb(220 38 38)"
                    : "rgb(34 197 94)";
              return <span key={i} className="h-2 flex-1 rounded-full" style={{ backgroundColor: col }} />;
            })}
          </div>

          <div className="flex items-center justify-between gap-4">
            <div className="flex items-baseline gap-1.5">
              <span className="lc-data text-lc-hero leading-none font-black tabular-nums">
                {snapshot.speedKmh}
              </span>
              <span className="lc-micro uppercase" style={{ color: "rgb(148 163 184)" }}>
                KM/H
              </span>
            </div>
            <div
              className="flex h-12 w-12 items-center justify-center rounded-lc-row"
              style={{ backgroundColor: "rgb(30 41 59)" }}
            >
              <span className="lc-data text-lc-panel leading-none font-black tabular-nums">
                {gearText(snapshot.gear)}
              </span>
            </div>
            <div
              className="rounded-lc-nub px-2.5 py-1.5 lc-mono text-lc-caption font-black uppercase"
              style={{
                backgroundColor: snapshot.drsActive
                  ? "rgb(34 197 94)"
                  : snapshot.drsAvailable
                    ? "rgb(250 204 21)"
                    : "rgb(30 41 59)",
                color: snapshot.drsActive || snapshot.drsAvailable ? "rgb(17 17 17)" : "rgb(148 163 184)",
              }}
            >
              DRS
            </div>
          </div>

          {/* ERS SOC bar */}
          <div className="flex items-center gap-2">
            <span
              className="lc-micro font-bold uppercase"
              style={{ color: snapshot.energyDeploying ? "rgb(250 204 21)" : "rgb(148 163 184)" }}
            >
              ERS
            </span>
            <div className="h-2 flex-1 overflow-hidden rounded-full" style={{ backgroundColor: "rgb(30 41 59)" }}>
              <div
                className="h-full transition-all duration-lc-fast"
                style={{
                  width: `${Math.round(snapshot.energySoc * 100)}%`,
                  backgroundColor: snapshot.energyDeploying ? "rgb(250 204 21)" : "rgb(56 189 248)",
                }}
              />
            </div>
            <span className="lc-mono text-lc-micro tabular-nums">{Math.round(snapshot.energySoc * 100)}%</span>
          </div>

          {/* 4-corner tyre strip */}
          <div className="grid grid-cols-4 gap-1.5">
            {cornerLabels.map((lbl, i) => {
              const wearPct = Math.round(snapshot.tyreWearFraction[i] * 100);
              const tempC = snapshot.tyreSurfaceTempC[i];
              return (
                <div
                  key={lbl}
                  className="flex flex-col items-center rounded-lc-nub px-1.5 py-1"
                  style={{ backgroundColor: "rgb(30 41 59 / 0.85)" }}
                >
                  <span className="lc-micro" style={{ color: "rgb(148 163 184)" }}>
                    {lbl}
                  </span>
                  <span className="lc-mono text-lc-micro font-bold tabular-nums">{tempC} C</span>
                  <span className="lc-mono text-lc-micro tabular-nums" style={{ color: wearPct >= 70 ? "rgb(248 113 113)" : "rgb(203 213 225)" }}>
                    {wearPct}%
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};

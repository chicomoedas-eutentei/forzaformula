"use client";

import React, { useMemo, useState } from "react";
import {
  ensureRoundDebrief,
  type CareerSaveGame,
  type DriverLapDebriefSample,
  type RoundDebriefData,
} from "@/career";
import { Card, Meter, Select, Well } from "@/components/ui";
import { Badge } from "@/components/ui/Badge";
import { resolveCareerTrackName } from "./career-ui-helpers";

interface F1CareerDebriefPanelProps {
  save: CareerSaveGame;
}

function formatLapSec(sec: number | null): string {
  if (sec === null || !Number.isFinite(sec) || sec <= 0) return "--:--.---";
  const mins = Math.floor(sec / 60);
  const rem = sec - mins * 60;
  const whole = Math.floor(rem);
  const ms = Math.round((rem - whole) * 1000);
  if (ms >= 1000) return `${mins}:${String(whole + 1).padStart(2, "0")}.000`;
  return `${mins}:${String(whole).padStart(2, "0")}.${String(ms).padStart(3, "0")}`;
}

function formatSignedDelta(deltaS: number | null): string {
  if (deltaS === null || !Number.isFinite(deltaS)) return "--";
  const sign = deltaS >= 0 ? "+" : "-";
  return `${sign}${Math.abs(deltaS).toFixed(3)}s`;
}

function buildPolylinePoints(
  samples: readonly DriverLapDebriefSample[],
  totalLaps: number,
  yOf: (s: DriverLapDebriefSample) => number,
  w: number,
  padL: number,
  padR: number,
): string {
  if (samples.length === 0) return "";
  const usableW = Math.max(1, w - padL - padR);
  const denom = Math.max(1, totalLaps - 1);
  return samples
    .map((s) => {
      const x = padL + ((s.lap - 1) / denom) * usableW;
      return `${x.toFixed(1)},${yOf(s).toFixed(1)}`;
    })
    .join(" ");
}

const PaceChart: React.FC<{ debrief: RoundDebriefData; teamColor: string }> = ({ debrief, teamColor }) => {
  const w = 640;
  const h = 230;
  const padL = 52;
  const padR = 18;
  const padT = 18;
  const padB = 34;

  // Exclude pit-stop spike laps from the vertical scale so normal racing pace stays clearly readable.
  const cleanTimes = [...debrief.playerLaps, ...debrief.teammateLaps]
    .filter((s) => !s.pitStop && s.lapTimeS > 0)
    .map((s) => s.lapTimeS);
  const allTimes = [...debrief.playerLaps, ...debrief.teammateLaps].map((s) => s.lapTimeS);
  const minRaw = cleanTimes.length > 0 ? Math.min(...cleanTimes) : (allTimes.length > 0 ? Math.min(...allTimes) : 85);
  const maxRaw = cleanTimes.length > 0 ? Math.max(...cleanTimes) : (allTimes.length > 0 ? Math.max(...allTimes) : 95);
  const span = Math.max(1.2, maxRaw - minRaw);
  const minY = minRaw - span * 0.14;
  const maxY = maxRaw + span * 0.22;

  const usableH = h - padT - padB;
  const yOf = (val: number) => {
    const clamped = Math.min(maxY, Math.max(minY, val));
    return padT + ((maxY - clamped) / (maxY - minY)) * usableH;
  };
  const xOf = (lap: number) => padL + ((lap - 1) / Math.max(1, debrief.totalLaps - 1)) * (w - padL - padR);

  const playerPoints = buildPolylinePoints(
    debrief.playerLaps.filter((s) => !s.pitStop),
    debrief.totalLaps,
    (s) => yOf(s.lapTimeS),
    w,
    padL,
    padR,
  );
  const teammatePoints = buildPolylinePoints(
    debrief.teammateLaps.filter((s) => !s.pitStop),
    debrief.totalLaps,
    (s) => yOf(s.lapTimeS),
    w,
    padL,
    padR,
  );

  const ticks = [0, 0.25, 0.5, 0.75, 1].map((frac) => minY + (maxY - minY) * frac);

  return (
    <div className="flex flex-col gap-2">
      <div className="flex flex-wrap items-center gap-4 text-lc-caption text-lc-fog">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: "rgb(250 204 21)" }} />
          {debrief.playerCode} (Voce)
        </span>
        {debrief.teammateCode ? (
          <span className="inline-flex items-center gap-1.5">
            <span className="h-2.5 w-2.5 rounded-full" style={{ backgroundColor: teamColor || "rgb(56 189 248)" }} />
            {debrief.teammateCode} (Companheiro)
          </span>
        ) : null}
        <span className="lc-hint text-lc-slate">Voltas de pit indicadas na base (fora da escala vertical).</span>
      </div>
      <div className="w-full overflow-x-auto">
        <svg viewBox={`0 0 ${w} ${h}`} className="h-56 w-full min-w-96" role="img" aria-label="Grafico de ritmo por volta">
          {ticks.map((val, idx) => {
            const y = yOf(val);
            return (
              <g key={idx}>
                <line x1={padL} x2={w - padR} y1={y} y2={y} stroke="rgb(148 163 184 / 0.18)" strokeDasharray="3 4" />
                <text x={padL - 8} y={y + 4} textAnchor="end" fill="rgb(148 163 184)" style={{ fontSize: "11px" }}>
                  {val.toFixed(1)}s
                </text>
              </g>
            );
          })}
          {Array.from({ length: debrief.totalLaps }).map((_, i) => {
            const lap = i + 1;
            const x = xOf(lap);
            return (
              <text key={lap} x={x} y={h - 10} textAnchor="middle" fill="rgb(148 163 184)" style={{ fontSize: "11px" }}>
                L{lap}
              </text>
            );
          })}
          {teammatePoints ? (
            <polyline
              fill="none"
              stroke={teamColor || "rgb(56 189 248)"}
              strokeWidth="2.5"
              strokeDasharray="6 4"
              points={teammatePoints}
            />
          ) : null}
          {playerPoints ? (
            <polyline
              fill="none"
              stroke="rgb(250 204 21)"
              strokeWidth="2.8"
              points={playerPoints}
            />
          ) : null}
          {debrief.playerLaps.map((s) => {
            const x = xOf(s.lap);
            if (s.pitStop) {
              return (
                <g key={`p-${s.lap}`}>
                  <line x1={x} x2={x} y1={padT} y2={h - padB} stroke="rgb(250 204 21 / 0.45)" strokeDasharray="2 3" />
                  <text x={x} y={padT + 10} textAnchor="middle" fill="rgb(250 204 21)" style={{ fontSize: "11px" }}>
                    PIT
                  </text>
                </g>
              );
            }
            return <circle key={`p-${s.lap}`} cx={x} cy={yOf(s.lapTimeS)} r="3.2" fill="rgb(250 204 21)" />;
          })}
          {debrief.teammateLaps.map((s) =>
            s.pitStop ? null : (
              <circle
                key={`t-${s.lap}`}
                cx={xOf(s.lap)}
                cy={yOf(s.lapTimeS)}
                r="2.8"
                fill={teamColor || "rgb(56 189 248)"}
              />
            ),
          )}
        </svg>
      </div>
    </div>
  );
};

const TyreWearChart: React.FC<{ debrief: RoundDebriefData; teamColor: string }> = ({ debrief, teamColor }) => {
  const w = 640;
  const h = 210;
  const padL = 52;
  const padR = 18;
  const padT = 18;
  const padB = 34;
  const usableH = h - padT - padB;
  const yOf = (wear: number) => padT + (1 - Math.min(1, Math.max(0, wear))) * usableH;
  const xOf = (lap: number) => padL + ((lap - 1) / Math.max(1, debrief.totalLaps - 1)) * (w - padL - padR);

  const playerPoints = buildPolylinePoints(
    debrief.playerLaps,
    debrief.totalLaps,
    (s) => yOf(s.tyreWear),
    w,
    padL,
    padR,
  );
  const teammatePoints = buildPolylinePoints(
    debrief.teammateLaps,
    debrief.totalLaps,
    (s) => yOf(s.tyreWear),
    w,
    padL,
    padR,
  );

  return (
    <div className="w-full overflow-x-auto">
      <svg viewBox={`0 0 ${w} ${h}`} className="h-52 w-full min-w-96" role="img" aria-label="Grafico de desgaste de pneu por volta">
        {[0, 0.25, 0.5, 0.75, 1].map((pct) => {
          const y = yOf(pct);
          return (
            <g key={pct}>
              <line
                x1={padL}
                x2={w - padR}
                y1={y}
                y2={y}
                stroke={pct === 0.75 ? "rgb(239 68 68 / 0.55)" : "rgb(148 163 184 / 0.18)"}
                strokeDasharray={pct === 0.75 ? "6 4" : "3 4"}
              />
              <text
                x={padL - 8}
                y={y + 4}
                textAnchor="end"
                fill={pct === 0.75 ? "rgb(248 113 113)" : "rgb(148 163 184)"}
                style={{ fontSize: "11px" }}
              >
                {Math.round(pct * 100)}%
              </text>
            </g>
          );
        })}
        {Array.from({ length: debrief.totalLaps }).map((_, i) => {
          const lap = i + 1;
          return (
            <text key={lap} x={xOf(lap)} y={h - 10} textAnchor="middle" fill="rgb(148 163 184)" style={{ fontSize: "11px" }}>
              L{lap}
            </text>
          );
        })}
        {teammatePoints ? (
          <polyline
            fill="none"
            stroke={teamColor || "rgb(56 189 248)"}
            strokeWidth="2.4"
            strokeDasharray="6 4"
            points={teammatePoints}
          />
        ) : null}
        {playerPoints ? (
          <polyline fill="none" stroke="rgb(250 204 21)" strokeWidth="2.8" points={playerPoints} />
        ) : null}
        {debrief.playerLaps.map((s) => (
          <circle key={`wp-${s.lap}`} cx={xOf(s.lap)} cy={yOf(s.tyreWear)} r="3" fill="rgb(250 204 21)" />
        ))}
        {debrief.teammateLaps.map((s) => (
          <circle key={`wt-${s.lap}`} cx={xOf(s.lap)} cy={yOf(s.tyreWear)} r="2.6" fill={teamColor || "rgb(56 189 248)"} />
        ))}
      </svg>
    </div>
  );
};

export const F1CareerDebriefPanel: React.FC<F1CareerDebriefPanelProps> = ({ save }) => {
  const history = save.roundHistory;
  const [selectedKey, setSelectedKey] = useState<string>(() => {
    const last = history[history.length - 1];
    return last ? `${last.seasonNumber}-${last.roundIndex}` : "";
  });

  const roundOptions = useMemo(
    () =>
      history.map((r) => ({
        id: `${r.seasonNumber}-${r.roundIndex}`,
        label: `Temp ${r.seasonNumber} - Etapa ${r.roundIndex + 1} (${resolveCareerTrackName(r.trackId)})`,
      })),
    [history],
  );

  const activeRound =
    history.find((r) => `${r.seasonNumber}-${r.roundIndex}` === selectedKey) ??
    history[history.length - 1] ??
    null;

  if (!activeRound) {
    return (
      <Card
        title="Debrief Pos-Corrida"
        description="Complete ou simule uma etapa no Calendario para liberar graficos de ritmo, desgaste de pneu e duelo com o companheiro."
      >
        <p className="lc-body m-0 text-lc-fog">Nenhuma etapa finalizada ainda nesta carreira.</p>
      </Card>
    );
  }

  const debrief = ensureRoundDebrief(save, activeRound);
  const playerTeam = save.teams.find((t) => t.id === save.playerTeamId);
  const teamColor = playerTeam?.primaryColorHex ?? "rgb(56 189 248)";
  const playerRes = activeRound.results.find((r) => r.driverId === save.playerDriverId);
  const teammateRes = debrief.teammateDriverId
    ? activeRound.results.find((r) => r.driverId === debrief.teammateDriverId)
    : undefined;

  const avgDelta =
    debrief.playerAvgLapS !== null && debrief.teammateAvgLapS !== null
      ? debrief.playerAvgLapS - debrief.teammateAvgLapS
      : null;
  const bestDelta =
    debrief.playerBestLapS !== null && debrief.teammateBestLapS !== null
      ? debrief.playerBestLapS - debrief.teammateBestLapS
      : null;
  const beatTeammate =
    playerRes && teammateRes ? playerRes.position < teammateRes.position : false;

  return (
    <div className="flex flex-col gap-5">
      <Card
        title="Debrief Pos-Corrida"
        description={`Analise de engenharia da Etapa ${activeRound.roundIndex + 1} (${resolveCareerTrackName(activeRound.trackId)}) - Pista ${activeRound.weather === "wet" ? "Molhada" : "Seca"}.`}
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            <Badge tone={activeRound.weather === "wet" ? "info" : "neutral"} size="sm">
              {activeRound.weather === "wet" ? "CHUVA" : "SECO"}
            </Badge>
            <Badge tone={beatTeammate ? "good" : "warn"} size="sm">
              {teammateRes
                ? beatTeammate
                  ? `A frente de ${debrief.teammateCode}`
                  : `Atras de ${debrief.teammateCode}`
                : "Sem companheiro classificado"}
            </Badge>
          </div>
          {roundOptions.length > 1 ? (
            <Select
              aria-label="Selecionar etapa para debrief"
              options={roundOptions}
              value={`${activeRound.seasonNumber}-${activeRound.roundIndex}`}
              onChange={setSelectedKey}
            />
          ) : null}
        </div>
      </Card>

      {/* Head-to-head teammate comparison */}
      <div className="grid gap-4 md:grid-cols-2">
        <Well className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="lc-row-lg font-bold text-lc-chalk">
              {debrief.playerCode} (Voce)
            </span>
            <Badge tone="player" size="sm">
              {playerRes?.dnf ? "DNF" : `P${playerRes?.position ?? "--"}`}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 text-lc-ui-sm">
            <div>
              <span className="block lc-caption text-lc-slate">Grid / Chegada</span>
              <span className="lc-mono font-bold tabular-nums">
                P{playerRes?.gridPosition ?? "--"} / {playerRes?.dnf ? "DNF" : `P${playerRes?.position ?? "--"}`}
              </span>
            </div>
            <div>
              <span className="block lc-caption text-lc-slate">Pontos / Paradas</span>
              <span className="lc-mono font-bold tabular-nums">
                +{playerRes?.pointsAwarded ?? 0} pts | {debrief.playerStops} pit(s)
              </span>
            </div>
            <div>
              <span className="block lc-caption text-lc-slate">Melhor Volta</span>
              <span className="lc-mono font-bold tabular-nums">{formatLapSec(debrief.playerBestLapS)}</span>
            </div>
            <div>
              <span className="block lc-caption text-lc-slate">Ritmo Medio</span>
              <span className="lc-mono font-bold tabular-nums">{formatLapSec(debrief.playerAvgLapS)}</span>
            </div>
          </div>
          <Meter
            label="Desgaste final dos pneus"
            value={debrief.playerEndTyreWear}
            tone={debrief.playerEndTyreWear >= 0.72 ? "bad" : debrief.playerEndTyreWear >= 0.5 ? "warn" : "good"}
            detail={`${Math.round(debrief.playerEndTyreWear * 100)}%`}
          />
        </Well>

        <Well className="flex flex-col gap-3 p-4">
          <div className="flex items-center justify-between gap-2">
            <span className="lc-row-lg font-bold text-lc-chalk">
              {debrief.teammateCode ?? "COMP"} (Companheiro)
            </span>
            <Badge tone="neutral" size="sm">
              {teammateRes?.dnf ? "DNF" : `P${teammateRes?.position ?? "--"}`}
            </Badge>
          </div>
          <div className="grid grid-cols-2 gap-3 text-lc-ui-sm">
            <div>
              <span className="block lc-caption text-lc-slate">Delta Melhor Volta</span>
              <span className="lc-mono font-bold tabular-nums">
                {formatSignedDelta(bestDelta)}
              </span>
            </div>
            <div>
              <span className="block lc-caption text-lc-slate">Delta Ritmo Medio</span>
              <span className="lc-mono font-bold tabular-nums">
                {formatSignedDelta(avgDelta)}
              </span>
            </div>
            <div>
              <span className="block lc-caption text-lc-slate">Melhor Volta</span>
              <span className="lc-mono font-bold tabular-nums">{formatLapSec(debrief.teammateBestLapS)}</span>
            </div>
            <div>
              <span className="block lc-caption text-lc-slate">Ritmo Medio</span>
              <span className="lc-mono font-bold tabular-nums">{formatLapSec(debrief.teammateAvgLapS)}</span>
            </div>
          </div>
          <Meter
            label="Desgaste final dos pneus"
            value={debrief.teammateEndTyreWear}
            tone={debrief.teammateEndTyreWear >= 0.72 ? "bad" : debrief.teammateEndTyreWear >= 0.5 ? "warn" : "good"}
            detail={`${Math.round(debrief.teammateEndTyreWear * 100)}%`}
          />
        </Well>
      </div>

      <Card
        title="Ritmo por Volta (Voce vs Companheiro)"
        description="Comparacao direta dos tempos de volta limpos ao longo da corrida."
      >
        <PaceChart debrief={debrief} teamColor={teamColor} />
      </Card>

      <Card
        title="Desgaste de Pneu por Volta"
        description="Evolucao da degradacao (linha vermelha indica cliff de 75% de desgaste)."
      >
        <TyreWearChart debrief={debrief} teamColor={teamColor} />
      </Card>
    </div>
  );
};

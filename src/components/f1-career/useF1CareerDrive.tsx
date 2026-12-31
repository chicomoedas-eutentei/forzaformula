"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  advanceFromPreSeason,
  buildCareerSessionGridEntries,
  computeSaveCarPhysicsPatch,
  driverDnaToAiBridgeFields,
  getEraConfig,
  loadCareerGame,
  recordRaceWeekendResult,
  runFp1CorrelationSession,
  saveCareerGame,
  type CareerSaveGame,
  type CareerTyreCompound,
  type DriverLapDebriefSample,
} from "@/career";
import { withBasePath } from "@/lib/base-path";
import { CARS, type CarId } from "@/lib/cars/car-registry";
import type { DriveSession } from "@/lib/drive-session";
import { setActiveF1CareerHudContext } from "@/lib/settings/f1-career-hud-context";
import { applyCarPhysicsPatchToSimProfile, baseSimProfileForChassis, buildPlayableCareerOpponentField } from "@/lib/sim/career-sim-bridge";
import { F12026CarSim } from "@/lib/sim/f12026-car/F12026CarSim";
import { startAiRace } from "@/lib/sim/race-setup";
import { LISTED_TRACKS } from "@/lib/track-registry";
import type { PlayerSettings } from "@/lib/settings/player-settings";
import type { RaceStatus } from "@/types/f1";
import { Button } from "@/components/ui";
import { Badge } from "@/components/ui/Badge";
import { Icon } from "@/components/ui/icons";

let f1CareerPendingLaunch = false;

export function isF1CareerUrl(): boolean {
  if (typeof window === "undefined") return false;
  return new URLSearchParams(window.location.search).has("f1career");
}

function pickVisualCarForChassis(baseChassisId: string): CarId {
  const exact = CARS.find((c) => c.id === baseChassisId || c.physics === baseChassisId);
  if (exact) return exact.id;
  const f1 = CARS.find((c) => c.classId === "f1");
  return f1?.id ?? CARS[0]?.id ?? ("lc25" as CarId);
}

export interface F1CareerDriveDeps {
  session: DriveSession | null;
  trackId: string;
  assetsReady: boolean;
  race: RaceStatus | undefined;
  settingsRef: React.MutableRefObject<PlayerSettings>;
  onSelectTrack: (id: string, opts?: { remember?: boolean }) => void | Promise<void>;
  startSession: (mode: { kind: "practice" }) => void;
  leaveLoading: () => void;
  setLaunchHint: (on: boolean) => void;
}

export function useF1CareerDrive(d: F1CareerDriveDeps): { active: boolean; overlay: React.ReactNode } {
  const [active] = useState(() => isF1CareerUrl());
  const [roundFinished, setRoundFinished] = useState<{ position: number; points: number; label: string } | null>(null);
  const [statusNote, setStatusNote] = useState<string | null>(null);
  const launchedRef = useRef(false);
  const recordedRef = useRef(false);
  const activeSaveRef = useRef<CareerSaveGame | null>(null);
  const playerLapsRef = useRef<DriverLapDebriefSample[]>([]);
  const teammateLapsRef = useRef<DriverLapDebriefSample[]>([]);
  const lastRecordedLapRef = useRef<Record<string, number>>({});
  const teammateCodeRef = useRef<string | null>(null);
  const playerCodeRef = useRef<string>("DRV");

  useEffect(() => {
    if (!active) return;
    return () => {
      setActiveF1CareerHudContext(null);
    };
  }, [active]);

  useEffect(() => {
    if (!active || !d.session || !d.assetsReady || launchedRef.current) return;
    if (typeof window === "undefined") return;

    let loaded: CareerSaveGame | null = null;
    try {
      loaded = loadCareerGame(window.localStorage);
    } catch {
      loaded = null;
    }
    if (!loaded) {
      setStatusNote("Nenhum save encontrado em lc.f1CareerSave. Volte ao Hub F1 Career para iniciar.");
      return;
    }

    // Ensure weekend phase is ready for race launch.
    let save = loaded;
    if (save.weekendPhase === "PRE_SEASON") {
      save = advanceFromPreSeason(save);
    }
    if (save.weekendPhase === "FP1_CORRELATION") {
      save = runFp1CorrelationSession(save).save;
    }
    if (save !== loaded) {
      saveCareerGame(window.localStorage, save);
    }

    const rawRoundTrack = save.calendarTrackIds[save.currentRoundIndex] ?? save.calendarTrackIds[0];
    const targetTrack = LISTED_TRACKS.some((t) => t.id === rawRoundTrack)
      ? rawRoundTrack
      : (LISTED_TRACKS[0]?.id ?? rawRoundTrack);

    if (targetTrack && d.trackId !== targetTrack && !f1CareerPendingLaunch) {
      f1CareerPendingLaunch = true;
      void d.onSelectTrack(targetTrack, { remember: false });
      return;
    }
    f1CareerPendingLaunch = false;
    launchedRef.current = true;
    activeSaveRef.current = save;

    const era = getEraConfig(save.eraId);
    const entries = buildCareerSessionGridEntries(save, undefined, { applyQualifyingOrder: true });
    const playerEntry = entries.find((e) => e.isPlayer) ?? entries[0];
    const teammateEntry = entries.find((e) => e.teamId === playerEntry.teamId && !e.isPlayer) ?? null;
    playerCodeRef.current = playerEntry.effectiveCode;
    teammateCodeRef.current = teammateEntry?.effectiveCode ?? null;
    playerLapsRef.current = [];
    teammateLapsRef.current = [];
    lastRecordedLapRef.current = {};

    const playerTeam = save.teams.find((t) => t.id === playerEntry.teamId);
    const pool = playerTeam?.componentPools[playerEntry.carIndexInTeam];
    let maxComponentWear = 0;
    let failedComponent: string | null = null;
    if (pool) {
      for (const [kind, units] of Object.entries(pool.units)) {
        const fittedIdx = pool.fittedIndex[kind as keyof typeof pool.fittedIndex] ?? 0;
        const unit = units[fittedIdx];
        if (!unit) continue;
        if (unit.wear > maxComponentWear) maxComponentWear = unit.wear;
        if (unit.failed && !failedComponent) failedComponent = kind;
      }
    }
    setActiveF1CareerHudContext({
      era,
      playerCode: playerEntry.effectiveCode,
      playerName: playerEntry.driver.name,
      teamName: playerEntry.teamName,
      teamColor: playerEntry.teamColorHex,
      maxComponentWear,
      failedComponent,
    });

    const playerPatch = computeSaveCarPhysicsPatch(save, playerEntry.teamId, playerEntry.carIndexInTeam);
    const baseProfile = baseSimProfileForChassis(era.baseChassisId);
    const patchedPlayerProfile = applyCarPhysicsPatchToSimProfile(baseProfile, playerPatch);
    const visualCarId = pickVisualCarForChassis(era.baseChassisId);

    const setup = {
      ...d.settingsRef.current.race,
      laps: 5,
      opponents: Math.max(1, entries.length - 1),
      startMode: "standing" as const,
      fuelUse: true,
      pitStops: era.rules.refuelingAllowed || era.rules.twoDryCompoundsRequired ? 1 : 0,
      damage: "reduced" as const,
      qualifying: 0 as const,
    };

    const drivers = entries
      .filter((e) => e !== playerEntry)
      .map((entry) => {
        const bridge = driverDnaToAiBridgeFields(entry.driver, false);
        return {
          code: entry.effectiveCode,
          name: entry.driver.name,
          teamColorHex: entry.teamColorHex,
          pace: bridge.pace,
          aggression: bridge.aggression,
          consistencyBias: bridge.consistencyBias,
        };
      });

    d.leaveLoading();
    d.session.setRaceOverride({
      setup,
      skill: 76,
      drivers,
      playerSimProfile: patchedPlayerProfile,
      playerChassisModel: era.baseChassisId,
      buildCustomField: ({ track, trackRoot, playerCar, env, skill }) => {
        if (!(playerCar instanceof F12026CarSim)) {
          throw new Error("F1 Career playable race requires F12026CarSim player car");
        }
        return buildPlayableCareerOpponentField({
          track,
          trackRoot,
          playerCar,
          env,
          save,
          skill,
          entries,
        });
      },
    });
    d.startSession({ kind: "practice" });
    d.session.setCar(visualCarId);
    const field = d.session.takeAiField();
    d.session.setRace({ kind: "ai", field });
    startAiRace(
      field,
      setup,
      { code: playerEntry.effectiveCode, color: playerEntry.teamColorHex },
      true,
      d.settingsRef.current.autoGearbox,
    );
    d.setLaunchHint(true);
    setStatusNote(
      `Etapa ${save.currentRoundIndex + 1} | Grid P${playerEntry.startingGridPosition}` +
        (playerEntry.gridPenaltyPlaces > 0 ? ` (+${playerEntry.gridPenaltyPlaces} punicao PU)` : ""),
    );
  }, [active, d]);

  // Capture lap-by-lap pace & tyre samples during playable race for post-race debrief charts.
  useEffect(() => {
    if (!active || !d.race || d.race.phase === "lights") return;
    const pCode = playerCodeRef.current;
    const tCode = teammateCodeRef.current;
    for (const s of d.race.standings) {
      const isPlayerRow = s.isPlayer || s.driverCode === pCode;
      const isTeammateRow = Boolean(tCode && s.driverCode === tCode);
      if (!isPlayerRow && !isTeammateRow) continue;
      const key = isPlayerRow ? "player" : "teammate";
      const completedLap = s.lap - 1;
      const lastLap = lastRecordedLapRef.current[key] ?? 0;
      if (completedLap > lastLap && s.lastLapMs && s.lastLapMs > 10_000) {
        lastRecordedLapRef.current[key] = completedLap;
        const sample: DriverLapDebriefSample = {
          lap: completedLap,
          lapTimeS: Number((s.lastLapMs / 1000).toFixed(3)),
          tyreWear: Math.min(0.95, Number((completedLap * 0.085).toFixed(3))),
          compound: (s.compound ?? "soft") as CareerTyreCompound,
          ...(s.inPit ? { pitStop: true } : {}),
        };
        if (isPlayerRow) playerLapsRef.current.push(sample);
        else teammateLapsRef.current.push(sample);
      }
    }
  }, [active, d.race]);

  useEffect(() => {
    if (!active || recordedRef.current || !d.race || d.race.phase !== "finished") return;
    const save = activeSaveRef.current;
    if (!save) return;
    recordedRef.current = true;

    const results = d.race.results ?? [];
    const finishOrder =
      results.length > 0
        ? results.map((r) => ({
            effectiveCode: r.driverCode,
            position: r.position,
            dnf: r.dnf,
            dnfReason: r.dnfReason,
          }))
        : d.race.standings.map((s, i) => ({
            effectiveCode: s.driverCode,
            position: i + 1,
          }));

    const debriefOverride =
      playerLapsRef.current.length > 0
        ? {
            totalLaps: Math.max(d.race.totalLaps ?? 5, playerLapsRef.current.length, teammateLapsRef.current.length),
            playerLaps: playerLapsRef.current,
            teammateLaps: teammateLapsRef.current,
          }
        : undefined;

    const nextSave = recordRaceWeekendResult(save, finishOrder, { debrief: debriefOverride });
    saveCareerGame(window.localStorage, nextSave);
    activeSaveRef.current = nextSave;

    const lastRound = nextSave.roundHistory[nextSave.roundHistory.length - 1];
    const playerRes = lastRound?.results.find((r) => r.driverId === nextSave.playerDriverId);
    setRoundFinished({
      position: playerRes?.position ?? d.race.position,
      points: playerRes?.pointsAwarded ?? 0,
      label: `Etapa ${save.currentRoundIndex + 1} salva no Modo Carreira`,
    });
  }, [active, d.race]);

  if (!active) {
    return { active: false, overlay: null };
  }

  const returnToHub = () => {
    window.location.assign(withBasePath("/f1-career"));
  };

  return {
    active: true,
    overlay: (
      <div className="pointer-events-none fixed inset-x-0 top-3 z-(--z-lc-menu) flex flex-col items-center gap-2 px-4">
        <div className="pointer-events-auto flex flex-wrap items-center gap-3 rounded-lc-card border border-lc-edge bg-lc-carbon/90 px-4 py-2 text-lc-chalk backdrop-blur-md">
          <Badge tone="player">F1 CAREER</Badge>
          {roundFinished ? (
            <>
              <span className="lc-body font-semibold text-lc-chalk">
                {roundFinished.label}: P{roundFinished.position} (+{roundFinished.points} pts)
              </span>
              <Button variant="primary" size="sm" icon={<Icon name="back" />} onClick={returnToHub}>
                Voltar ao Hub F1 Career
              </Button>
            </>
          ) : (
            <>
              <span className="lc-hint text-lc-fog">{statusNote ?? "Carregando corrida do Modo Carreira..."}</span>
              <Button variant="ghost" size="sm" icon={<Icon name="back" />} onClick={returnToHub}>
                Hub
              </Button>
            </>
          )}
        </div>
      </div>
    ),
  };
}

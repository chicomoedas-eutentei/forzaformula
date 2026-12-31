/**
 * Verifies Phase 4 of the F1 Career & AI Overhaul:
 * - Decoupled `buildHudTelemetrySnapshot` across eras
 * - `era.defaultHudTheme` auto/manual HUD theme resolution
 * - Deterministic post-race debrief generation (`ensureRoundDebrief`) preserving `save.prngState`
 * - `computeF1VisualFramePlan` Low/Medium/High scaling and clean Low fallback
 * - Calibrated ACES Filmic curve and smooth `F1DynamicExposureController`
 * - 1-click launchers (`play.bat`, `play.sh`), `README-F1-CAREER.md`, and CI release workflow
 *
 * Run: node scripts/verify/run-verify.mjs f1-career-phase4
 */
import { existsSync, readFileSync, statSync } from 'node:fs';
import { join, resolve } from 'node:path';
import { ALL_ERA_IDS, createNewCareerSave, getEraConfig } from '../../src/career';
import { ensureRoundDebrief, simulateCareerRaceDeterministically } from '../../src/career/engine';
import { buildHudTelemetrySnapshot, compoundShortBadge, formatGapSeconds, formatLapTimeMs } from '../../src/hud/hud_snapshot';
import {
  DEFAULT_F1_VISUAL_SETTINGS,
  resolveActiveBroadcastLook,
  resolveActiveHistoricalHudTheme,
  resolveEffectiveF1Preset,
} from '../../src/lib/settings/f1-visual-settings';
import {
  acesFilmicRgb,
  computeF1VisualFramePlan,
  F1DynamicExposureController,
} from '../../src/lib/render/f1-visual-enhancer';
import type { CarTelemetry } from '../../src/types/f1';

let failed = 0;
function check(name: string, ok: boolean, detail = ''): void {
  console.log(`${ok ? 'PASS' : 'FAIL'}  ${name}${detail ? ` — ${detail}` : ''}`);
  if (!ok) failed++;
}

function fakeTelemetry(overrides: Partial<CarTelemetry> = {}): CarTelemetry {
  return {
    speedMs: 82,
    speedKmh: 295.2,
    rpm: 17800,
    gear: 7,
    throttle: 1,
    brake: 0,
    fuelKg: 42.5,
    lapCount: 3,
    currentLapTimeMs: 79432,
    lastLapTimeMs: 80115,
    bestLapTimeMs: 79901,
    tireTempsC: [94, 96, 98, 97],
    tireWearPct: [22, 24, 31, 30],
    ersBatteryPercent: 68,
    overtakeAvailable: true,
    overtakeInUse: false,
    manualOverrideActive: false,
    ersBoostActive: true,
    mgukPowerKw: 120,
    activeAeroMode: 'Z_MODE',
    overtakingRules: 'drs-rear',
    ...overrides,
  } as CarTelemetry;
}

// 1. Era defaultHudTheme mapping & auto/manual resolution
check(
  'Every era defines a valid defaultHudTheme',
  ALL_ERA_IDS.every((id) =>
    ['era_2000_classic', 'era_2007_v8', 'era_2011_kers', 'era_2018_modern'].includes(getEraConfig(id).defaultHudTheme),
  ),
);
check(
  'Historical era default themes map accurately',
  getEraConfig('v10_2004').defaultHudTheme === 'era_2000_classic' &&
    getEraConfig('v8_2007').defaultHudTheme === 'era_2007_v8' &&
    getEraConfig('v8_kers_2011').defaultHudTheme === 'era_2011_kers' &&
    getEraConfig('hybrid_2018').defaultHudTheme === 'era_2018_modern' &&
    getEraConfig('ground_effect_2025').defaultHudTheme === 'era_2018_modern',
);
check(
  'resolveActiveHistoricalHudTheme handles auto, off, and manual override',
  resolveActiveHistoricalHudTheme('auto', 'era_2007_v8') === 'era_2007_v8' &&
    resolveActiveHistoricalHudTheme('auto', null) === null &&
    resolveActiveHistoricalHudTheme('off', 'era_2018_modern') === null &&
    resolveActiveHistoricalHudTheme('era_2000_classic', 'era_2018_modern') === 'era_2000_classic',
);

// 2. buildHudTelemetrySnapshot across eras
{
  const era2004 = getEraConfig('v10_2004');
  const snap2004 = buildHudTelemetrySnapshot({
    telemetry: fakeTelemetry({ overtakingRules: 'none', ersBatteryPercent: 0, mgukPowerKw: 0 }),
    compound: 'soft',
    deltaS: -0.24,
    careerContext: {
      era: era2004,
      playerCode: 'TST',
      playerName: 'Piloto Teste',
      teamName: 'Scuderia Teste',
      teamColor: 'rgb(220 38 38)',
      maxComponentWear: 0.42,
      failedComponent: null,
    },
  });
  check(
    'v10_2004 snapshot exposes 19.2k maxRpm, no KERS/ERS/DRS, clean fuel/temps',
    snap2004.maxRpm === 19200 &&
      !snap2004.hasKers &&
      !snap2004.hasErs &&
      !snap2004.hasDrs &&
      snap2004.speedKmh === 295 &&
      snap2004.gear === 7 &&
      snap2004.fuelKg === 42.5 &&
      snap2004.reliabilityAlert === undefined,
    `maxRpm=${snap2004.maxRpm}, fuel=${snap2004.fuelKg}`,
  );

  const era2011 = getEraConfig('v8_kers_2011');
  const snap2011 = buildHudTelemetrySnapshot({
    telemetry: fakeTelemetry({ ersBatteryPercent: 80 }),
    compound: 'medium',
    careerContext: {
      era: era2011,
      playerCode: 'DRV',
      playerName: 'Piloto',
      teamName: 'Equipe',
      teamColor: 'rgb(59 130 246)',
      maxComponentWear: 0.91,
      failedComponent: null,
    },
  });
  check(
    'v8_kers_2011 snapshot exposes KERS + DRS + wear alert',
    snap2011.hasKers &&
      snap2011.hasDrs &&
      !snap2011.hasErs &&
      snap2011.drsAvailable &&
      snap2011.energySoc === 0.8 &&
      snap2011.reliabilityAlert !== null,
    `alert=${snap2011.reliabilityAlert}`,
  );

  const era2025 = getEraConfig('ground_effect_2025');
  const snap2025 = buildHudTelemetrySnapshot({
    telemetry: fakeTelemetry({
      race: {
        phase: 'racing',
        lap: 5,
        totalLaps: 20,
        position: 2,
        fieldSize: 2,
        standings: [
          { driverCode: 'AAA', teamColorHex: 'rgb(250 204 21)', gapToLeaderS: 0, compound: 'hard', isPlayer: false, inPit: false },
          { driverCode: 'TST', teamColorHex: 'rgb(34 197 94)', gapToLeaderS: 1.35, compound: 'soft', isPlayer: true, inPit: false },
        ],
      } as CarTelemetry['race'],
    }),
    compound: 'soft',
    careerContext: {
      era: era2025,
      playerCode: 'TST',
      playerName: 'Piloto',
      teamName: 'Apex',
      teamColor: 'rgb(34 197 94)',
      maxComponentWear: 0.3,
      failedComponent: null,
    },
  });
  check(
    'ground_effect_2025 snapshot populates tower, gaps, ERS, and formatters',
    snap2025.hasErs &&
      snap2025.hasDrs &&
      snap2025.tower.length === 2 &&
      snap2025.position === 2 &&
      Math.abs((snap2025.gapAheadS ?? 0) - 1.35) < 0.01 &&
      compoundShortBadge('intermediate') === 'I' &&
      formatLapTimeMs(79432) === '1:19.432' &&
      formatGapSeconds(1.35, true) === '+1.35s',
  );
}

// 3. Deterministic debrief generation without mutating save.prngState
{
  const initialSave = createNewCareerSave({ seed: 101, eraId: 'ground_effect_2025', playerName: 'Davi', playerCode: 'DAV' });
  const { save: afterRace, summary } = simulateCareerRaceDeterministically(initialSave);
  const prngBefore = afterRace.prngState;
  const strippedSummary = { ...summary, debrief: undefined };
  const d1 = ensureRoundDebrief(afterRace, strippedSummary);
  const d2 = ensureRoundDebrief(afterRace, strippedSummary);
  const avgDeltaS =
    d1.playerAvgLapS !== null && d1.teammateAvgLapS !== null
      ? Number((d1.playerAvgLapS - d1.teammateAvgLapS).toFixed(3))
      : 0;
  check(
    'ensureRoundDebrief is deterministic, matches recorded debrief, and leaves save.prngState untouched',
    JSON.stringify(d1) === JSON.stringify(d2) &&
      JSON.stringify(d1) === JSON.stringify(summary.debrief) &&
      afterRace.prngState === prngBefore &&
      d1.playerLaps.length === 10 &&
      d1.teammateLaps.length === d1.playerLaps.length &&
      d1.playerLaps[1].tyreWear > d1.playerLaps[0].tyreWear &&
      d1.playerStops >= 1 &&
      (d1.teammateCode?.length ?? 0) >= 2,
    `laps=${d1.playerLaps.length}, teammate=${d1.teammateCode}, avgDelta=${avgDeltaS}s`,
  );
}

// 4. Graphics presets Low / Medium / High & ACES / dynamic exposure
{
  check(
    'resolveEffectiveF1Preset maps game qualities and overrides cleanly',
    resolveEffectiveF1Preset('low', DEFAULT_F1_VISUAL_SETTINGS) === 'low' &&
      resolveEffectiveF1Preset('verylow', DEFAULT_F1_VISUAL_SETTINGS) === 'low' &&
      resolveEffectiveF1Preset('medium', DEFAULT_F1_VISUAL_SETTINGS) === 'medium' &&
      resolveEffectiveF1Preset('high', DEFAULT_F1_VISUAL_SETTINGS) === 'high' &&
      resolveEffectiveF1Preset('ultra', DEFAULT_F1_VISUAL_SETTINGS) === 'high' &&
      resolveEffectiveF1Preset('high', { ...DEFAULT_F1_VISUAL_SETTINGS, presetOverride: 'low' }) === 'low',
  );

  const lowPlan = computeF1VisualFramePlan('low', DEFAULT_F1_VISUAL_SETTINGS, 'v8_2007', 290, 0.8, 35);
  const medPlan = computeF1VisualFramePlan('medium', DEFAULT_F1_VISUAL_SETTINGS, 'v8_2007', 290, 0.8, 35);
  const highPlan = computeF1VisualFramePlan('high', DEFAULT_F1_VISUAL_SETTINGS, 'ground_effect_2025', 290, 0.8, 35);

  check(
    'Low preset disables heavy post-processing and effects for stable 60 FPS',
    !lowPlan.acesFilmic &&
      !lowPlan.dynamicExposure &&
      lowPlan.broadcastLook === 'off' &&
      !lowPlan.bloomEnabled &&
      !lowPlan.lockupSmokeEnabled &&
      lowPlan.minSpeedFovShare === 0 &&
      lowPlan.sparkClearanceM === 0 &&
      lowPlan.wetSprayBoost === 1.0 &&
      lowPlan.shadowMapSize === 1024,
  );
  check(
    'Medium/High scale shadows, PMREM, bloom, sparks, spray, and era broadcast look',
    medPlan.shadowMapSize === 2048 &&
      highPlan.shadowMapSize === 3072 &&
      medPlan.pmremSize === 256 &&
      highPlan.pmremSize === 512 &&
      highPlan.bloomIntensity > medPlan.bloomIntensity &&
      highPlan.sparkClearanceM > medPlan.sparkClearanceM &&
      highPlan.wetSprayBoost > medPlan.wetSprayBoost &&
      medPlan.broadcastLook === 'classic_2000s' &&
      highPlan.broadcastLook === 'modern_clean' &&
      resolveActiveBroadcastLook('auto', 'medium', 'v10_2004') === 'classic_2000s' &&
      resolveActiveBroadcastLook('auto', 'high', 'hybrid_2018') === 'modern_clean',
  );

  const [a0] = acesFilmicRgb(0, 0, 0);
  const [aMid] = acesFilmicRgb(0.5, 0.5, 0.5);
  const [aHi] = acesFilmicRgb(4.0, 4.0, 4.0);
  const [aBad, gBad, bBad] = acesFilmicRgb(Number.NaN, Number.POSITIVE_INFINITY, -2);
  check(
    'ACES Filmic curve is monotonic, bounded [0,1], and guards non-finite inputs',
    a0 === 0 && aMid > a0 && aHi > aMid && aHi <= 1 && aBad === 0 && gBad === 0 && bBad === 0,
    `0=${a0}, 0.5=${aMid.toFixed(3)}, 4.0=${aHi.toFixed(3)}`,
  );

  const exp = new F1DynamicExposureController();
  const darkStep = exp.step(0.5, true, { sunElevationDeg: 5, cloud: 0.9, rain: 0.8, sunGlare: 0 });
  const glareCtrl = new F1DynamicExposureController();
  const glareStep = glareCtrl.step(0.5, true, { sunElevationDeg: 10, cloud: 0, rain: 0, sunGlare: 1 });
  const offStep = exp.step(0.5, false, { sunElevationDeg: 5, cloud: 1, rain: 1, sunGlare: 0 });
  check(
    'F1DynamicExposureController lifts overcast/rain, dims glare, and resets when disabled',
    darkStep > 1.0 && glareStep < 1.0 && offStep === 1.0,
    `dark=${darkStep.toFixed(3)}, glare=${glareStep.toFixed(3)}, off=${offStep}`,
  );
}

// 5. 1-click launchers, PT-BR README, and GitHub release workflow
{
  const root = resolve(import.meta.dirname, '../..');
  const playBat = join(root, 'play.bat');
  const playSh = join(root, 'play.sh');
  const readme = join(root, 'README-F1-CAREER.md');
  const wf = join(root, '.github/workflows/f1-career-release.yml');

  check('play.bat exists and references /f1-career', existsSync(playBat) && readFileSync(playBat, 'utf8').includes('/f1-career'));
  check(
    'play.sh exists, is executable, and references /f1-career',
    existsSync(playSh) &&
      (statSync(playSh).mode & 0o111) !== 0 &&
      readFileSync(playSh, 'utf8').includes('/f1-career'),
  );
  check('README-F1-CAREER.md exists', existsSync(readme) && readFileSync(readme, 'utf8').includes('play.bat'));
  check(
    'f1-career-release.yml exists and purges hosted public/ assets before build',
    existsSync(wf) &&
      readFileSync(wf, 'utf8').includes('rm -rf') &&
      readFileSync(wf, 'utf8').includes('--prerelease'),
  );
}

if (failed > 0) {
  console.error(`\n${failed} check(s) FAILED`);
  process.exit(1);
}
console.log('\nAll f1-career-phase4 checks PASSED');

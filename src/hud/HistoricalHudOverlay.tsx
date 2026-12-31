"use client";

import React, { useMemo } from "react";
import type { HudThemeId } from "@/career/types";
import type { ActiveF1CareerHudContext } from "@/lib/settings/f1-career-hud-context";
import type { CarTelemetry, TireCompound } from "@/types/f1";
import { buildHudTelemetrySnapshot } from "./hud_snapshot";
import { Era2000ClassicHud } from "./themes/era_2000_classic";
import { Era2007V8Hud } from "./themes/era_2007_v8";
import { Era2011KersHud } from "./themes/era_2011_kers";
import { Era2018ModernHud } from "./themes/era_2018_modern";

export interface HistoricalHudOverlayProps {
  themeId: HudThemeId;
  telemetry: CarTelemetry;
  compound: TireCompound;
  deltaS: number | null;
  careerContext: ActiveF1CareerHudContext | null;
}

export const HISTORICAL_HUD_THEME_OPTIONS: readonly {
  id: HudThemeId;
  label: string;
  years: string;
  description: string;
}[] = [
  {
    id: "era_2000_classic",
    label: "Classico 2000",
    years: "2004-2005",
    description: "Preto/amarelo seco, ticker horizontal na base, sem torre lateral.",
  },
  {
    id: "era_2007_v8",
    label: "V8 Grafite",
    years: "2006-2009",
    description: "Grafite e branco, conta-giros semi-circular 19.000 RPM e KERS opcional.",
  },
  {
    id: "era_2011_kers",
    label: "KERS & DRS",
    years: "2010-2013",
    description: "Barra de timing limpa na base com bateria KERS e luz de DRS.",
  },
  {
    id: "era_2018_modern",
    label: "Hibrida Moderna",
    years: "2014+",
    description: "Torre lateral esquerda com cores de equipe, compostos S/M/H/I/W e radio.",
  },
];

export const HistoricalHudOverlay: React.FC<HistoricalHudOverlayProps> = ({
  themeId,
  telemetry,
  compound,
  deltaS,
  careerContext,
}) => {
  const snapshot = useMemo(
    () =>
      buildHudTelemetrySnapshot({
        telemetry,
        compound,
        deltaS,
        careerContext,
      }),
    [telemetry, compound, deltaS, careerContext],
  );

  switch (themeId) {
    case "era_2000_classic":
      return <Era2000ClassicHud snapshot={snapshot} />;
    case "era_2007_v8":
      return <Era2007V8Hud snapshot={snapshot} />;
    case "era_2011_kers":
      return <Era2011KersHud snapshot={snapshot} />;
    case "era_2018_modern":
      return <Era2018ModernHud snapshot={snapshot} />;
  }
};

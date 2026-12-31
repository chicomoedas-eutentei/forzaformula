"use client";

import React from "react";
import { HISTORICAL_HUD_THEME_OPTIONS } from "@/hud/HistoricalHudOverlay";
import {
  resetF1VisualSettings,
  resolveEffectiveF1Preset,
  updateF1VisualSettings,
  useF1VisualSettings,
  type F1BroadcastLookChoice,
  type F1GraphicsPresetOverride,
  type F1ToneMappingMode,
  type HistoricalHudChoice,
} from "@/lib/settings/f1-visual-settings";
import { Segmented, Select, SettingRow, StatusBanner, Toggle } from "@/components/ui";
import { useSettingsEnv } from "./env";
import { SettingsCard } from "./fields";

const PRESET_OPTIONS: readonly { id: F1GraphicsPresetOverride; label: string }[] = [
  { id: "follow_game", label: "Auto" },
  { id: "low", label: "Low" },
  { id: "medium", label: "Medium" },
  { id: "high", label: "High" },
];

const TONE_MAP_OPTIONS: readonly { id: F1ToneMappingMode; label: string }[] = [
  { id: "aces_filmic", label: "ACES Filmic" },
  { id: "gt7", label: "GT7 Padrao" },
];

const BROADCAST_OPTIONS: readonly { id: F1BroadcastLookChoice; label: string }[] = [
  { id: "auto", label: "Auto (por Era)" },
  { id: "classic_2000s", label: "TV Anos 2000 (Quente)" },
  { id: "modern_clean", label: "Moderno Limpo" },
  { id: "off", label: "Desativado" },
];

const HUD_OPTIONS: readonly { id: HistoricalHudChoice; label: string; detail?: string }[] = [
  {
    id: "auto",
    label: "Auto (pela Era na Carreira)",
    detail: "Usa o tema historico da era no Modo Carreira e mantem o HUD padrao no Quick Race.",
  },
  ...HISTORICAL_HUD_THEME_OPTIONS.map((t) => ({
    id: t.id as HistoricalHudChoice,
    label: `${t.label} (${t.years})`,
    detail: t.description,
  })),
  {
    id: "off",
    label: "HUD Padrao (Desativar Historico)",
    detail: "Mantem sempre o layout selecionado acima.",
  },
];

export const F1GraphicsOverhaulCard: React.FC = () => {
  const env = useSettingsEnv();
  const s = useF1VisualSettings();
  const effectivePreset = resolveEffectiveF1Preset(env.settings.graphics.quality, s);
  const changed =
    s.presetOverride !== "follow_game" ||
    s.toneMapping !== "aces_filmic" ||
    !s.dynamicExposure ||
    s.broadcastLook !== "auto" ||
    !s.dynamicSpeedFov ||
    !s.enhancedSparks ||
    !s.lockupSmoke ||
    !s.enhancedWetSpray;

  return (
    <SettingsCard
      title="Visual F1 & Efeitos de Pista"
      description="ACES Filmic, exposicao dinamica, reflexos PMREM, color grading por era, faiscas, fumaca de travada e spray."
      extraReset={{ changed, reset: () => resetF1VisualSettings() }}
      resetWhat="Restaurar ajustes visuais F1"
    >
      {effectivePreset === "low" ? (
        <StatusBanner tone="info">
          Preset Low ativo: pos-processamento pesado, bloom e grading estao desligados automaticamente para manter 60 FPS estaveis.
        </StatusBanner>
      ) : null}

      <SettingRow
        label="Preset Visual F1"
        hint={`Escala sombras, PMREM, bloom e particulas. Tier efetivo agora: ${effectivePreset.toUpperCase()}.`}
      >
        <Segmented
          size="sm"
          options={PRESET_OPTIONS}
          value={s.presetOverride}
          onChange={(presetOverride) => updateF1VisualSettings({ presetOverride })}
        />
      </SettingRow>

      <SettingRow
        label="Tone Mapping"
        hint="ACES Filmic oferece contraste de transmissao; GT7 e o padrao original."
        disabled={effectivePreset === "low"}
      >
        <Segmented
          size="sm"
          options={TONE_MAP_OPTIONS}
          value={s.toneMapping}
          onChange={(toneMapping) => updateF1VisualSettings({ toneMapping })}
        />
      </SettingRow>

      <SettingRow
        label="Exposicao Dinamica Suave"
        hint="Adapta suavemente a exposicao entre sol baixo, nuvens e chuva."
        disabled={effectivePreset === "low"}
      >
        <Toggle
          checked={s.dynamicExposure}
          onChange={(dynamicExposure) => updateF1VisualSettings({ dynamicExposure })}
        />
      </SettingRow>

      <SettingRow
        label="Look de Transmissao por Era"
        hint="Tom quente estilo TV anos 2000 nas eras V10/V8 ou visual neutro na era moderna."
        disabled={effectivePreset === "low"}
      >
        <Select
          options={BROADCAST_OPTIONS}
          value={s.broadcastLook}
          onChange={(broadcastLook) => updateF1VisualSettings({ broadcastLook })}
        />
      </SettingRow>

      <SettingRow
        label="FOV Dinamico de Velocidade"
        hint="Aumenta sutilmente o campo de visao em alta velocidade (desativado em VR e 3 telas)."
        disabled={effectivePreset === "low"}
      >
        <Toggle
          checked={s.dynamicSpeedFov}
          onChange={(dynamicSpeedFov) => updateF1VisualSettings({ dynamicSpeedFov })}
        />
      </SettingRow>

      <SettingRow
        label="Faiscas do Assoalho"
        hint="Intensifica faiscas dos skid blocks em alta velocidade e compressao."
        disabled={effectivePreset === "low"}
      >
        <Toggle
          checked={s.enhancedSparks}
          onChange={(enhancedSparks) => updateF1VisualSettings({ enhancedSparks })}
        />
      </SettingRow>

      <SettingRow
        label="Fumaca de Travada (PressErr)"
        hint="Fumaca leve nas rodas dianteiras em travadas do jogador e micro-erros da IA."
        disabled={effectivePreset === "low"}
      >
        <Toggle
          checked={s.lockupSmoke}
          onChange={(lockupSmoke) => updateF1VisualSettings({ lockupSmoke })}
        />
      </SettingRow>

      <SettingRow
        label="Spray de Agua Visivel"
        hint="Plumas mais densas atras dos carros em pista molhada (respeita limite do preset)."
        disabled={effectivePreset === "low"}
      >
        <Toggle
          checked={s.enhancedWetSpray}
          onChange={(enhancedWetSpray) => updateF1VisualSettings({ enhancedWetSpray })}
        />
      </SettingRow>
    </SettingsCard>
  );
};

export const F1HistoricalHudCard: React.FC = () => {
  const s = useF1VisualSettings();
  return (
    <SettingsCard
      title="HUDs Historicos de F1"
      description="No Modo Carreira, Auto seleciona automaticamente o HUD da era ativa. Voce tambem pode fixar um tema manualmente."
      extraReset={{
        changed: s.hudTheme !== "auto",
        reset: () => updateF1VisualSettings({ hudTheme: "auto" }),
      }}
      resetWhat="Restaurar tema automatico"
    >
      <SettingRow label="Tema de HUD Historico" hint="Consome HudTelemetrySnapshot desacoplado da sessao.">
        <Select
          options={HUD_OPTIONS}
          value={s.hudTheme}
          onChange={(hudTheme) => updateF1VisualSettings({ hudTheme })}
        />
      </SettingRow>
    </SettingsCard>
  );
};

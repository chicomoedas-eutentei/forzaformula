/**
 * Lightweight reactive context published by `useF1CareerDrive` when a playable
 * F1 Career race (`/play?f1career=1`) is running, consumed by the historical HUD
 * overlay and era broadcast look controller.
 */
import { useSyncExternalStore } from "react";
import type { EraConfig } from "@/career/types";

export interface ActiveF1CareerHudContext {
  era: EraConfig;
  playerCode: string;
  playerName: string;
  teamName: string;
  teamColor: string;
  maxComponentWear: number;
  failedComponent: string | null;
}

let activeContext: ActiveF1CareerHudContext | null = null;
const listeners = new Set<() => void>();

export function setActiveF1CareerHudContext(ctx: ActiveF1CareerHudContext | null): void {
  activeContext = ctx;
  for (const l of listeners) l();
}

export function getActiveF1CareerHudContext(): ActiveF1CareerHudContext | null {
  return activeContext;
}

export function subscribeActiveF1CareerHudContext(listener: () => void): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

export function useActiveF1CareerHudContext(): ActiveF1CareerHudContext | null {
  return useSyncExternalStore(
    subscribeActiveF1CareerHudContext,
    getActiveF1CareerHudContext,
    () => null,
  );
}

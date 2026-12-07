'use client'

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { SteamSummaryResponse } from "../projects/steam/steamTypes";

const CACHE_DURATION_MS = 1000 * 60 * 60 * 24;

// Shared so concurrent callers (e.g. StrictMode double effects) make a single request.
let inFlightUpdate: Promise<void> | null = null;

type SteamStore = {
    summary: SteamSummaryResponse | null;
    timestamp: number;
    updateSummary: () => Promise<void>;
    /** Returns the cached summary, refreshing it first if missing or older than 24 hours. */
    getSummary: () => Promise<SteamSummaryResponse | null>;
};

export const useSteamStore = create<SteamStore>()(
    persist(
        (set, get) => ({
            summary: null,
            timestamp: 0,
            updateSummary: () => {
                inFlightUpdate ??= (async () => {
                    const res = await fetch("/api/steam");
                    if (!res.ok) throw new Error(`Steam summary request failed with ${res.status}`);
                    set({ summary: (await res.json()) as SteamSummaryResponse, timestamp: Date.now() });
                })().finally(() => {
                    inFlightUpdate = null;
                });
                return inFlightUpdate;
            },
            getSummary: async () => {
                const { summary, timestamp } = get();
                if (summary === null || Date.now() - timestamp > CACHE_DURATION_MS) {
                    await get().updateSummary();
                }
                return get().summary;
            },
        }),
        {
            name: 'SteamStore',
            // Bump when SteamSummaryResponse changes shape so stale cached data is discarded.
            version: 1,
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ summary: state.summary, timestamp: state.timestamp }),
            // Rehydrated manually after mount so server and first client render match.
            skipHydration: true,
        }
    ),
);

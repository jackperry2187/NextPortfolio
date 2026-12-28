'use client'

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { fetchLichessSummary } from "../projects/lichess/lichessSummary";
import type { LichessSummaryResponse } from "../projects/lichess/lichessTypes";

const CACHE_DURATION_MS = 1000 * 60 * 60 * 6;

// Shared so concurrent callers (e.g. StrictMode double effects) make a single request.
let inFlightUpdate: Promise<void> | null = null;

type LichessStore = {
    summary: LichessSummaryResponse | null;
    timestamp: number;
    updateSummary: () => Promise<void>;
    /** Returns the cached summary, refreshing it first if missing or older than 6 hours. */
    getSummary: () => Promise<LichessSummaryResponse | null>;
};

export const useLichessStore = create<LichessStore>()(
    persist(
        (set, get) => ({
            summary: null,
            timestamp: 0,
            updateSummary: () => {
                inFlightUpdate ??= (async () => {
                    let summary: LichessSummaryResponse;
                    try {
                        const res = await fetch("/api/lichess");
                        if (!res.ok) throw new Error(`Lichess summary request failed with ${res.status}`);
                        summary = (await res.json()) as LichessSummaryResponse;
                    } catch (error) {
                        // Lichess may throttle the server's shared cloud IP, so retry from the visitor's browser.
                        console.warn("Falling back to fetching Lichess data directly", error);
                        summary = await fetchLichessSummary();
                    }
                    set({ summary, timestamp: Date.now() });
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
            name: 'LichessStore',
            // Bump when LichessSummaryResponse changes shape so stale cached data is discarded.
            version: 2,
            migrate: () => ({ summary: null, timestamp: 0 }),
            storage: createJSONStorage(() => localStorage),
            partialize: (state) => ({ summary: state.summary, timestamp: state.timestamp }),
            // Rehydrated manually after mount so server and first client render match.
            skipHydration: true,
        }
    ),
);

'use client'

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import type { CurseforgeInfo, ModrinthResponse, ModStore } from "./modTypes";

// Every mod card requests stats on mount, so share one in-flight request between them.
let curseforgeUpdate: Promise<void> | null = null;

export const useModStore = create<ModStore>()(
    persist(
        (set, get) => ({
            modrinth: null,
            updateModrinth: async () => {
                const GentleReminders = await fetch(`https://api.modrinth.com/v2/project/BSVV3neR`, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                    }
                }).then((res) => res.json() as Promise<ModrinthResponse>);
            

                const Effigies = await fetch(`https://api.modrinth.com/v2/project/2seiKgF8`, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                    }
                }).then((res) => res.json() as Promise<ModrinthResponse>);

                const Epitheca = await fetch(`https://api.modrinth.com/v2/project/GQBNryV8`, {
                    method: 'GET',
                    headers: {
                        'Accept': 'application/json',
                    }
                }).then((res) => res.json() as Promise<ModrinthResponse>);

                set({ modrinth: {
                    GRDownloads: GentleReminders.downloads,
                    GRFollowers: GentleReminders.followers,
                    EfDownloads: Effigies.downloads,
                    EfFollowers: Effigies.followers,
                    EpDownloads: Epitheca.downloads,
                    EpFollowers: Epitheca.followers
                }, timestamp: Date.now() });
            },
            getModrinth: async () => {
                if (get().modrinth === null) await get().updateModrinth();
                return get().modrinth;
            },
            curseforge: null,
            updateCurseforge: () => {
                curseforgeUpdate ??= (async () => {
                    const res = await fetch(`/api/curseforge`, {
                        method: 'GET',
                        headers: {
                            'Accept': 'application/json',
                        }
                    });
                    if (!res.ok) throw new Error(`CurseForge stats request failed with ${res.status}`);

                    set({ curseforge: await res.json() as CurseforgeInfo, timestamp: Date.now() });
                })().finally(() => {
                    curseforgeUpdate = null;
                });
                return curseforgeUpdate;
            },
            getCurseforge: async () => {
                if (get().curseforge === null) await get().updateCurseforge();
                return get().curseforge;
            },
            timestamp: Date.now(),
        }),
        {
            name: 'ModStore',
            storage: createJSONStorage(() => localStorage),
            onRehydrateStorage: (_state) => {
                return (state) => {
                    if (state?.timestamp && Date.now() - state.timestamp > 1000 * 60 * 60 * 24) {
                        void state.updateModrinth();
                        void state.updateCurseforge();
                    }
                }
            }
        }
    ),
);
"use client";

import { useEffect, useMemo, useState } from "react";
import { WebLink } from "~/components/Link";
import { useSteamStore } from "../../state/steamState";
import { Stat } from "../modding/ModdingProjectsTotals";
import { SteamGameCard, SteamGameImage } from "./SteamGameCard";
import { formatCompletion, formatHours, formatSteamDate } from "./steamFormat";
import {
  completionPercent,
  STEAM_HIGH_COMPLETION_THRESHOLD,
  STEAM_PROFILE_URL,
  STEAM_USERNAME,
  type SteamGameSummary,
  type SteamSummaryResponse,
} from "./steamTypes";

type SortKey = "completion" | "hours" | "lastPlayed" | "name";
type FilterKey = "all" | "perfect" | "high" | "inProgress" | "notStarted";

const SORT_OPTIONS: { id: SortKey; label: string }[] = [
  { id: "completion", label: "Completion" },
  { id: "hours", label: "Hours Played" },
  { id: "lastPlayed", label: "Last Played" },
  { id: "name", label: "Name" },
];

const FILTER_OPTIONS: { id: FilterKey; label: string; matches: (game: SteamGameSummary) => boolean }[] = [
  { id: "all", label: "All", matches: () => true },
  { id: "perfect", label: "100%", matches: (game) => game.unlocked === game.total },
  {
    id: "high",
    label: `${STEAM_HIGH_COMPLETION_THRESHOLD}%+`,
    matches: (game) => completionPercent(game) >= STEAM_HIGH_COMPLETION_THRESHOLD,
  },
  {
    id: "inProgress",
    label: "In Progress",
    matches: (game) => game.unlocked > 0 && game.unlocked < game.total,
  },
  { id: "notStarted", label: "Not Started", matches: (game) => game.unlocked === 0 },
];

const byName = (a: SteamGameSummary, b: SteamGameSummary) => a.name.localeCompare(b.name);

const COMPARATORS: Record<SortKey, (a: SteamGameSummary, b: SteamGameSummary) => number> = {
  completion: (a, b) =>
    completionPercent(b) - completionPercent(a) || b.total - a.total || byName(a, b),
  hours: (a, b) => b.playtimeMinutes - a.playtimeMinutes || byName(a, b),
  lastPlayed: (a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0) || byName(a, b),
  name: byName,
};

const SteamTotals = ({ data }: Readonly<{ data: SteamSummaryResponse | null }>) => {
  const started = data?.games.filter((game) => game.unlocked > 0) ?? [];
  const averageCompletion =
    started.reduce((sum, game) => sum + completionPercent(game), 0) / (started.length || 1);
  const loading = "Loading";

  return (
    <div className="mx-3 mb-1 flex flex-wrap justify-center gap-x-10 gap-y-4 rounded-xl border-2 border-slate-500 bg-slate-800/40 p-4">
      <Stat
        label="Total Hours Played"
        value={data ? Math.round(data.totalPlaytimeMinutes / 60) : loading}
      />
      <Stat
        label="100% Completed Games"
        value={data ? data.games.filter((game) => game.unlocked === game.total).length : loading}
      />
      <Stat
        label="Avg. Completion"
        value={data ? `${averageCompletion.toFixed(1)}%` : loading}
      />
      <Stat
        label="Achievements Unlocked"
        value={data ? data.games.reduce((sum, game) => sum + game.unlocked, 0) : loading}
      />
    </div>
  );
};

const RecentlyPlayed = ({ games }: Readonly<{ games: SteamGameSummary[] }>) => {
  if (games.length === 0) return null;

  return (
    <section className="p-3">
      <h3 className="mb-3 text-2xl text-slate-100">Recently Played</h3>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {games.map((game) => (
          <div
            key={game.appid}
            className="flex flex-col gap-2 rounded-xl border-2 border-slate-500 bg-slate-800/40 p-3"
          >
            <SteamGameImage game={game} />
            <span className="truncate text-lg text-slate-100" title={game.name}>
              {game.name}
            </span>
            <div className="flex flex-col text-sm text-slate-400">
              {game.playtime2WeeksMinutes > 0 && (
                <span className="text-sky-300">
                  {formatHours(game.playtime2WeeksMinutes)} in the past 2 weeks
                </span>
              )}
              {game.lastPlayed && <span>Last played {formatSteamDate(game.lastPlayed)}</span>}
              {game.total > 0 && (
                <span>
                  {formatCompletion(completionPercent(game))} of achievements ({game.unlocked}/
                  {game.total})
                </span>
              )}
            </div>
          </div>
        ))}
      </div>
    </section>
  );
};

const controlClasses = (active: boolean) =>
  `rounded-full border px-3 py-1 text-sm transition-colors ${
    active
      ? "border-sky-400 text-sky-400"
      : "border-slate-500 text-slate-400 hover:border-slate-300 hover:text-slate-200"
  }`;

export const SteamCompletion = () => {
  const data = useSteamStore((state) => state.summary);
  const [error, setError] = useState<string | null>(null);
  const [sort, setSort] = useState<SortKey>("completion");
  const [filter, setFilter] = useState<FilterKey>("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!useSteamStore.persist.hasHydrated()) await useSteamStore.persist.rehydrate();
      try {
        await useSteamStore.getState().getSummary();
      } catch {
        // Keep showing previously cached data if the refresh fails.
        if (!cancelled && !useSteamStore.getState().summary) {
          setError("Couldn't load Steam data right now. Try again later.");
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const visibleGames = useMemo(() => {
    if (!data) return [];
    const matchesFilter = FILTER_OPTIONS.find((option) => option.id === filter)?.matches ?? (() => true);
    const query = search.trim().toLowerCase();
    return data.games
      .filter((game) => matchesFilter(game) && game.name.toLowerCase().includes(query))
      .sort(COMPARATORS[sort]);
  }, [data, filter, search, sort]);

  const intro = (
    <p className="px-3 pb-6 text-center text-sm text-slate-400">
      Achievement progress and playtime from Steam as{" "}
      <WebLink href={STEAM_PROFILE_URL}>{STEAM_USERNAME}</WebLink>.
      {data && ` Last updated ${new Date(data.fetchedAt).toLocaleString()}.`}
    </p>
  );

  if (error) {
    return (
      <>
        {intro}
        <div className="mx-3 rounded-xl border-2 border-red-400/60 bg-red-950/30 p-4 text-center text-red-200">
          {error}
        </div>
      </>
    );
  }

  return (
    <>
      {intro}
      <SteamTotals data={data} />
      {data && (
        <>
          <RecentlyPlayed games={data.recent} />

          <section className="p-3">
            <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
              <h3 className="text-2xl text-slate-100">
                Achievements{" "}
                <span className="text-base text-slate-400">
                  ({visibleGames.length} of {data.games.length} games)
                </span>
              </h3>
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="search"
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  placeholder="Search games"
                  aria-label="Search games"
                  className="rounded-full border border-slate-500 bg-slate-800 px-3 py-1 text-sm text-slate-200 placeholder:text-slate-500 focus:border-sky-400 focus:outline-none"
                />
                <label className="flex items-center gap-2 text-sm text-slate-400">
                  Sort by
                  <select
                    value={sort}
                    onChange={(event) => setSort(event.target.value as SortKey)}
                    className="rounded-full border border-slate-500 bg-slate-800 px-3 py-1 text-slate-200 focus:border-sky-400 focus:outline-none"
                  >
                    {SORT_OPTIONS.map((option) => (
                      <option key={option.id} value={option.id}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              </div>
            </div>
            <div className="mb-4 flex flex-wrap gap-2">
              {FILTER_OPTIONS.map((option) => (
                <button
                  key={option.id}
                  onClick={() => setFilter(option.id)}
                  aria-pressed={filter === option.id}
                  className={controlClasses(filter === option.id)}
                >
                  {option.label}
                </button>
              ))}
            </div>

            {visibleGames.length > 0 ? (
              <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2 xl:grid-cols-3">
                {visibleGames.map((game) => (
                  <SteamGameCard key={game.appid} game={game} steamId={data.steamId} />
                ))}
              </div>
            ) : (
              <p className="py-6 text-center text-slate-400">No games match these filters.</p>
            )}
          </section>
        </>
      )}
    </>
  );
};

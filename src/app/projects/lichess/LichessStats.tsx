"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { WebLink } from "~/components/Link";
import { useLichessStore } from "../../state/lichessState";
import { Stat } from "../modding/ModdingProjectsTotals";
import { LichessRatingChart, perfColour } from "./LichessRatingChart";
import {
  lichessGameUrl,
  LICHESS_PROFILE_URL,
  LICHESS_USERNAME,
  type LichessPerfSummary,
  type LichessSummaryResponse,
} from "./lichessTypes";

const dateFormatter = new Intl.DateTimeFormat("en-US", {
  year: "numeric",
  month: "short",
  day: "numeric",
});
const monthYearFormatter = new Intl.DateTimeFormat("en-US", { year: "numeric", month: "short" });

const formatHours = (seconds: number) =>
  Math.round(seconds / 3600).toLocaleString("en-US");

const formatPercent = (value: number) => `${value.toFixed(1)}%`;

const winRate = (wins: number, losses: number, draws: number) => {
  const total = wins + losses + draws;
  return total > 0 ? (wins / total) * 100 : 0;
};

const LichessTotals = ({ data }: Readonly<{ data: LichessSummaryResponse | null }>) => {
  const loading = "Loading";
  const games = data?.games;

  return (
    <div className="mx-3 mb-1 flex flex-wrap justify-center gap-x-10 gap-y-4 rounded-xl border-2 border-slate-500 bg-slate-800/40 p-4">
      <Stat label="Games Played" value={games ? games.all : loading} />
      <Stat label="Hours Played" value={data ? formatHours(data.playtimeSeconds) : loading} />
      <Stat
        label="Wins / Draws / Losses"
        value={
          games
            ? `${games.wins.toLocaleString()} / ${games.draws.toLocaleString()} / ${games.losses.toLocaleString()}`
            : loading
        }
      />
      <Stat
        label="Win Rate"
        value={games ? formatPercent(winRate(games.wins, games.losses, games.draws)) : loading}
      />
      <Stat
        label="Member Since"
        value={data ? monthYearFormatter.format(new Date(data.createdAt)) : loading}
      />
    </div>
  );
};

const ResultBar = ({
  wins,
  draws,
  losses,
}: Readonly<{ wins: number; draws: number; losses: number }>) => {
  const total = wins + draws + losses;
  if (total === 0) return null;
  const segments = [
    { label: "Wins", value: wins, className: "bg-emerald-400" },
    { label: "Draws", value: draws, className: "bg-slate-400" },
    { label: "Losses", value: losses, className: "bg-rose-400" },
  ];

  return (
    <div className="flex flex-col gap-1">
      <div className="flex h-2 w-full overflow-hidden rounded-full bg-slate-700">
        {segments.map((segment) => (
          <div
            key={segment.label}
            className={segment.className}
            style={{ width: `${(segment.value / total) * 100}%` }}
            title={`${segment.label}: ${segment.value.toLocaleString()}`}
          />
        ))}
      </div>
      <div className="flex justify-between text-xs text-slate-400">
        <span className="text-emerald-300">{wins.toLocaleString()} W</span>
        <span>{draws.toLocaleString()} D</span>
        <span className="text-rose-300">{losses.toLocaleString()} L</span>
      </div>
    </div>
  );
};

const DetailRow = ({ label, children }: Readonly<{ label: string; children: React.ReactNode }>) => (
  <div className="flex justify-between gap-3">
    <span className="text-slate-400">{label}</span>
    <span className="text-right text-slate-200">{children}</span>
  </div>
);

const PerfCard = ({ perf }: Readonly<{ perf: LichessPerfSummary }>) => {
  const hasResults = perf.wins !== null && perf.losses !== null && perf.draws !== null;

  return (
    <div
      className="flex flex-col gap-3 rounded-xl border-2 border-slate-500 bg-slate-800/40 p-4"
      style={{ borderTopColor: perfColour(perf.key) }}
    >
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-lg text-slate-100">{perf.name}</span>
          <span className="text-sm text-slate-400">
            {perf.games.toLocaleString()} rated games
          </span>
        </div>
        <div className="flex flex-col items-end">
          <span className="text-3xl text-sky-300">
            {perf.rating}
            {perf.provisional && (
              <span className="text-xl text-slate-400" title="Provisional rating">
                ?
              </span>
            )}
          </span>
          {perf.progress !== 0 && (
            <span
              className={`text-sm ${perf.progress > 0 ? "text-emerald-300" : "text-rose-300"}`}
              title="Rating change over recent games"
            >
              {perf.progress > 0 ? "▲" : "▼"} {Math.abs(perf.progress)}
            </span>
          )}
        </div>
      </div>

      {hasResults && <ResultBar wins={perf.wins!} draws={perf.draws!} losses={perf.losses!} />}

      <div className="flex flex-col gap-1 text-sm">
        {perf.peak && (
          <DetailRow label="Peak rating">
            {perf.peak.gameId ? (
              <Link
                href={lichessGameUrl(perf.peak.gameId)}
                className="underline underline-offset-4 hover:text-blue-400"
              >
                {perf.peak.rating}
              </Link>
            ) : (
              perf.peak.rating
            )}{" "}
            <span className="text-slate-400">({dateFormatter.format(new Date(perf.peak.at))})</span>
          </DetailRow>
        )}
        {perf.percentile !== null && (
          <DetailRow label="Better than">{formatPercent(perf.percentile)} of players</DetailRow>
        )}
        {hasResults && (
          <DetailRow label="Win rate">
            {formatPercent(winRate(perf.wins!, perf.losses!, perf.draws!))}
          </DetailRow>
        )}
        {perf.averageOpponent !== null && (
          <DetailRow label="Avg. opponent">{Math.round(perf.averageOpponent)}</DetailRow>
        )}
        {perf.playtimeSeconds !== null && (
          <DetailRow label="Time played">{formatHours(perf.playtimeSeconds)} hrs</DetailRow>
        )}
        {perf.longestWinStreak !== null && perf.longestWinStreak > 0 && (
          <DetailRow label="Longest win streak">{perf.longestWinStreak}</DetailRow>
        )}
        {perf.mostGamesInSession !== null && perf.mostGamesInSession > 0 && (
          <DetailRow label="Most games in a session">{perf.mostGamesInSession}</DetailRow>
        )}
      </div>
    </div>
  );
};

export const LichessStats = () => {
  const data = useLichessStore((state) => state.summary);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      if (!useLichessStore.persist.hasHydrated()) await useLichessStore.persist.rehydrate();
      try {
        await useLichessStore.getState().getSummary();
      } catch {
        // Keep showing previously cached data if the refresh fails.
        if (!cancelled && !useLichessStore.getState().summary) {
          setError("Couldn't load Lichess data right now. Try again later.");
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, []);

  const intro = (
    <p className="px-3 pb-6 text-center text-sm text-slate-400">
      Ratings and game stats from Lichess as{" "}
      <WebLink href={LICHESS_PROFILE_URL}>{LICHESS_USERNAME}</WebLink>.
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
      <LichessTotals data={data} />
      {data && (
        <>
          <section className="p-3">
            <h3 className="mb-3 text-2xl text-slate-100">Ratings</h3>
            <div className="grid grid-cols-1 items-start gap-5 md:grid-cols-2">
              {data.perfs.map((perf) => (
                <PerfCard key={perf.key} perf={perf} />
              ))}
            </div>
          </section>
          <LichessRatingChart perfs={data.perfs} now={data.fetchedAt} />
        </>
      )}
    </>
  );
};

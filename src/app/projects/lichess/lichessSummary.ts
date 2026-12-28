import type {
  LichessPerfSummary,
  LichessRatingMilestone,
  LichessRatingPoint,
  LichessSummaryResponse,
} from "~/app/projects/lichess/lichessTypes";
import { LICHESS_USERNAME } from "~/app/projects/lichess/lichessTypes";

// Shared by the /api/lichess route and the browser fallback (the Lichess API allows CORS).

const API_BASE = "https://lichess.org";

/** Time controls shown on the page, in display order. Others (e.g. rapid, puzzles) are omitted. */
const PERF_NAMES: Record<string, string> = {
  bullet: "Bullet",
  blitz: "Blitz",
};
const PERF_ORDER = Object.keys(PERF_NAMES);

export class LichessApiError extends Error {}

interface UserPerf {
  games?: number;
  rating?: number;
  prog?: number;
  prov?: boolean;
}

interface LichessUser {
  username: string;
  createdAt: number;
  seenAt?: number;
  perfs?: Record<string, UserPerf>;
  playTime?: { total?: number };
  count?: { all?: number; rated?: number; win?: number; loss?: number; draw?: number };
}

interface StreakEntry {
  v?: number;
}

interface PerfStats {
  percentile?: number;
  stat?: {
    highest?: { int?: number; at?: string; gameId?: string };
    count?: {
      win?: number;
      loss?: number;
      draw?: number;
      seconds?: number;
      opAvg?: number;
    };
    resultStreak?: { win?: { max?: StreakEntry } };
    playStreak?: { nb?: { max?: StreakEntry } };
  };
}

/** [year, zero-based month, day, rating] */
type RatingHistoryPoint = [number, number, number, number];

const lichessFetch = async <T>(path: string, init: RequestInit): Promise<T | null> => {
  const headers = new Headers(init.headers);
  headers.set("Accept", "application/json");
  const res = await fetch(new URL(path, API_BASE), { ...init, headers });
  if (res.status === 404) return null;
  if (!res.ok) throw new LichessApiError(`Lichess API ${path} responded with ${res.status}`);
  return (await res.json()) as T;
};

const normalizePerfName = (name: string) => name.toLowerCase().replace(/[^a-z0-9]/g, "");

const toMilestone = (
  entry: { int?: number; at?: string; gameId?: string } | undefined,
): LichessRatingMilestone | null => {
  const at = entry?.at ? Date.parse(entry.at) : NaN;
  if (entry?.int === undefined || Number.isNaN(at)) return null;
  return { rating: entry.int, at, gameId: entry.gameId ?? null };
};

const perfOrder = (key: string) => PERF_ORDER.indexOf(key);

export const fetchLichessSummary = async (
  init: RequestInit = {},
): Promise<LichessSummaryResponse> => {
  const user = await lichessFetch<LichessUser>(`/api/user/${LICHESS_USERNAME}`, init);
  if (!user) throw new LichessApiError(`Lichess user ${LICHESS_USERNAME} not found`);

  const playedPerfs = Object.entries(user.perfs ?? {})
    .filter(
      ([key, perf]) => key in PERF_NAMES && (perf.games ?? 0) > 0 && perf.rating !== undefined,
    )
    .sort(([a], [b]) => perfOrder(a) - perfOrder(b));

  // Lichess asks API clients to make one request at a time, so these are deliberately sequential.
  const history = await lichessFetch<{ name: string; points: RatingHistoryPoint[] }[]>(
    `/api/user/${LICHESS_USERNAME}/rating-history`,
    init,
  ).catch(() => null);
  const historyByPerf = new Map(
    (history ?? []).map(({ name, points }) => [
      normalizePerfName(name),
      points.map(
        ([year, month, day, rating]): LichessRatingPoint => ({
          date: Date.UTC(year, month, day),
          rating,
        }),
      ),
    ]),
  );

  const perfs: LichessPerfSummary[] = [];
  for (const [key, perf] of playedPerfs) {
    const stats = await lichessFetch<PerfStats>(
      `/api/user/${LICHESS_USERNAME}/perf/${key}`,
      init,
    ).catch(
      // Missing detail shouldn't take down the whole page.
      () => null,
    );
    const count = stats?.stat?.count;

    perfs.push({
      key,
      name: PERF_NAMES[key]!,
      rating: perf.rating!,
      progress: perf.prog ?? 0,
      provisional: perf.prov ?? false,
      games: perf.games ?? 0,
      peak: toMilestone(stats?.stat?.highest),
      wins: count?.win ?? null,
      losses: count?.loss ?? null,
      draws: count?.draw ?? null,
      playtimeSeconds: count?.seconds ?? null,
      averageOpponent: count?.opAvg ?? null,
      percentile: perf.prov ? null : (stats?.percentile ?? null),
      longestWinStreak: stats?.stat?.resultStreak?.win?.max?.v ?? null,
      mostGamesInSession: stats?.stat?.playStreak?.nb?.max?.v ?? null,
      history: historyByPerf.get(normalizePerfName(key)) ?? [],
    });
  }

  return {
    username: user.username,
    createdAt: user.createdAt,
    seenAt: user.seenAt ?? null,
    playtimeSeconds: user.playTime?.total ?? 0,
    games: {
      all: user.count?.all ?? 0,
      rated: user.count?.rated ?? 0,
      wins: user.count?.win ?? 0,
      losses: user.count?.loss ?? 0,
      draws: user.count?.draw ?? 0,
    },
    perfs,
    fetchedAt: Date.now(),
  };
};

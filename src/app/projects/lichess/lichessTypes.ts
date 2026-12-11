export const LICHESS_USERNAME = "turbadux";
export const LICHESS_PROFILE_URL = `https://lichess.org/@/${LICHESS_USERNAME}`;

export const lichessGameUrl = (gameId: string) => `https://lichess.org/${gameId}`;

export interface LichessRatingPoint {
  /** Unix milliseconds (UTC midnight of the day the rating was recorded). */
  date: number;
  rating: number;
}

export interface LichessRatingMilestone {
  rating: number;
  /** Unix milliseconds. */
  at: number;
  gameId: string | null;
}

export interface LichessPerfSummary {
  /** Lichess perf key, e.g. "blitz". */
  key: string;
  name: string;
  rating: number;
  /** Rating change over the last ~12 games. */
  progress: number;
  /** Lichess marks ratings with high deviation as provisional ("?"). */
  provisional: boolean;
  games: number;
  /** Null when Lichess's detailed stats couldn't be loaded. */
  peak: LichessRatingMilestone | null;
  wins: number | null;
  losses: number | null;
  draws: number | null;
  playtimeSeconds: number | null;
  averageOpponent: number | null;
  /** Percentage of players this rating is better than, when Lichess ranks it. */
  percentile: number | null;
  longestWinStreak: number | null;
  /** Most games played in a single session. */
  mostGamesInSession: number | null;
  history: LichessRatingPoint[];
}

export interface LichessSummaryResponse {
  username: string;
  /** Unix milliseconds. */
  createdAt: number;
  /** Unix milliseconds. */
  seenAt: number | null;
  playtimeSeconds: number;
  games: { all: number; rated: number; wins: number; losses: number; draws: number };
  perfs: LichessPerfSummary[];
  fetchedAt: number;
}

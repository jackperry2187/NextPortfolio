export interface SteamGameSummary {
  appid: number;
  name: string;
  /** Store header image, null if Steam didn't return one. */
  headerUrl: string | null;
  iconUrl: string | null;
  playtimeMinutes: number;
  playtime2WeeksMinutes: number;
  /** Unix seconds, null if Steam has no record. */
  lastPlayed: number | null;
  unlocked: number;
  total: number;
}

export interface SteamSummaryResponse {
  steamId: string;
  totalPlaytimeMinutes: number;
  /** Played games that have achievements. */
  games: SteamGameSummary[];
  /** Most recently played games, including ones without achievements. */
  recent: SteamGameSummary[];
  fetchedAt: number;
}

export interface SteamAchievement {
  apiName: string;
  name: string;
  description: string;
  iconUrl: string | null;
  hidden: boolean;
  unlocked: boolean;
  /** Unix seconds, null when locked or Steam didn't record a time. */
  unlockTime: number | null;
  /** Percentage of all players who have unlocked it. */
  rarity: number | null;
}

export interface SteamAchievementsResponse {
  appid: number;
  achievements: SteamAchievement[];
}

export const STEAM_HIGH_COMPLETION_THRESHOLD = 80;
export const STEAM_USERNAME = "jackperry2187";
export const STEAM_PROFILE_URL = `https://steamcommunity.com/id/${STEAM_USERNAME}`;

export const completionPercent = (game: Pick<SteamGameSummary, "unlocked" | "total">) =>
  game.total > 0 ? (game.unlocked / game.total) * 100 : 0;

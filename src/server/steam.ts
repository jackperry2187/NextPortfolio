import { env } from "~/env";
import type {
  SteamAchievement,
  SteamAchievementsResponse,
  SteamGameSummary,
  SteamSummaryResponse,
} from "~/app/projects/steam/steamTypes";

export const STEAM_ID = "76561198078211455";
const API_BASE = "https://api.steampowered.com";

const DAY_SECONDS = 60 * 60 * 24;
const PLAYER_DATA_REVALIDATE = DAY_SECONDS;
const SCHEMA_REVALIDATE = DAY_SECONDS * 7;
const RECENT_GAMES_COUNT = 4;
const REQUEST_CONCURRENCY = 8;

export class SteamConfigError extends Error {}
export class SteamApiError extends Error {}

interface OwnedGame {
  appid: number;
  name?: string;
  playtime_forever?: number;
  playtime_2weeks?: number;
  img_icon_url?: string;
  has_community_visible_stats?: boolean;
  rtime_last_played?: number;
}

interface PlayerAchievement {
  apiname: string;
  achieved: number;
  unlocktime: number;
  name?: string;
  description?: string;
}

interface SchemaAchievement {
  name: string;
  displayName?: string;
  description?: string;
  hidden?: number;
  icon?: string;
  icongray?: string;
}

const getApiKey = () => {
  if (!env.steam_api_key) throw new SteamConfigError("steam_api_key is not configured");
  return env.steam_api_key;
};

/** Returns null for 4xx responses (e.g. "Requested app has no stats"), throws on other failures. */
const steamFetch = async <T>(
  path: string,
  params: Record<string, string | number>,
  revalidate: number,
): Promise<T | null> => {
  const url = new URL(path, API_BASE);
  for (const [key, value] of Object.entries(params)) url.searchParams.set(key, String(value));

  const res = await fetch(url, { headers: { Accept: "application/json" }, next: { revalidate } });
  if (res.status >= 400 && res.status < 500 && res.status !== 429) return null;
  if (!res.ok) throw new SteamApiError(`Steam API ${path} responded with ${res.status}`);
  return (await res.json()) as T;
};

const mapWithConcurrency = async <T, R>(
  items: T[],
  limit: number,
  fn: (item: T) => Promise<R>,
): Promise<R[]> => {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const index = next++;
      results[index] = await fn(items[index]!);
    }
  };
  await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker));
  return results;
};

const iconUrlFor = (game: OwnedGame) =>
  game.img_icon_url
    ? `https://shared.fastly.steamstatic.com/community_assets/images/apps/${game.appid}/${game.img_icon_url}.jpg`
    : null;

const STORE_ITEMS_BATCH_SIZE = 100;
const STORE_ITEM_SUCCESS = 1;
const STORE_APP_TYPE_GAME = 0;

interface StoreInfo {
  type: number | null;
  headerUrl: string | null;
}

/**
 * Looks up store type (game vs software etc.) and header image. Newer apps use hashed asset paths,
 * so header URLs have to come from the store API. Delisted apps are omitted from the result.
 */
const getStoreInfo = async (appids: number[]): Promise<Map<number, StoreInfo>> => {
  const info = new Map<number, StoreInfo>();
  for (let start = 0; start < appids.length; start += STORE_ITEMS_BATCH_SIZE) {
    const ids = appids.slice(start, start + STORE_ITEMS_BATCH_SIZE).map((appid) => ({ appid }));
    const data = await steamFetch<{
      response?: {
        store_items?: {
          appid?: number;
          success?: number;
          type?: number;
          assets?: { asset_url_format?: string; header?: string };
        }[];
      };
    }>(
      "/IStoreBrowseService/GetItems/v1/",
      {
        input_json: JSON.stringify({
          ids,
          context: { language: "english", country_code: "US" },
          data_request: { include_assets: true },
        }),
      },
      SCHEMA_REVALIDATE,
    );
    for (const item of data?.response?.store_items ?? []) {
      if (!item.appid || item.success !== STORE_ITEM_SUCCESS) continue;
      const format = item.assets?.asset_url_format;
      const header = item.assets?.header;
      info.set(item.appid, {
        type: item.type ?? null,
        headerUrl:
          format && header
            ? `https://shared.fastly.steamstatic.com/store_item_assets/${format.replace("${FILENAME}", header)}`
            : null,
      });
    }
  }
  return info;
};

/** Excludes apps the store identifies as non-games (e.g. software like Wallpaper Engine). */
const isGame = (info: StoreInfo | undefined) =>
  (info?.type ?? STORE_APP_TYPE_GAME) === STORE_APP_TYPE_GAME;

const getOwnedGames = async (): Promise<OwnedGame[]> => {
  const data = await steamFetch<{ response?: { games?: OwnedGame[] } }>(
    "/IPlayerService/GetOwnedGames/v1/",
    {
      key: getApiKey(),
      steamid: STEAM_ID,
      include_appinfo: 1,
      include_played_free_games: 1,
    },
    PLAYER_DATA_REVALIDATE,
  );
  if (!data) throw new SteamApiError("Steam rejected the owned games request");
  return data.response?.games ?? [];
};

const getPlayerAchievements = async (appid: number): Promise<PlayerAchievement[] | null> => {
  const data = await steamFetch<{
    playerstats?: { success?: boolean; achievements?: PlayerAchievement[] };
  }>(
    "/ISteamUserStats/GetPlayerAchievements/v1/",
    { key: getApiKey(), steamid: STEAM_ID, appid, l: "english" },
    PLAYER_DATA_REVALIDATE,
  );
  if (!data?.playerstats?.success) return null;
  return data.playerstats.achievements ?? [];
};

const getSchemaAchievements = async (appid: number): Promise<SchemaAchievement[]> => {
  const data = await steamFetch<{
    game?: { availableGameStats?: { achievements?: SchemaAchievement[] } };
  }>(
    "/ISteamUserStats/GetSchemaForGame/v2/",
    { key: getApiKey(), appid, l: "english" },
    SCHEMA_REVALIDATE,
  );
  return data?.game?.availableGameStats?.achievements ?? [];
};

const getGlobalPercentages = async (appid: number): Promise<Map<string, number>> => {
  const data = await steamFetch<{
    achievementpercentages?: { achievements?: { name: string; percent: number | string }[] };
  }>(
    "/ISteamUserStats/GetGlobalAchievementPercentagesForApp/v2/",
    { gameid: appid },
    PLAYER_DATA_REVALIDATE,
  );
  const percentages = new Map<string, number>();
  for (const { name, percent } of data?.achievementpercentages?.achievements ?? []) {
    const value = Number(percent);
    if (Number.isFinite(value)) percentages.set(name, value);
  }
  return percentages;
};

const toSummary = (
  game: OwnedGame,
  achievements: PlayerAchievement[] | null,
  headerUrl: string | null,
): SteamGameSummary => ({
  appid: game.appid,
  name: game.name ?? `App ${game.appid}`,
  headerUrl,
  iconUrl: iconUrlFor(game),
  playtimeMinutes: game.playtime_forever ?? 0,
  playtime2WeeksMinutes: game.playtime_2weeks ?? 0,
  lastPlayed: (game.rtime_last_played ?? 0) > 0 ? game.rtime_last_played! : null,
  unlocked: achievements?.filter((a) => a.achieved === 1).length ?? 0,
  total: achievements?.length ?? 0,
});

export const getSteamSummary = async (): Promise<SteamSummaryResponse> => {
  const owned = await getOwnedGames();
  // If the store lookup fails, fall back to showing everything rather than nothing.
  const storeInfo = await getStoreInfo(owned.map((game) => game.appid)).catch(
    () => new Map<number, StoreInfo>(),
  );
  const ownedGames = owned.filter((game) => isGame(storeInfo.get(game.appid)));

  const withStats = ownedGames.filter((game) => game.has_community_visible_stats);
  const achievementsByApp = new Map(
    await mapWithConcurrency(withStats, REQUEST_CONCURRENCY, async (game) => {
      try {
        return [game.appid, await getPlayerAchievements(game.appid)] as const;
      } catch {
        // One failing game shouldn't take down the whole page.
        return [game.appid, null] as const;
      }
    }),
  );

  const summaries = ownedGames.map((game) =>
    toSummary(
      game,
      achievementsByApp.get(game.appid) ?? null,
      storeInfo.get(game.appid)?.headerUrl ?? null,
    ),
  );

  return {
    steamId: STEAM_ID,
    totalPlaytimeMinutes: summaries.reduce((sum, game) => sum + game.playtimeMinutes, 0),
    games: summaries.filter(
      (game) => game.total > 0 && (game.playtimeMinutes > 0 || game.unlocked > 0),
    ),
    recent: summaries
      .filter((game) => game.lastPlayed !== null)
      .sort((a, b) => (b.lastPlayed ?? 0) - (a.lastPlayed ?? 0))
      .slice(0, RECENT_GAMES_COUNT),
    fetchedAt: Date.now(),
  };
};

/** Returns null if the app isn't an owned game with achievements. */
export const getSteamAchievements = async (
  appid: number,
): Promise<SteamAchievementsResponse | null> => {
  const owned = await getOwnedGames();
  if (!owned.some((game) => game.appid === appid && game.has_community_visible_stats)) return null;

  const [playerAchievements, schema, percentages] = await Promise.all([
    getPlayerAchievements(appid),
    getSchemaAchievements(appid).catch(() => []),
    getGlobalPercentages(appid).catch(() => new Map<string, number>()),
  ]);
  if (!playerAchievements?.length) return null;

  const schemaByName = new Map(schema.map((entry) => [entry.name, entry]));

  const achievements: SteamAchievement[] = playerAchievements.map((player) => {
    const info = schemaByName.get(player.apiname);
    const unlocked = player.achieved === 1;
    return {
      apiName: player.apiname,
      name: info?.displayName ?? player.name ?? player.apiname,
      description: info?.description ?? player.description ?? "",
      iconUrl: (unlocked ? info?.icon : info?.icongray) ?? info?.icon ?? null,
      hidden: info?.hidden === 1,
      unlocked,
      unlockTime: unlocked && player.unlocktime > 0 ? player.unlocktime : null,
      rarity: percentages.get(player.apiname) ?? null,
    };
  });

  // Most recently unlocked first, then locked achievements from most to least common.
  achievements.sort((a, b) => {
    if (a.unlocked !== b.unlocked) return a.unlocked ? -1 : 1;
    if (a.unlocked) return (b.unlockTime ?? 0) - (a.unlockTime ?? 0);
    return (b.rarity ?? -1) - (a.rarity ?? -1);
  });

  return { appid, achievements };
};

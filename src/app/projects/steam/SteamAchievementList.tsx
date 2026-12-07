"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import { formatSteamDate } from "./steamFormat";
import type { SteamAchievementsResponse } from "./steamTypes";

// Shared across cards so re-expanding a game doesn't refetch.
const achievementRequests = new Map<number, Promise<SteamAchievementsResponse>>();

const loadAchievements = (appid: number) => {
  let request = achievementRequests.get(appid);
  if (!request) {
    request = fetch(`/api/steam/${appid}`).then(async (res) => {
      if (!res.ok) throw new Error(`Request failed with ${res.status}`);
      return (await res.json()) as SteamAchievementsResponse;
    });
    request.catch(() => achievementRequests.delete(appid));
    achievementRequests.set(appid, request);
  }
  return request;
};

export const SteamAchievementList = ({ appid }: Readonly<{ appid: number }>) => {
  const [data, setData] = useState<SteamAchievementsResponse | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    loadAchievements(appid)
      .then((result) => !cancelled && setData(result))
      .catch(() => !cancelled && setFailed(true));
    return () => {
      cancelled = true;
    };
  }, [appid]);

  if (failed) return <p className="p-2 text-center text-sm text-red-300">Couldn&apos;t load achievements.</p>;
  if (!data) return <p className="p-2 text-center text-sm text-slate-400">Loading achievements...</p>;

  return (
    <ul className="flex max-h-96 flex-col gap-2 overflow-y-auto p-2 pr-3 [color-scheme:dark]">
      {data.achievements.map((achievement) => (
        <li
          key={achievement.apiName}
          className={`flex items-center gap-3 rounded-lg border border-slate-600 p-2 ${achievement.unlocked ? "bg-slate-700/40" : "opacity-60"}`}
        >
          {achievement.iconUrl ? (
            <Image
              src={achievement.iconUrl}
              alt=""
              width={40}
              height={40}
              unoptimized
              className="h-10 w-10 shrink-0 rounded"
            />
          ) : (
            <div className="h-10 w-10 shrink-0 rounded bg-slate-700" />
          )}
          <div className="flex min-w-0 flex-1 flex-col">
            <span className="text-sm font-semibold text-slate-100">{achievement.name}</span>
            <span className="text-xs text-slate-400">
              {achievement.description || (achievement.hidden ? "Hidden achievement" : "")}
            </span>
            <span className="text-xs text-slate-400">
              {achievement.unlocked
                ? achievement.unlockTime
                  ? `Unlocked ${formatSteamDate(achievement.unlockTime)}`
                  : "Unlocked"
                : "Locked"}
              {achievement.rarity !== null && ` · ${achievement.rarity.toFixed(1)}% of players`}
            </span>
          </div>
        </li>
      ))}
    </ul>
  );
};

"use client";

import Image from "next/image";
import Link from "next/link";
import { useState } from "react";
import { Expander } from "~/components/Expander";
import { SteamAchievementList } from "./SteamAchievementList";
import { formatCompletion, formatHours, formatSteamDate, steamHeaderImageUrl } from "./steamFormat";
import {
  completionPercent,
  STEAM_HIGH_COMPLETION_THRESHOLD,
  type SteamGameSummary,
} from "./steamTypes";

type CompletionTier = "perfect" | "high" | "normal";

const completionTier = (game: SteamGameSummary): CompletionTier => {
  if (game.total > 0 && game.unlocked === game.total) return "perfect";
  if (completionPercent(game) >= STEAM_HIGH_COMPLETION_THRESHOLD) return "high";
  return "normal";
};

const TIER_STYLES: Record<CompletionTier, { card: string; bar: string; text: string }> = {
  perfect: {
    card: "border-amber-400 bg-amber-400/10 shadow-[0_0_12px_rgba(251,191,36,0.25)]",
    bar: "bg-amber-400",
    text: "text-amber-300",
  },
  high: { card: "border-sky-400 bg-sky-400/5", bar: "bg-sky-400", text: "text-sky-300" },
  normal: { card: "border-slate-500 bg-slate-800/40", bar: "bg-slate-400", text: "text-slate-300" },
};

export const SteamGameImage = ({
  game,
  className,
}: Readonly<{
  game: Pick<SteamGameSummary, "appid" | "headerUrl" | "iconUrl">;
  className?: string;
}>) => {
  const sources = [game.headerUrl ?? steamHeaderImageUrl(game.appid), game.iconUrl].filter(
    (src): src is string => !!src,
  );
  const [sourceIndex, setSourceIndex] = useState(0);
  const src = sources[sourceIndex];

  if (!src) return null;

  const isIcon = src === game.iconUrl;
  return (
    <Image
      src={src}
      alt=""
      width={460}
      height={215}
      unoptimized
      onError={() => setSourceIndex((index) => index + 1)}
      className={`${isIcon ? "object-contain p-6" : "object-cover"} aspect-[460/215] w-full rounded-lg bg-slate-900 ${className ?? ""}`}
    />
  );
};

export const SteamGameCard = ({
  game,
  steamId,
}: Readonly<{ game: SteamGameSummary; steamId: string }>) => {
  const tier = completionTier(game);
  const styles = TIER_STYLES[tier];
  const percent = completionPercent(game);

  return (
    <div className={`flex flex-col gap-3 rounded-xl border-2 p-4 ${styles.card}`}>
      <SteamGameImage game={game} />
      <div className="flex items-start justify-between gap-3">
        <Link
          href={`https://steamcommunity.com/profiles/${steamId}/stats/${game.appid}/achievements`}
          target="_blank"
          className="text-xl text-slate-100 hover:text-sky-400"
        >
          {game.name}
        </Link>
        {tier !== "normal" && (
          <span
            className={`shrink-0 rounded-full border px-2 py-0.5 text-xs font-semibold uppercase tracking-wide ${styles.text} border-current`}
          >
            {tier === "perfect" ? "100% Complete" : `${STEAM_HIGH_COMPLETION_THRESHOLD}%+`}
          </span>
        )}
      </div>

      <div className="flex flex-col gap-1">
        <div className="flex justify-between text-sm">
          <span className={styles.text}>{formatCompletion(percent)}</span>
          <span className="text-slate-400">
            {game.unlocked} / {game.total} achievements
          </span>
        </div>
        <div className="h-2 w-full overflow-hidden rounded-full bg-slate-700">
          <div className={`h-full rounded-full ${styles.bar}`} style={{ width: `${percent}%` }} />
        </div>
      </div>

      <div className="flex justify-between text-sm text-slate-400">
        <span>{formatHours(game.playtimeMinutes)} played</span>
        {game.lastPlayed && <span>Last played {formatSteamDate(game.lastPlayed)}</span>}
      </div>

      <Expander header="Achievements" startsOpen={false}>
        <SteamAchievementList appid={game.appid} />
      </Expander>
    </div>
  );
};

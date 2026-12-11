'use client';

import Image from "next/image";
import { useMemo, useState } from "react";
import { Card, CardBody, CardTitle } from "~/components/Card";
import CaretDown from "~/components/icons/CaretDown";
import { WebLink } from "~/components/Link";
import { formatDate, Stat } from "../shared";
import {
    OCHM_CHANNEL_HANDLE,
    OCHM_CHANNEL_URL,
    OCHM_STATS_AS_OF,
    ochmVideosData,
    type OCHMVideoData,
} from "./ochmVideosData";

type SortKey = "date" | "views";
type SortDirection = "desc" | "asc";

const SORT_OPTIONS: { key: SortKey; label: string; directions: Record<SortDirection, string> }[] = [
    { key: "date", label: "Upload Date", directions: { desc: "Newest first", asc: "Oldest first" } },
    { key: "views", label: "Views", directions: { desc: "Highest first", asc: "Lowest first" } },
];

// Kept here rather than in ochmVideosData.ts because that file is generated.
const FEATURED_VIDEO_ID = "ExXpEPuD1TY";
const FEATURED_VIDEO_DESCRIPTION =
    "Although this isn't the most viewed or best game I've played, it has everything I care about: wonderful narration from my friends and colleagues Victor and Sparky, kind words sending me off to better places, a showcase of my intricate thinking in high-pressure situations (referred to as \"4D chess and checkmate\" by Sparky), playing an uncommon and extremely fun deck, and least importantly, me actually winning.";

const featuredVideo = ochmVideosData.find((video) => video.id === FEATURED_VIDEO_ID);
const listedVideos = ochmVideosData.filter((video) => video.id !== FEATURED_VIDEO_ID);

const totals = ochmVideosData.reduce(
    (acc, video) => ({
        views: acc.views + (video.stats?.views ?? 0),
        likes: acc.likes + (video.stats?.likes ?? 0),
        watchHours: acc.watchHours + (video.stats?.watchHours ?? 0),
        runtimeSeconds: acc.runtimeSeconds + video.durationSeconds,
    }),
    { views: 0, likes: 0, watchHours: 0, runtimeSeconds: 0 }
);

const missingStatsCount = ochmVideosData.filter((video) => !video.stats).length;

const formatRuntime = (totalSeconds: number) => {
    const totalMinutes = Math.round(totalSeconds / 60);
    return `${Math.floor(totalMinutes / 60)}h ${totalMinutes % 60}m`;
};

const sortVideos = (key: SortKey, direction: SortDirection) => {
    // The data file is already newest-first, so date sorting only needs to reverse it.
    if (key === "date") {
        return direction === "desc" ? listedVideos : [...listedVideos].reverse();
    }

    // Videos without stats always sink to the bottom, whichever direction is chosen.
    return [...listedVideos].sort((a, b) => {
        if (!a.stats || !b.stats) return (a.stats ? 0 : 1) - (b.stats ? 0 : 1);
        return direction === "desc" ? b.stats.views - a.stats.views : a.stats.views - b.stats.views;
    });
};

const SortControl = (
    {
        sortKey,
        direction,
        onChange,
    }: Readonly<{
        sortKey: SortKey;
        direction: SortDirection;
        onChange: (key: SortKey, direction: SortDirection) => void;
    }>
) => {
    return (
        <div className="flex flex-wrap items-center justify-center gap-3">
            <span className="text-xs uppercase tracking-wide text-slate-400">Sort by</span>
            <div
                role="group"
                aria-label="Sort appearances"
                className="inline-flex overflow-hidden rounded-lg border-2 border-slate-500"
            >
                {SORT_OPTIONS.map((option) => {
                    const active = option.key === sortKey;
                    const nextDirection: SortDirection = active && direction === "desc" ? "asc" : "desc";

                    return (
                        <button
                            key={option.key}
                            type="button"
                            aria-pressed={active}
                            title={`Sort by ${option.label.toLowerCase()}, ${option.directions[nextDirection].toLowerCase()}`}
                            onClick={() => onChange(option.key, nextDirection)}
                            className={`flex items-center gap-2 px-4 py-2 text-sm transition-colors focus:outline-none focus-visible:ring-2 focus-visible:ring-sky-400
                                ${active
                                    ? "bg-slate-700 text-sky-400"
                                    : "text-slate-300 hover:bg-slate-700/60 hover:text-slate-100"
                                }
                            `}
                        >
                            <span className="font-semibold">{option.label}</span>
                            {active && (
                                <>
                                    <span className="text-xs text-slate-400">{option.directions[direction]}</span>
                                    <span className={`transition-transform ${direction === "asc" ? "rotate-180" : ""}`}>
                                        <CaretDown />
                                    </span>
                                </>
                            )}
                        </button>
                    );
                })}
            </div>
        </div>
    );
}

const OCHMCard = (
    {
        video,
    }: Readonly<{
        video: OCHMVideoData;
    }>
) => {
    return (
        <Card backgroundImage={video.thumbnail}>
            <CardTitle>
                <h3 className="text-2xl">
                    <WebLink href={video.url}>{video.title}</WebLink>
                </h3>
            </CardTitle>
            <CardBody>
                <p className="text-center text-sm text-slate-400">
                    {video.duration} · Uploaded {formatDate(video.uploadedAt)}
                </p>
                {video.stats ? (
                    <div className="flex flex-wrap justify-center gap-x-5 gap-y-3 pt-4">
                        <Stat label="Views" value={video.stats.views} />
                        <Stat label="Likes" value={video.stats.likes} />
                    </div>
                ) : (
                    <p className="pt-4 text-center text-sm italic text-slate-500">Stats unavailable</p>
                )}
            </CardBody>
        </Card>
    );
}

const FeaturedVideo = (
    {
        video,
    }: Readonly<{
        video: OCHMVideoData;
    }>
) => {
    return (
        <section
            className="flex flex-col gap-4 rounded-xl border-2 border-purple-400 bg-purple-400/10 p-4 shadow-[0_0_12px_rgba(192,132,252,0.25)]"
        >
            <h3 className="text-2xl text-purple-300">Featured Video</h3>
            <div className="flex flex-col gap-5 md:flex-row">
                <a
                    href={video.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="relative aspect-video w-full shrink-0 overflow-hidden rounded-lg md:w-2/5"
                >
                    <Image
                        src={video.thumbnail}
                        alt={video.title}
                        fill
                        priority
                        className="object-cover transition-transform duration-300 hover:scale-105"
                        sizes="(max-width: 768px) 100vw, 40vw"
                    />
                </a>
                <div className="flex flex-col gap-3">
                    <h4 className="text-xl text-slate-100">
                        <WebLink href={video.url}>{video.title}</WebLink>
                    </h4>
                    <p className="text-sm text-slate-400">
                        {video.duration} · Uploaded {formatDate(video.uploadedAt)}
                        {video.stats &&
                            ` · ${video.stats.views.toLocaleString()} views · ${video.stats.likes.toLocaleString()} likes`}
                    </p>
                    <p className="text-slate-200">{FEATURED_VIDEO_DESCRIPTION}</p>
                </div>
            </div>
        </section>
    );
}

export const OCHMAppearances = () => {
    const [sortKey, setSortKey] = useState<SortKey>("date");
    const [direction, setDirection] = useState<SortDirection>("desc");
    const sortedVideos = useMemo(() => sortVideos(sortKey, direction), [sortKey, direction]);

    return (
        <div className="flex w-full flex-col gap-6 p-3">
            <p className="text-center text-sm text-slate-400">
                Videos on the Ocean County Hive Mind YouTube channel (
                <WebLink href={OCHM_CHANNEL_URL}>{OCHM_CHANNEL_HANDLE}</WebLink>) that I appear in.
                Stats as of {OCHM_STATS_AS_OF}
                {missingStatsCount > 0 && ` (${missingStatsCount} without stats are excluded from totals)`}.
            </p>

            {featuredVideo && <FeaturedVideo video={featuredVideo} />}

            <div className="flex flex-col gap-4 rounded-xl border-2 border-slate-500 bg-slate-800/40 p-4">
                <div className="flex flex-wrap justify-center gap-x-10 gap-y-4">
                    <Stat label="Appearances" value={ochmVideosData.length} size="lg" />
                    <Stat label="Total Runtime" value={formatRuntime(totals.runtimeSeconds)} size="lg" />
                    <Stat label="Total Views" value={totals.views} size="lg" />
                    <Stat label="Total Likes" value={totals.likes} size="lg" />
                    <Stat label="Watch Hours" value={Math.round(totals.watchHours)} size="lg" />
                </div>
                <div className="border-t border-slate-600 pt-4">
                    <SortControl
                        sortKey={sortKey}
                        direction={direction}
                        onChange={(key, dir) => {
                            setSortKey(key);
                            setDirection(dir);
                        }}
                    />
                </div>
            </div>

            <div className="grid grid-cols-1 gap-5 md:grid-cols-2 xl:grid-cols-3">
                {sortedVideos.map((video) => (
                    <OCHMCard key={video.id} video={video} />
                ))}
            </div>
        </div>
    );
}

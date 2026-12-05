// Builds src/app/experience/presentations/ochm/ochmVideosData.ts from the raw exports in data/ochm/.
// See .github/skills/getOCHMAppearancesData/SKILL.md for how to obtain the exports.
//
// Usage: pnpm ochm:build

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import * as prettier from "prettier";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DATA_DIR = path.join(ROOT, "data", "ochm");
const OUT_FILE = path.join(
  ROOT,
  "src",
  "app",
  "experience",
  "presentations",
  "ochm",
  "ochmVideosData.ts",
);

const NAME_PATTERN = /\bjackson\b/i;
// YouTube Shorts can be up to 3 minutes long; anything at or under that is treated as a Short.
const MAX_SHORT_SECONDS = 180;
const CHANNEL_TIME_ZONE = "America/New_York";

const TAKEOUT_FILE = /^videos(\(\d+\))?\.csv$/i;
const STATS_FILE = /^table-data.*\.csv$/i;

const TAKEOUT_COLUMNS = {
  id: "Video ID",
  durationMs: "Approx Duration (ms)",
  description: "Video Description (Original)",
  title: "Video Title (Original)",
  privacy: "Privacy",
  state: "Video State",
  publishedAt: "Video Publish Timestamp",
};

const STATS_COLUMNS = {
  id: "Content",
  duration: "Duration",
  likes: "Likes",
  views: "Views",
  watchHours: "Watch time (hours)",
};

/** RFC 4180 parser: handles quoted fields containing commas, escaped quotes and newlines. */
const parseCsv = (text) => {
  const rows = [];
  let row = [];
  let field = "";
  let quoted = false;

  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (quoted) {
      if (c === '"' && text[i + 1] === '"') {
        field += '"';
        i++;
      } else if (c === '"') {
        quoted = false;
      } else {
        field += c;
      }
    } else if (c === '"') {
      quoted = true;
    } else if (c === ",") {
      row.push(field);
      field = "";
    } else if (c === "\n" || c === "\r") {
      if (c === "\r" && text[i + 1] === "\n") i++;
      row.push(field);
      rows.push(row);
      row = [];
      field = "";
    } else {
      field += c;
    }
  }
  if (field || row.length) {
    row.push(field);
    rows.push(row);
  }
  return rows;
};

/** @returns {Record<string, string>[]} */
const readCsv = (fileName, requiredColumns) => {
  const text = fs
    .readFileSync(path.join(DATA_DIR, fileName), "utf8")
    .replace(/^\uFEFF/, "");
  const [header, ...rows] = parseCsv(text);
  if (!header) throw new Error(`${fileName} is empty`);

  const missing = Object.values(requiredColumns).filter(
    (col) => !header.includes(col),
  );
  if (missing.length) {
    throw new Error(
      `${fileName} is missing expected column(s): ${missing.join(", ")}`,
    );
  }

  return rows
    .filter((r) => r.length === header.length)
    .map((r) => Object.fromEntries(header.map((h, i) => [h, r[i] ?? ""])));
};

const toNumber = (value) => Number(String(value).replace(/,/g, ""));

const formatDuration = (totalSeconds) => {
  const s = Math.round(totalSeconds);
  const h = Math.floor(s / 3600);
  const m = Math.floor((s % 3600) / 60);
  const sec = String(s % 60).padStart(2, "0");
  return h > 0 ? `${h}:${String(m).padStart(2, "0")}:${sec}` : `${m}:${sec}`;
};

// en-CA formats as YYYY-MM-DD.
const toChannelDate = (timestamp) =>
  new Intl.DateTimeFormat("en-CA", {
    timeZone: CHANNEL_TIME_ZONE,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date(timestamp));

const files = fs.existsSync(DATA_DIR) ? fs.readdirSync(DATA_DIR) : [];
const takeoutFiles = files.filter((f) => TAKEOUT_FILE.test(f));
const statsFiles = files.filter((f) => STATS_FILE.test(f));

if (!takeoutFiles.length) {
  throw new Error(`No Takeout videos*.csv files found in ${DATA_DIR}`);
}
if (!statsFiles.length) {
  throw new Error(`No table-data*.csv files found in ${DATA_DIR}`);
}

const takeoutRows = takeoutFiles.flatMap((f) => readCsv(f, TAKEOUT_COLUMNS));

// Studio caps each export at 500 rows, so several exports may be merged. Keep the highest view count
// per video in case the exports were taken at different times.
const statsById = new Map();
for (const row of statsFiles.flatMap((f) => readCsv(f, STATS_COLUMNS))) {
  const id = row[STATS_COLUMNS.id].trim();
  if (!id || id === "Total") continue;
  const existing = statsById.get(id);
  if (
    !existing ||
    toNumber(row[STATS_COLUMNS.views]) > toNumber(existing[STATS_COLUMNS.views])
  ) {
    statsById.set(id, row);
  }
}

const seen = new Set();
const appearances = [];
const missingStats = [];

for (const row of takeoutRows) {
  const id = row[TAKEOUT_COLUMNS.id].trim();
  if (!id || seen.has(id)) continue;
  seen.add(id);

  if (row[TAKEOUT_COLUMNS.privacy] !== "Public") continue;
  if (row[TAKEOUT_COLUMNS.state] !== "Processed") continue;
  if (!NAME_PATTERN.test(row[TAKEOUT_COLUMNS.description])) continue;

  const stats = statsById.get(id);
  const durationSeconds = stats
    ? toNumber(stats[STATS_COLUMNS.duration])
    : toNumber(row[TAKEOUT_COLUMNS.durationMs]) / 1000;
  if (!(durationSeconds > MAX_SHORT_SECONDS)) continue;

  const title = row[TAKEOUT_COLUMNS.title].replace(/\s+/g, " ").trim();
  const publishedAt = row[TAKEOUT_COLUMNS.publishedAt];

  if (!stats) missingStats.push(`${id}  ${publishedAt.slice(0, 10)}  ${title}`);

  appearances.push({
    publishedAt,
    data: {
      id,
      title,
      url: `https://www.youtube.com/watch?v=${id}`,
      thumbnail: "",
      duration: formatDuration(durationSeconds),
      durationSeconds: Math.round(durationSeconds),
      uploadedAt: toChannelDate(publishedAt),
      stats: stats
        ? {
            views: toNumber(stats[STATS_COLUMNS.views]),
            likes: toNumber(stats[STATS_COLUMNS.likes]),
            watchHours:
              Math.round(toNumber(stats[STATS_COLUMNS.watchHours]) * 10) / 10,
          }
        : null,
    },
  });
}

appearances.sort(
  (a, b) =>
    b.publishedAt.localeCompare(a.publishedAt) ||
    a.data.id.localeCompare(b.data.id),
);

// hqdefault/sddefault are 4:3 with baked-in letterbox bars, which show as dark bands on the card
// background. maxresdefault (1280x720) is true 16:9 but missing on some older uploads; mqdefault
// (320x180) is 16:9 and always exists.
const pickThumbnail = async (id) => {
  const maxres = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  try {
    const res = await fetch(maxres, { method: "HEAD" });
    if (res.ok) return maxres;
  } catch {
    console.warn(`Could not reach i.ytimg.com for ${id}; using mqdefault.`);
  }
  return `https://i.ytimg.com/vi/${id}/mqdefault.jpg`;
};

await Promise.all(
  appearances.map(async (a) => {
    a.data.thumbnail = await pickThumbnail(a.data.id);
  }),
);

const statsAsOf = new Date().toLocaleString("en-US", {
  month: "long",
  year: "numeric",
});

const output = `// GENERATED by scripts/build-ochm-data.mjs — do not edit by hand. Run \`pnpm ochm:build\` instead.
// Public long-form Ocean County Hive Mind uploads whose description mentions "Jackson".
// Video metadata from Google Takeout, stats from a YouTube Studio Advanced mode export.

export const OCHM_CHANNEL_URL = "https://www.youtube.com/@OCHiveMind";

export const OCHM_CHANNEL_HANDLE = "@OCHiveMind";

export const OCHM_STATS_AS_OF = ${JSON.stringify(statsAsOf)};

export interface OCHMVideoStats {
  views: number;
  likes: number;
  watchHours: number;
}

export interface OCHMVideoData {
  /** YouTube video id, e.g. "XgM-fyGLJhg". */
  id: string;
  title: string;
  url: string;
  thumbnail: string;
  /** Runtime as YouTube displays it, e.g. "46:32". */
  duration: string;
  durationSeconds: number;
  /** Publish date (YYYY-MM-DD), channel-local (US Eastern). */
  uploadedAt: string;
  /** Null when the video wasn't in any Studio export (each export is capped at 500 rows). */
  stats: OCHMVideoStats | null;
}

/** Newest first. */
export const ochmVideosData: OCHMVideoData[] = ${JSON.stringify(appearances.map((a) => a.data))};
`;

// Format with the repo's Prettier config so rebuilds produce minimal diffs and pass `format:check`.
const prettierOptions = (await prettier.resolveConfig(OUT_FILE)) ?? {};
fs.writeFileSync(
  OUT_FILE,
  await prettier.format(output, { ...prettierOptions, filepath: OUT_FILE }),
);

const withStats = appearances.length - missingStats.length;
console.log(
  `Takeout videos: ${seen.size} (from ${takeoutFiles.length} file(s))`,
);
console.log(
  `Studio stats rows: ${statsById.size} (from ${statsFiles.length} file(s))`,
);
console.log(
  `Appearances written: ${appearances.length} (${withStats} with stats) -> ${path.relative(ROOT, OUT_FILE)}`,
);
if (missingStats.length) {
  console.warn(
    `\nWARNING: ${missingStats.length} appearance(s) have no stats in any table-data*.csv export:`,
  );
  for (const line of missingStats) console.warn(`  ${line}`);
}

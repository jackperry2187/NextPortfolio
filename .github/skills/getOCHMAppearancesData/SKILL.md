---
name: getOCHMAppearancesData
description: "Use when refreshing src/app/experience/presentations/ochm/ochmVideosData.ts — the list of Ocean County Hive Mind (@OCHiveMind) YouTube videos that Jackson appears in, shown under Experience → Presentation Experience → OCHM Appearances. Rebuilds the file from a Google Takeout video-metadata export plus a YouTube Studio Advanced-mode export using `pnpm ochm:build`. Trigger phrases: update OCHM appearances, refresh Hive Mind videos, update OCHM data, update presentation experience stats."
---

# getOCHMAppearancesData

Regenerates [ochmVideosData.ts](../../../src/app/experience/presentations/ochm/ochmVideosData.ts) with [build-ochm-data.mjs](../../../scripts/build-ochm-data.mjs).

An appearance is a video that is:

- **Public** and **Processed** (Takeout `Privacy` / `Video State`)
- **Long-form**: longer than 3 minutes, which excludes Shorts
- Mentions **"Jackson"** as a whole word in its description, ignoring case. Most matches come from the FNM player line, e.g. `Temur Rhinos (Jackson) vs. Amulet Titan (Christian)`.

The site does not fetch anything live: `youtube.com` blocks plain HTTP clients, and a Google Cloud API key was deliberately rejected. The data file is a committed snapshot that you refresh. **Do not hand-edit it.** It is overwritten on every build.

## Why two exports

| Need | Source | Has descriptions? | Has views/likes? |
|---|---|---|---|
| Which videos mention Jackson, plus title, date and duration | Google Takeout → `videos*.csv` | ✅ | ❌ |
| Views, likes, watch hours | YouTube Studio → Advanced mode → `Table data.csv` | ❌ | ✅ |

They are joined on video ID. Raw exports go in `data/ochm/`, which is **git-ignored** because they cover every upload, including unlisted ones.

## Step 1 — The user downloads the exports

The agent cannot do this step; only the channel owner can. Ask the user to:

### A. Google Takeout (descriptions)

1. Go to https://takeout.google.com while signed in as the **Ocean County Hive Mind** brand account (use the avatar menu to switch).
2. **Deselect all**, then tick **YouTube and YouTube Music**.
3. **All YouTube data included** → keep only **video metadata**. Make sure **videos** is unticked, or it will export every video file.
4. Export, then unzip. In `Takeout/YouTube and YouTube Music/video metadata/`, copy **every** `videos.csv`, `videos(1).csv`, `videos(2).csv`, … into `data/ochm/`. Takeout splits the list into **200 videos per file**; if you only copy `videos.csv`, roughly the first 200 uploads are all you get. The `video texts*.csv` and `video recordings*.csv` files are not needed.

### B. YouTube Studio (stats)

1. Studio → **Analytics** → **Advanced mode**.
2. Date range **Lifetime**; Content type **Videos**.
3. Make sure the **Likes**, **Views** and **Watch time (hours)** columns are shown.
4. **Export current view → Comma-separated values**. Rename the `Table data.csv` inside the zip to `data/ochm/table-data.csv`.
5. **Each export is capped at 500 rows**, sorted by the active column. The channel has more long-form videos than that, so sort **Views ascending** (click the Views header), export again, and save it as `data/ochm/table-data-2.csv`. Every `table-data*.csv` file is merged, and duplicates keep the higher view count.

Expected result:

```
data/ochm/
  table-data.csv
  table-data-2.csv
  videos.csv
  videos(1).csv
  ...
```

## Step 2 — Build

```
pnpm ochm:build
```

The script:

- prints the number of Takeout videos and stats rows it read, and the number of appearances it wrote;
- fails loudly if a file is missing an expected column (Google renames headers now and then; update `TAKEOUT_COLUMNS` / `STATS_COLUMNS` in the script);
- prints a **WARNING** listing every appearance that wasn't in any stats export. Those cards show "Stats unavailable" and are left out of the totals. Fix this by adding another Studio export (Step 1B.5) and rebuilding. Brand-new uploads may lag in Studio for a day or two.

It also sets `OCHM_STATS_AS_OF` to the current month, so run it right after exporting.

## Step 3 — Verify

- `pnpm check`
- `git diff --stat src/app/experience/presentations/ochm/ochmVideosData.ts`. Only this generated file should change.
- Spot-check the new entries in the diff against the channel. If something that isn't Jackson shows up, the description probably just mentions someone else called Jackson; tighten `NAME_PATTERN` rather than editing the output.

## Reference

| Thing | Value |
|---|---|
| Channel | https://www.youtube.com/@OCHiveMind |
| Channel ID | `UCMAzHwg1BeOsfkMQf2fdnww` |
| Thumbnails | Card background. The build picks `https://i.ytimg.com/vi/<id>/maxresdefault.jpg` when it exists, otherwise `mqdefault.jpg`; both are 16:9. Avoid `hqdefault`/`sddefault`: they're 4:3 with letterbox bars that show as dark bands. Hot-linked and allowed in `next.config.js` `images.remotePatterns` |
| Dates | Takeout timestamps are UTC; the script converts them to `America/New_York` before truncating to `YYYY-MM-DD` |
| Duration | Exact seconds from Studio when available, otherwise Takeout's approximate milliseconds |

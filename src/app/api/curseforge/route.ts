import { NextResponse } from "next/server";
import { env } from "~/env";
import type { CurseforgeInfo, CurseforgeResponse } from "~/app/state/modTypes";

export const dynamic = "force-dynamic";

const DAY_SECONDS = 60 * 60 * 24;

const MOD_IDS: Record<keyof CurseforgeInfo, number> = {
  GRDownloads: 1124888, // Gentle Reminders
  EfDownloads: 1441117, // Effigies
  EpDownloads: 1102378, // Epitheca
};

// Browsers always revalidate; only the CDN serves cached/stale copies.
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=0, must-revalidate",
  "CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

const getDownloadCount = async (modId: number, apiKey: string) => {
  const res = await fetch(`https://api.curseforge.com/v1/mods/${modId}`, {
    headers: { Accept: "application/json", "x-api-key": apiKey },
    next: { revalidate: DAY_SECONDS },
  });
  if (!res.ok) throw new Error(`CurseForge mod ${modId} responded with ${res.status}`);
  return ((await res.json()) as CurseforgeResponse).data.downloadCount;
};

export async function GET() {
  const apiKey = env.curseforge_api_key;
  if (!apiKey) {
    return NextResponse.json(
      { error: "CurseForge API key is not configured" },
      { status: 503, headers: { "Cache-Control": "no-store" } },
    );
  }

  try {
    const entries = await Promise.all(
      Object.entries(MOD_IDS).map(
        async ([key, modId]) => [key, await getDownloadCount(modId, apiKey)] as const,
      ),
    );
    return NextResponse.json(Object.fromEntries(entries) as CurseforgeInfo, {
      headers: CACHE_HEADERS,
    });
  } catch (error) {
    console.error("Failed to load CurseForge stats", error);
    return NextResponse.json(
      { error: "Failed to load CurseForge stats" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

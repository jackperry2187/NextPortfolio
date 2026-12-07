import { NextResponse } from "next/server";
import { getSteamAchievements, SteamConfigError } from "~/server/steam";

export const dynamic = "force-dynamic";

// Browsers always revalidate; only the CDN serves cached/stale copies.
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=0, must-revalidate",
  "CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

export async function GET(_request: Request, { params }: { params: Promise<{ appid: string }> }) {
  const { appid: rawAppid } = await params;
  const appid = Number(rawAppid);
  if (!/^\d+$/.test(rawAppid) || !Number.isSafeInteger(appid)) {
    return NextResponse.json({ error: "Invalid app id" }, { status: 400 });
  }

  try {
    const data = await getSteamAchievements(appid);
    if (!data) {
      return NextResponse.json({ error: "No achievements found for this game" }, { status: 404 });
    }
    return NextResponse.json(data, { headers: CACHE_HEADERS });
  } catch (error) {
    console.error(`Failed to load Steam achievements for ${appid}`, error);
    const configError = error instanceof SteamConfigError;
    return NextResponse.json(
      { error: configError ? "Steam API key is not configured" : "Failed to load achievements" },
      { status: configError ? 503 : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

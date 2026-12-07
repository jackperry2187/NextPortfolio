import { NextResponse } from "next/server";
import { getSteamSummary, SteamConfigError } from "~/server/steam";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Browsers always revalidate; only the CDN serves cached/stale copies.
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=0, must-revalidate",
  "CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

export async function GET() {
  try {
    return NextResponse.json(await getSteamSummary(), { headers: CACHE_HEADERS });
  } catch (error) {
    console.error("Failed to load Steam summary", error);
    const configError = error instanceof SteamConfigError;
    return NextResponse.json(
      { error: configError ? "Steam API key is not configured" : "Failed to load Steam data" },
      { status: configError ? 503 : 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

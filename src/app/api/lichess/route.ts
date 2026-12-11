import { NextResponse } from "next/server";
import { getLichessSummary } from "~/server/lichess";

export const dynamic = "force-dynamic";
export const maxDuration = 60;

// Browsers always revalidate; only the CDN serves cached/stale copies.
const CACHE_HEADERS = {
  "Cache-Control": "public, max-age=0, must-revalidate",
  "CDN-Cache-Control": "public, s-maxage=3600, stale-while-revalidate=86400",
};

export async function GET() {
  try {
    return NextResponse.json(await getLichessSummary(), { headers: CACHE_HEADERS });
  } catch (error) {
    console.error("Failed to load Lichess summary", error);
    return NextResponse.json(
      { error: "Failed to load Lichess data" },
      { status: 502, headers: { "Cache-Control": "no-store" } },
    );
  }
}

import { fetchLichessSummary } from "~/app/projects/lichess/lichessSummary";

const REVALIDATE_SECONDS = 60 * 60 * 6;

// Lichess asks API clients to identify themselves; anonymous requests from shared cloud IPs get throttled.
const USER_AGENT = "jackperry2187.com (+https://jackperry2187.com/projects/lichess)";

export const getLichessSummary = () =>
  fetchLichessSummary({
    headers: { "User-Agent": USER_AGENT },
    next: { revalidate: REVALIDATE_SECONDS },
  });

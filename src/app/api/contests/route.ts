import { unstable_cache } from "next/cache";
import { platforms, type Platform } from "../../../lib/engine";
import { fetchSource } from "../../../lib/sources";

export const maxDuration = 30;
export const dynamic = "force-dynamic";
// Next keeps the previous successful value during revalidation and on refresh errors.
const snapshot = unstable_cache(
  async (p: Platform) => {
    const items = await fetchSource(p, 2);
    return { items, fetched: Date.now() };
  },
  ["public-schedule-v1"],
  { revalidate: 600 },
);
export async function GET() {
  const feeds = await Promise.all(
    platforms.map(async (platform) => {
      try {
        const { items, fetched } = await snapshot(platform);
        const age = Date.now() - fetched;
        if (age > 3600000) throw Error();
        return {
          platform,
          fetched,
          status: age > 600000 ? "stale" : "fresh",
          items: items.filter((c) => c.start > Date.now()),
        };
      } catch {
        return { platform, fetched: null, status: "unavailable", items: [] };
      }
    }),
  );
  return Response.json(
    { feeds },
    {
      headers: {
        "Cache-Control":
          "public, max-age=30, s-maxage=60, stale-while-revalidate=60",
      },
    },
  );
}

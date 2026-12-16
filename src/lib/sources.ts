import { load } from "cheerio";
import { z } from "zod";
import { classify, Contest, Platform } from "./engine";
export function cf(raw: string): Contest[] {
  const data = z
    .object({
      status: z.literal("OK"),
      result: z
        .array(
          z.object({
            id: z.number(),
            name: z.string(),
            startTimeSeconds: z.number().optional(),
          }),
        )
        .min(1),
    })
    .parse(JSON.parse(raw));
  return data.result
    .filter((x) => x.startTimeSeconds)
    .map((x) => ({
      platform: "cf",
      start: x.startTimeSeconds! * 1000,
      url: "https://codeforces.com/contest/" + x.id,
      title: x.name,
      category: classify(x.name),
    }));
}
export function ac(raw: string): Contest[] {
  const $ = load(raw);
  const tables = $(
    "#contest-table-upcoming, #contest-table-daily, #contest-table-active, #contest-table-recent",
  );
  if (!tables.length || !tables.find("time").length)
    throw Error("Invalid AtCoder page");
  const items: Contest[] = [];
  tables.find("tbody tr").each((_, row) => {
    const link = $(row).find('a[href^="/contests/"]').first();
    const path = link.attr("href");
    const date = $(row).find("time").first().text().trim();
    if (!date && !path) return;
    const start = Date.parse(
      date.replace(" ", "T").replace(/([+-]\d\d)(\d\d)$/, "$1:$2"),
    );
    if (
      !path ||
      !/^\/contests\/[\w-]+\/?$/.test(path) ||
      !Number.isFinite(start) ||
      !link.text().trim()
    )
      throw Error("Invalid contest");
    const title = link.text().trim();
    const category =
      path.match(/\/contests\/(abc|arc|agc|ahc|awc)\d/i)?.[1]?.toLowerCase() ||
      (/AtCoder Weekday Contest/i.test(title) ? "awc" : "extra");
    items.push({
      platform: "ac",
      title,
      url: "https://atcoder.jp" + path,
      start,
      category,
    });
  });
  if (!items.length) throw Error("No contest rows");
  return items;
}
export async function fetchSource(p: Platform) {
  for (let n = 0; n < 3; n++) {
    try {
      const res = await fetch(
        p === "cf"
          ? "https://codeforces.com/api/contest.list?gym=false"
          : "https://atcoder.jp/contests/?lang=en",
        { cache: "no-store", signal: AbortSignal.timeout(6500) },
      );
      if (res.ok)
        return (p === "cf" ? cf : ac)(await res.text()).filter(
          (x) => x.start > Date.now() - 86400000,
        );
    } catch {}
    if (n < 2) await new Promise((r) => setTimeout(r, 1000 * 2 ** n));
  }
  throw Error("Source unavailable");
}

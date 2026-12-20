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
            durationSeconds: z.number().positive().optional(),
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
      duration: x.durationSeconds,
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
    const match = $(row)
      .find("td")
      .eq(2)
      .text()
      .trim()
      .match(/^(\d+):(\d\d)$/);
    const duration = match ? (+match[1] * 60 + +match[2]) * 60 : undefined;
    items.push({
      duration: duration || undefined,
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

const slug = z.string().regex(/^[\w-]+$/);
const title = z.string().trim().min(1);
const epoch = z.number().int().positive();
export function lc(raw: string): Contest[] {
  const data = z
    .object({
      data: z.object({
        upcomingContests: z.array(
          z.object({
            title,
            titleSlug: slug,
            startTime: epoch,
            duration: epoch.nullish(),
          }),
        ),
      }),
    })
    .parse(JSON.parse(raw));
  return data.data.upcomingContests
    .filter((x) => /^(bi)?weekly-contest-/.test(x.titleSlug))
    .map((x) => ({
      platform: "lc",
      category: x.titleSlug.startsWith("biweekly") ? "biweekly" : "weekly",
      title: x.title,
      start: x.startTime * 1000,
      duration: x.duration ?? undefined,
      url: "https://leetcode.com/contest/" + x.titleSlug + "/",
    }));
}
export function cc(raw: string): Contest[] {
  const data = z
    .object({
      status: z.literal("success"),
      future_contests: z.array(
        z.object({
          contest_code: slug,
          contest_name: title,
          contest_start_date_iso: z.iso.datetime({ offset: true }),
          contest_end_date_iso: z.iso.datetime({ offset: true }).nullish(),
        }),
      ),
    })
    .parse(JSON.parse(raw));
  return data.future_contests.map((x) => {
    const start = Date.parse(x.contest_start_date_iso),
      end = Date.parse(x.contest_end_date_iso || "");
    return {
      platform: "cc",
      category: /^START\d+$/i.test(x.contest_code)
        ? "starters"
        : /Monday Munch/i.test(x.contest_name)
          ? "monday"
          : "ccother",
      title: x.contest_name,
      start,
      duration: end > start ? (end - start) / 1000 : undefined,
      url: "https://www.codechef.com/" + x.contest_code,
    };
  });
}
export function hr(raw: string, now = Date.now()): Contest[] {
  const models = z
    .object({
      models: z.array(
        z.object({
          name: title,
          slug,
          rated: z.boolean(),
          epoch_starttime: epoch,
          epoch_endtime: epoch.nullish(),
          visible: z.boolean().optional(),
          ended: z.boolean().optional(),
        }),
      ),
    })
    .parse(JSON.parse(raw)).models;
  return models
    .filter(
      (x) => x.visible !== false && !x.ended && x.epoch_starttime * 1000 > now,
    )
    .map((x) => ({
      platform: "hr",
      category: x.rated ? "rated" : "unrated",
      title: x.name,
      start: x.epoch_starttime * 1000,
      duration:
        x.epoch_endtime && x.epoch_endtime > x.epoch_starttime
          ? x.epoch_endtime - x.epoch_starttime
          : undefined,
      url: "https://www.hackerrank.com/contests/" + x.slug,
    }));
}
const endpoints = {
  cf: "https://codeforces.com/api/contest.list?gym=false",
  ac: "https://atcoder.jp/contests/?lang=en",
  lc: "https://leetcode.com/graphql",
  cc: "https://www.codechef.com/api/list/contests/all",
  hr: "https://www.hackerrank.com/rest/contests/upcoming?offset=0&limit=100",
};
export async function fetchSource(
  p: Platform,
  attempts = 3,
): Promise<Contest[]> {
  for (let n = 0; n < attempts; n++) {
    try {
      const res = await fetch(endpoints[p], {
        cache: "no-store",
        signal: AbortSignal.timeout(6500),
        ...(p === "lc"
          ? {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                query:
                  "{ upcomingContests { title titleSlug startTime duration } }",
              }),
            }
          : {}),
      });
      if (res.ok) {
        const rows = { cf, ac, lc, cc, hr }[p](await res.text());
        return rows
          .filter((c) => c.start > Date.now() - 86400000)
          .map((c) => ({
            ...c,
            id: c.platform + ":" + c.url.split("/").filter(Boolean).pop(),
            end: c.duration ? c.start + c.duration * 1000 : undefined,
          }));
      }
    } catch {}
    if (n + 1 < attempts)
      await new Promise((r) => setTimeout(r, 1000 * 2 ** n));
  }
  throw Error("Source unavailable: " + p);
}

import { z } from "zod";
import { groups, platforms, type Platform, type Contest } from "./engine";

export const keys = {
  filters: "cn-preferences-v1",
  bookmarks: "cn-bookmarks-v1",
  timezone: "cn-timezone",
  format: "cn-time-format",
  theme: "cn-theme",
};
const categories = Object.values(groups).flatMap((g) => Object.keys(g));
const filters = z.object({
  cf: z.boolean(),
  ac: z.boolean(),
  lc: z.boolean(),
  cc: z.boolean(),
  hr: z.boolean(),
  categories: z
    .array(z.enum(categories))
    .max(categories.length)
    .transform((a) => Array.from(new Set(a))),
});
export const zones = Array.from(
  new Set(["Asia/Dhaka", "UTC", ...Intl.supportedValuesOf("timeZone")]),
);
const paths = {
  cf: "https://codeforces.com/contest/",
  ac: "https://atcoder.jp/contests/",
  lc: "https://leetcode.com/contest/",
  cc: "https://www.codechef.com/",
  hr: "https://www.hackerrank.com/contests/",
};
const event = z
  .object({
    platform: z.enum(platforms),
    title: z.string().min(1).max(500),
    url: z.string(),
    category: z.string(),
    start: z.number().int().positive().max(4102444800000),
    duration: z.number().int().positive().max(31536000).optional(),
  })
  .refine(
    (c) =>
      c.url.startsWith(paths[c.platform]) &&
      /^[\w-]+\/?$/.test(c.url.slice(paths[c.platform].length)) &&
      Object.hasOwn(groups[c.platform], c.category),
  )
  .transform((c) => ({
    ...c,
    id: c.platform + ":" + c.url.split("/").filter(Boolean).pop(),
    end: c.duration ? c.start + c.duration * 1000 : undefined,
  }));
export const schema = z.object({
  version: z.literal(1),
  filters,
  timezone: z.enum(zones),
  format: z.enum(["12", "24"]),
  theme: z.enum(["dark", "light"]),
  bookmarks: z
    .array(event)
    .max(2000)
    .transform((list) => [...new Map(list.map((c) => [c.id, c])).values()]),
});
export type Personal = z.infer<typeof schema>;
export const defaults: Personal = {
  version: 1,
  filters: {
    cf: true,
    ac: true,
    lc: false,
    cc: false,
    hr: false,
    categories: ["d2", "d3", "d4", "edu", "abc"],
  },
  timezone: "Asia/Dhaka",
  format: "12",
  theme: "dark",
  bookmarks: [],
};
export function readPrefs(store: Pick<Storage, "getItem">) {
  const result = { ...defaults };
  let warning = "";
  for (const k of Object.keys(keys) as (keyof typeof keys)[]) {
    try {
      const raw = store.getItem(keys[k]);
      if (raw === null) continue;
      const value =
        k === "filters" || k === "bookmarks" ? JSON.parse(raw) : raw;
      Object.assign(result, { [k]: schema.shape[k].parse(value) });
    } catch {
      warning =
        "Some browser settings could not be read. Check your preferences.";
    }
  }
  return { result, warning };
}
export function writePrefs(
  store: Pick<Storage, "setItem">,
  data: Personal,
  prev?: Personal,
) {
  for (const k of Object.keys(keys) as (keyof typeof keys)[]) {
    if (prev && data[k] === prev[k]) continue;
    const value = data[k];
    store.setItem(
      keys[k],
      typeof value === "string" ? value : JSON.stringify(value),
    );
  }
}
export function localDay(ms: number, zone: string) {
  return new Intl.DateTimeFormat("sv-SE", {
    timeZone: zone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
}
export function shift(iso: string, days: number) {
  return new Date(Date.parse(iso) + days * 86400000).toISOString().slice(0, 10);
}
export function matches(d: string, today: string, range: string) {
  if (range === "Today") return d === today;
  if (range === "Tomorrow") return d === shift(today, 1);
  if (range === "This week")
    return (
      d >= today &&
      d <= shift(today, 6 - ((new Date(today).getUTCDay() + 6) % 7))
    );
  return range === "All upcoming" || d === range;
}
export function overlaps(a: Contest, b: Contest) {
  return (
    !!a.end && !!b.end && a.url !== b.url && a.start < b.end && b.start < a.end
  );
}
const stamp = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d+Z/, "Z");
export function google(c: Contest) {
  if (!c.end) return null;
  return (
    "https://calendar.google.com/calendar/render?" +
    new URLSearchParams({
      action: "TEMPLATE",
      text: c.title,
      details: c.url,
      dates: stamp(c.start) + "/" + stamp(c.end),
    })
  );
}
function fold(line: string) {
  let out = "",
    size = 0;
  const enc = new TextEncoder();
  for (const ch of line) {
    const bytes = enc.encode(ch).length;
    if (size + bytes > 75) {
      out += "\r\n ";
      size = 1;
    }
    out += ch;
    size += bytes;
  }
  return out;
}
export function ics(c: Contest) {
  if (!c.end) throw Error("Missing duration");
  const safe = c.title.replace(/[\\;,]/g, "\\$&").replace(/\r\n|\r|\n/g, "\\n");
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Contest Notifier//EN",
    "BEGIN:VEVENT",
    "UID:" + c.id + "@contest-notifier-nu.vercel.app",
    "DTSTAMP:" + stamp(Date.now()),
    "DTSTART:" + stamp(c.start),
    "DTEND:" + stamp(c.end),
    "SUMMARY:" + safe,
    "URL:" + c.url,
    "DESCRIPTION:" + c.url,
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ]
    .map(fold)
    .join("\r\n");
}
export type Feed = {
  platform: Platform;
  status: "fresh" | "stale" | "unavailable";
  fetched: number | null;
  items: Contest[];
};

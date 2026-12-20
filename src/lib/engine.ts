export const groups = {
  cf: {
    d1: "Division 1",
    d2: "Division 2",
    d3: "Division 3",
    d4: "Division 4",
    edu: "Educational",
    combined: "Div. 1 + 2",
    global: "Global Round",
    other: "Other",
  },
  ac: {
    abc: "Beginner (ABC)",
    arc: "Regular (ARC)",
    agc: "Grand (AGC)",
    ahc: "Heuristic (AHC)",
    awc: "Weekday (AWC)",
    extra: "Other",
  },
  lc: { weekly: "Weekly", biweekly: "Biweekly" },
  cc: { starters: "Starters", monday: "Monday Munch", ccother: "Other" },
  hr: { rated: "Rated", unrated: "Unrated" },
};
export const names = {
  cf: "Codeforces",
  ac: "AtCoder",
  lc: "LeetCode",
  cc: "CodeChef",
  hr: "HackerRank",
};
export const platforms = Object.keys(groups) as Platform[];
export type Platform = keyof typeof groups;
export type Contest = {
  platform: Platform;
  title: string;
  url: string;
  start: number;
  duration?: number; // seconds
  end?: number; // Unix milliseconds
  id?: string;
  category: string;
};
export type Filters = {
  cf: boolean;
  ac: boolean;
  lc?: boolean;
  cc?: boolean;
  hr?: boolean;
  categories: string[];
};
export type Settings = {
  enabled: boolean;
  empty: boolean;
  clock: string;
  changed: string;
};
export const day = (ms: number) =>
  new Date(ms + 21600000).toISOString().slice(0, 10);
export const at = (date: string, clock: string) =>
  Date.parse(date + "T" + clock + ":00+06:00");
export function label(ms: number, full = false) {
  return new Intl.DateTimeFormat("en-US", {
    timeZone: "Asia/Dhaka",
    ...(full ? ({ month: "short", day: "numeric" } as const) : {}),
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
  }).format(ms);
}
export function classify(name: string) {
  if (/educational/i.test(name)) return "edu";
  if (/global round/i.test(name)) return "global";
  if (/div\.?\s*1\s*(?:\+|&|and)\s*(?:div\.?\s*)?2/i.test(name))
    return "combined";
  const div = name.match(/div\.?\s*([1-4])\b/i);
  return div ? "d" + div[1] : "other";
}
export function selected(items: Contest[], f: Filters, from: number) {
  return [
    ...new Map(
      items
        .filter(
          (c) =>
            f[c.platform] &&
            f.categories.includes(c.category) &&
            c.start >= from,
        )
        .map((c) => [c.url, c]),
    ).values(),
  ].sort((a, b) => a.start - b.start);
}
export function today(items: Contest[], f: Filters, from: number) {
  return selected(
    items.filter((c) => day(c.start) === day(from)),
    f,
    from,
  );
}
export function format(items: Contest[]) {
  if (!items.length) return ["There is no contest today."];
  const out: string[] = [];
  items.forEach(({ title, platform, start, url }, i) => {
    const d = new Date(start + 21600000);
    const date = d.toLocaleDateString("en-GB", {
      day: "numeric",
      month: "long",
      year: "numeric",
      timeZone: "UTC",
    });
    const weekday = d.toLocaleDateString("en-US", {
      weekday: "long",
      timeZone: "UTC",
    });
    const section = [
      "**" + (i + 1) + "/" + items.length + "**",
      "**" + names[platform].toUpperCase() + " CONTEST**",
      title,
      "Date: " +
        date +
        " (" +
        weekday +
        ") Start Time: " +
        label(start) +
        " (BDT)",
      "🔗 Contest Link: " + url,
    ].join("\n");
    if (section.length > 2000) throw Error("Oversized contest");
    if (!out.length || out.at(-1)!.length + section.length + 2 > 2000)
      out.push(section);
    else out[out.length - 1] += "\n\n" + section;
  });
  return out;
}
export function due(s: Settings, now: number) {
  const start = at(day(now), s.clock);
  return (
    s.enabled &&
    Date.parse(s.changed) <= start &&
    now >= start &&
    now < start + 600000
  );
}

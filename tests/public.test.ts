import { it, expect, vi } from "vitest";
import {
  schema,
  defaults,
  ics,
  google,
  localDay,
  matches,
  overlaps,
  readPrefs,
  writePrefs,
} from "../src/lib/personal";
import { hr, lc, cc } from "../src/lib/sources";
import { GET } from "../src/app/api/contests/route";
vi.mock("next/cache", () => ({ unstable_cache: (fn: unknown) => fn }));
const start = Date.parse("2026-12-31T18:00:00Z");
const event = schema.shape.bookmarks.parse([
  {
    platform: "cf",
    category: "d2",
    title: "Round, 1",
    url: "https://codeforces.com/contest/1",
    start,
    duration: 7200,
  },
])[0];
it("isolates profiles and recovers corrupted filters without dropping bookmarks", () => {
  const a = new Map(),
    b = new Map();
  const load = (s: Map<string, string>) =>
    readPrefs({ getItem: (k) => s.get(k) ?? null });
  writePrefs(
    { setItem: (k, v) => a.set(k, v) },
    {
      ...defaults,
      filters: { ...defaults.filters, lc: true },
      bookmarks: [event],
    },
  );
  expect(load(a).result.filters.lc).toBe(true);
  expect(load(b).result).toEqual(defaults);
  a.set("cn-preferences-v1", "{");
  expect(load(a).result).toEqual({ ...defaults, bookmarks: [event] });
  expect(load(a).warning).toBeTruthy();
  expect(
    readPrefs({
      getItem() {
        throw Error();
      },
    }).warning,
  ).toBeTruthy();
  expect(
    schema.safeParse({
      ...defaults,
      bookmarks: [{ ...event, url: "javascript:alert(1)" }],
    }).success,
  ).toBe(false);
});
it("uses local midnight and Monday week boundaries", () => {
  expect(localDay(start, "Asia/Dhaka")).toBe("2027-01-01");
  expect(localDay(start, "America/New_York")).toBe("2026-12-31");
  expect(matches("2027-01-01", "2026-12-31", "Tomorrow")).toBe(true);
  expect(matches("2027-01-04", "2027-01-03", "This week")).toBe(false);
});
it("exports accurate UTC details and only flags known overlapping durations", () => {
  const file = ics(event);
  expect(file).toContain("DTSTART:20261231T180000Z\r\nDTEND:20261231T200000Z");
  expect(file).toContain("URL:" + event.url);
  expect(new URL(google(event)!).searchParams.get("dates")).toBe(
    "20261231T180000Z/20261231T200000Z",
  );
  const other = { ...event, url: "different" };
  expect(overlaps(event, other)).toBe(true);
  expect(overlaps(event, { ...other, start: event.end! })).toBe(false);
  expect(overlaps(event, { ...other, end: undefined })).toBe(false);
  expect(google({ ...event, end: undefined })).toBeNull();
});
it("parses optional platforms and excludes historical HackerRank listings", () => {
  const model = {
    name: "Rank",
    slug: "rank",
    epoch_starttime: start / 1000,
    rated: true,
  };
  expect(
    hr(
      JSON.stringify({
        models: [
          model,
          { ...model, ended: true },
          { ...model, epoch_starttime: 1 },
        ],
      }),
      start - 1,
    ).map((x) => x.category),
  ).toEqual(["rated"]);
  expect(
    lc(
      JSON.stringify({
        data: {
          upcomingContests: [
            {
              title: "Biweekly",
              titleSlug: "biweekly-contest-1",
              startTime: start / 1000,
              duration: 5400,
            },
          ],
        },
      }),
    )[0].category,
  ).toBe("biweekly");
  expect(
    cc(
      JSON.stringify({
        status: "success",
        future_contests: [
          {
            contest_name: "Starters",
            contest_code: "START1",
            contest_start_date_iso: "2026-12-31T23:30:00+05:30",
            contest_end_date_iso: "2027-01-01T01:30:00+05:30",
          },
        ],
      }),
    )[0],
  ).toMatchObject({ start, duration: 7200, category: "starters" });
});
it("isolates unavailable sources on the public read path", async () => {
  vi.stubGlobal(
    "fetch",
    vi.fn(async (url: string) =>
      url.includes("leetcode")
        ? Response.json({
            data: {
              upcomingContests: [
                {
                  title: "Weekly",
                  titleSlug: "weekly-contest-12",
                  startTime: Math.ceil(Date.now() / 1000) + 3000,
                },
              ],
            },
          })
        : new Response(null, { status: 503 }),
    ),
  );
  try {
    const { feeds } = await (await GET()).json();
    expect(feeds[2]).toMatchObject({
      platform: "lc",
      status: "fresh",
      items: [{ id: "lc:weekly-contest-12" }],
    });
    expect(feeds[0]).toMatchObject({
      platform: "cf",
      items: [],
      status: "unavailable",
    });
  } finally {
    vi.unstubAllGlobals();
  }
});

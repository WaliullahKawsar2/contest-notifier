import { it, expect, vi, afterEach } from "vitest";
import { cf, ac, fetchSource } from "../src/lib/sources";
import { day, at, due, classify, format, today } from "../src/lib/engine";
import { postPart, preview, sign, deliver } from "../src/lib/delivery";
const start = at("2026-12-15", "17:00");
const f = { cf: true, ac: true, categories: ["abc", "d2"] };
const c = cf(
  JSON.stringify({
    status: "OK",
    result: [{ name: "CF (Div. 2)", id: 89, startTimeSeconds: start / 1000 }],
  }),
)[0];
const a = ac(
  '<div id="contest-table-upcoming"><table><tr><td><time>2026-12-15 20:00:00+0900</time></td><td><a href="/contests/abc123">Sponsored ABC</a></td></tr></table></div>',
)[0];
it("deduplicates and includes exact BDT cutoff", () => {
  expect(a.start).toBe(start);
  expect(
    today(
      [
        a,
        c,
        a,
        { ...a, start: start - 1 },
        { ...c, start: start + 7 * 3600000 },
      ],
      f,
      start,
    ),
  ).toEqual([a, c]);
  expect(day(start + 7 * 3600000)).toBe("2026-12-16");
  expect(today([a, c], { ...f, cf: false }, start)).toEqual([a]);
  expect(today([a, c], f, start + 1)).toEqual([]);
});
it("respects schedule changes", () => {
  const s = {
    enabled: true,
    empty: true,
    changed: new Date(start - 1).toISOString(),
    clock: "17:00",
  };
  expect(due(s, start + 180000)).toBe(true);
  expect(
    due({ ...s, changed: new Date(start + 1).toISOString() }, start + 2),
  ).toBe(false);
  expect(due({ ...s, enabled: false }, start)).toBe(false);
  expect(due({ ...s, clock: "18:00" }, start)).toBe(false);
});
it("classifies special rounds", () => {
  expect(classify("Educational Codeforces Round (Rated for Div. 2)")).toBe(
    "edu",
  );
  expect(classify("Div. 1 + Div. 2")).toBe("combined");
  expect(classify("Div. 4")).toBe("d4");
});
it("formats single, multiple, empty and split messages", () => {
  expect(format([])).toEqual(["There is no contest today."]);
  expect(format([a])[0]).toContain("**1/1**");
  expect(format([a, c])[0]).toContain("**2/2**");
  expect(format([a])[0]).toContain(
    "15 December 2026 (Tuesday) Start Time: 5:00 PM (BDT)",
  );
  expect(format(Array(50).fill(c)).every((p) => p.length <= 2000)).toBe(true);
});
it("rejects broken sources", () => {
  expect(() => ac("maintenance")).toThrow();
  expect(() => cf("{}")).toThrow();
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
});
it("binds a preview to user and text", () => {
  vi.stubEnv("CRON_SECRET", "fake");
  const p = preview("10", { parts: ["hello"], count: 1, stale: false }, start);
  expect(sign(p.id, "11", p.expires, p)).not.toBe(p.signature);
  expect(sign(p.id, "10", p.expires, { ...p, parts: ["modified"] })).not.toBe(
    p.signature,
  );
});
it("handles throttling and permanent failures", async () => {
  vi.stubEnv("DISCORD_WEBHOOK_URL", "https://example.invalid");
  const mock = vi
    .fn()
    .mockResolvedValueOnce(Response.json({ retry_after: 0 }, { status: 429 }))
    .mockResolvedValueOnce(new Response())
    .mockResolvedValueOnce(new Response(null, { status: 400 }));
  vi.stubGlobal("fetch", mock);
  await postPart("one");
  expect(JSON.parse(mock.mock.calls[0][1].body).allowed_mentions.parse).toEqual(
    [],
  );
  await expect(postPart("two")).rejects.toThrow();
  expect(mock).toHaveBeenCalledTimes(3);
});
it("does not post twice", async () => {
  vi.stubEnv("SUPABASE_URL", "https://example.invalid");
  vi.stubEnv("SUPABASE_PUBLISHABLE_KEY", "fake");
  vi.stubEnv("DATABASE_TOKEN", "fake");
  const mock = vi
    .fn()
    .mockResolvedValue(
      Response.json({ code: "23505", message: "duplicate" }, { status: 409 }),
    );
  vi.stubGlobal("fetch", mock);
  expect(
    await deliver("foo", "me", { parts: ["hello"], count: 1, stale: false }),
  ).toBe("Duplicate");
  expect(mock).toHaveBeenCalledTimes(1);
});
it.runIf(process.env.LIVE_SOURCES)(
  "validates live sources",
  async () => {
    for (const p of ["ac", "cf", "hr", "cc", "lc"] as const) {
      const rows = await fetchSource(p);
      console.log(p, rows.length);
      expect(rows.every((c) => !!c.id)).toBe(true);
    }
  },
  60000,
);

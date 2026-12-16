import { it, expect, vi, afterEach } from "vitest";
import { page } from "vitest/browser";
import { render, screen, cleanup } from "@testing-library/react";
import Dashboard from "../src/app/dashboard";
import "../src/app/globals.css";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
for (const width of [1366, 390])
  it("renders without overflow at " + width, async () => {
    await page.viewport(width, width === 390 ? 1150 : 900);
    const now = Date.parse("2026-12-15T10:00:00Z");
    const user = { login: "WaliullahKawsar2", id: "75017033", owner: true };
    const items = [
      "AtCoder Beginner Contest 489",
      "Codeforces Round 1144 (Div. 2)",
      "Codeforces Round 1145 (Div. 3)",
    ].map((title, i) => ({
      title,
      platform: i ? "cf" : "ac",
      category: ["abc", "d2", "d3"][i],
      start: now + [3600000, 16500000, 100000000][i],
      url: "https://example.org/" + i,
    }));
    const fixture = {
      user,
      admins: [user],
      now,
      s: { enabled: true, clock: "17:00", empty: true },
      f: { cf: true, ac: true, categories: ["abc", "edu", "d2", "d3", "d4"] },
      online: true,
      logs: [],
      runs: [
        {
          id: "1",
          created: "2026-12-14T11:00:00Z",
          status: "Sent",
          kind: "Scheduled",
          count: 1,
          actor: "Scheduler",
          message: "Sample",
        },
      ],
      items,
    };
    vi.stubGlobal("fetch", async () => Response.json(fixture));
    render(<Dashboard error="" />);
    await screen.findByText(items[0].title);
    expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
    await page.screenshot({ path: "../docs/dashboard-" + width + ".png" });
  });

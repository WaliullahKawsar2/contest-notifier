import { it, expect, vi, afterEach } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render, screen, cleanup } from "@testing-library/react";
import Dashboard from "../src/app/dashboard";
import "../src/app/globals.css";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
for (const width of [1366, 1024, 768, 390, 320])
  it(
    "renders without overflow at " + width,
    async () => {
      await page.viewport(width, width < 840 ? 1230 : 1040);
      const now = Date.parse("2026-12-15T10:00:00Z");
      const user = { login: "WaliullahKawsar2", id: "75017033", owner: true };
      const items = [
        width === 320
          ? "UNIQUE VISION Programming Contest 2026 (Christmas AtCoder Beginner Contest 489)"
          : "AtCoder Beginner Contest 489",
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
      vi.stubGlobal("fetch", async (_: unknown, req: RequestInit) => {
        const { action } = JSON.parse(String(req.body));
        if (action === "send") throw Error("Unexpected delivery");
        return Response.json(
          action === "preview"
            ? {
                parts: [
                  "**1/1**\n**ATCODER CONTEST**\n" +
                    items[0].title +
                    "\n🔗 Contest Link: https://atcoder.jp/contests/abc489",
                ],
                count: 1,
                expires: now + 120000,
              }
            : fixture,
        );
      });
      render(<Dashboard error="" />);

      await screen.findByText(
        items[0].title,
        { selector: "a.hero-title" },
        { timeout: 5000 },
      );
      await document.fonts.ready;
      await screen.findByText(/remaining today/);
      const check = () =>
        expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      check();
      if (width === 390 || width === 1366)
        await page.screenshot({ path: "../docs/dashboard-" + width + ".png" });
      screen.getByRole("button", { name: "Use light theme" }).click();
      await screen.findByRole("button", { name: "Use dark theme" });
      check();
      if (width === 1366)
        await page.screenshot({ path: "../docs/dashboard-light.png" });
      const trigger = screen.getByRole("button", { name: "Notify Now" });
      trigger.focus();
      trigger.click();
      const dialog = await screen.findByRole("dialog");
      expect(dialog.scrollWidth).toBeLessThanOrEqual(dialog.clientWidth);
      await userEvent.keyboard("{Escape}");
      await expect.poll(() => document.activeElement === trigger).toBe(true);
      if (width <= 840)
        screen.getByRole("button", { name: "Show calendar" }).click();
      const tomorrow = await screen.findByRole("button", {
        name: /2026-12-16/,
      });
      check();
      tomorrow.click();
      await screen.findByText("Show all");
      check();
      if (width >= 1024) {
        screen.getByRole("button", { name: "Collapse sidebar" }).click();
        await screen.findByRole("button", { name: "Expand sidebar" });
      } else {
        screen.getByRole("button", { name: "Open navigation" }).click();
        await screen.findByRole("dialog");
      }
      screen.getByRole("button", { name: "Preferences" }).click();
      await screen.findByText("Save Preferences");
      check();
      for (const name of ["Settings", "History", "Administrators"]) {
        if (width < 1024) {
          screen.getByRole("button", { name: "Open navigation" }).click();
          await screen.findByRole("dialog");
        }
        screen.getByRole("button", { name }).click();
        await screen.findByText(
          name === "Settings"
            ? "Daily digest"
            : name === "History"
              ? "Search deliveries"
              : "Approved accounts",
        );
        check();
      }
      document.documentElement.removeAttribute("data-theme");
      localStorage.clear();
    },
    20000,
  );

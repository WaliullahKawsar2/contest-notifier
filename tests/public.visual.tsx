import { it, expect, vi, afterEach } from "vitest";
import { page, userEvent } from "vitest/browser";
import { render, screen, cleanup, fireEvent } from "@testing-library/react";
import "../src/app/globals.css";
import Tracker from "../src/app/tracker";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  localStorage.clear();
  vi.useRealTimers();
});
for (const width of [1366, 390, 320, 820])
  it(
    "public dashboard " + width,
    async () => {
      await page.viewport(width, 1040);
      const now = Date.parse("2026-12-15T10:00:00Z");
      const time = vi.spyOn(Date, "now").mockReturnValue(now);
      const feeds = ["cf", "ac", "lc"].map((platform, i) => ({
        platform,
        status: "fresh",
        fetched: now,
        items: [0, 1].map((j) => {
          const start = now + [16500000, 3600000, 24000000][i] + j * 604800000;
          return {
            platform,
            start,
            end: start + 7200000,
            duration: 7200,
            title: [
              "Codeforces Round " + (1100 + j) + " (Div. 2)",
              "AtCoder Beginner Contest " + (488 + j),
              "Weekly Contest " + (530 + j),
            ][i],
            category: ["d2", "abc", "weekly"][i],
            url:
              [
                "https://codeforces.com/contest/23",
                "https://atcoder.jp/contests/abc48",
                "https://leetcode.com/contest/weekly-contest-53",
              ][i] + j,
          };
        }),
      }));
      vi.stubGlobal(
        "fetch",
        vi.fn(async () => Response.json({ feeds })),
      );
      function check() {
        expect(document.documentElement.scrollWidth).toBeLessThanOrEqual(width);
      }
      render(<Tracker view="overview" />);
      await screen.findByRole("heading", {
        name: "AtCoder Beginner Contest 488",
      });
      expect(screen.queryByText("Weekly Contest 530")).toBeNull();
      await document.fonts.ready;
      check();
      if ([390, 1366].includes(width))
        await page.screenshot({ path: "../docs/public-" + width + ".png" });
      if (width === 1366) {
        expect(screen.getByRole("timer").textContent).toBe("01h 00m 00s");
        time.mockReturnValue(now + 1000);
        await screen.findByText("00h 59m 59s", {}, { timeout: 2500 });
        expect(fetch).toHaveBeenCalledTimes(1);
      }
      await userEvent.click(screen.getByRole("combobox", { name: "Platform" }));
      const initial = await screen.findByRole("option", {
        name: "All platforms",
      });
      await vi.waitFor(() =>
        expect(document.activeElement === initial).toBe(true),
      );
      await userEvent.keyboard("{ArrowDown}");
      const cf = screen.getByRole("option", { name: "Codeforces" });
      await vi.waitFor(() => expect(document.activeElement === cf).toBe(true));
      await userEvent.keyboard("{Enter}");
      await screen.findByRole("combobox", { name: "Platform" });
      expect(
        screen.getByRole("combobox", { name: "Platform" }).textContent,
      ).toContain("Codeforces");
      check();
      fireEvent.click(
        screen.getAllByLabelText("Bookmark AtCoder Beginner Contest 488")[0],
      );
      fireEvent.click(screen.getByText("Calendar & share"));
      expect(
        screen.getByText("Google Calendar").getAttribute("href"),
      ).toContain("dates=");
      check();
      fireEvent.click(screen.getByLabelText("Close"));
      fireEvent.click(screen.getByLabelText("Toggle theme"));
      check();
      cleanup();
      render(<Tracker view="preferences" />);
      await userEvent.click(
        await screen.findByRole("combobox", { name: "Clock" }),
      );
      await userEvent.click(
        await screen.findByRole("option", { name: "24-hour" }),
      );
      expect(
        screen.getByRole("combobox", { name: "Clock" }).textContent,
      ).toContain("24-hour");
      fireEvent.click(await screen.findByRole("switch", { name: "LeetCode" }));
      fireEvent.click(screen.getByRole("switch", { name: "AtCoder" }));
      fireEvent.click(screen.getAllByText("Save Preferences")[0]);
      check();
      cleanup();
      render(<Tracker view="overview" />);
      await screen.findByText("Weekly Contest 530");
      expect(screen.queryByText("AtCoder Beginner Contest 488")).toBeNull();
      expect(document.documentElement.dataset.theme).toBe("light");
      check();
      cleanup();
      render(<Tracker view="bookmarks" />);
      await screen.findByText("AtCoder Beginner Contest 488");
      check();
      cleanup();
      render(<Tracker view="preferences" />);
      fireEvent.click(await screen.findByText("Restore Defaults"));
      check();
      cleanup();
      render(<Tracker view="bookmarks" />);
      await screen.findByText("AtCoder Beginner Contest 488");
      check();
      vi.restoreAllMocks();
    },
    20000,
  );

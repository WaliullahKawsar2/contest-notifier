// @vitest-environment jsdom
import { it, expect, vi, afterEach } from "vitest";
import {
  cleanup,
  render,
  screen,
  fireEvent,
  waitFor,
} from "@testing-library/react";
import Dashboard from "../src/app/dashboard";
import { nextTime, countdown } from "../src/app/schedule";
import { at, day } from "../src/lib/engine";
const now = at("2026-12-15", "16:00");
const user = { id: "123", login: "admin", owner: false };
const s = { enabled: true, clock: "17:00", empty: true, changed: "" };
const data = {
  user,
  s,
  now,
  items: [],
  admins: [user],
  logs: [],
  runs: [],
  f: { cf: true, ac: true, categories: ["abc", "d2"] },
};
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
async function setup(response: (action: string) => unknown = () => data) {
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  const actions: string[] = [];
  vi.stubGlobal("fetch", async (_: unknown, opt: RequestInit) => {
    const { action } = JSON.parse(String(opt.body));
    actions.push(action);
    return Response.json(response(action));
  });
  render(<Dashboard error="" />);
  await screen.findByText("No matching contests ahead");
  return actions;
}
const click = (label: string) =>
  fireEvent.click(screen.getByRole("button", { name: label }));
it("keeps drafts across navigation and loads secondary data on demand", async () => {
  const actions = await setup();
  expect(actions).not.toContain("history");
  expect(actions).not.toContain("accounts");
  click("Preferences");
  fireEvent.click(screen.getByLabelText("Division 3"));
  click("Settings");
  fireEvent.change(screen.getByLabelText("Notification time"), {
    target: { value: "18:00" },
  });
  click("Preferences");
  expect(
    (screen.getByLabelText("Division 3") as HTMLInputElement).checked,
  ).toBe(true);
  click("Discard");
  expect(
    (screen.getByLabelText("Division 3") as HTMLInputElement).checked,
  ).toBe(false);
  click("Settings");
  expect(
    (screen.getByLabelText("Notification time") as HTMLInputElement).value,
  ).toBe("18:00");
  click("History");
  await screen.findByLabelText("Search deliveries");
  click("Administrators");
  await screen.findByText("Approved accounts");
  expect(screen.queryByText("Add admin")).toBeNull();
  expect(actions).toContain("accounts");
  expect(actions).toContain("history");
});
it("requires a new signed preview after expiry and blocks blind retries", async () => {
  let expired = true;
  const actions = await setup((a) =>
    a === "preview"
      ? {
          parts: ["**CODEFORCES CONTEST**"],
          count: 1,
          expires: expired ? now - 1 : now + 120000,
        }
      : a === "send"
        ? { result: "Failed" }
        : data,
  );
  click("Notify Now");
  await screen.findByText("Refresh preview");
  expect(screen.queryByText("Send to Discord")).toBeNull();
  expired = false;
  click("Refresh preview");
  await screen.findByText("Send to Discord");
  click("Source text");
  await screen.findByText("**CODEFORCES CONTEST**");
  click("Send to Discord");
  await waitFor(() =>
    expect(screen.getByRole("alert").textContent).toContain("unconfirmed"),
  );
  expect(actions.filter((a) => a === "send")).toHaveLength(1);
  expect(screen.queryByText("Send to Discord")).toBeNull();
});
it("separates scheduled delivery from countdown and excludes started contests", () => {
  const when = now + 3600000;
  expect(countdown(61000)).toBe("00h 01m 01s");
  expect(countdown(86400001)).toBe("1d 00h 00m 01s");
  expect(countdown(-1)).toBe("00h 00m 00s");
  expect(nextTime(s, now)).toBe(when);
  expect(nextTime(s, now, day(now))).toBe(when + 86400000);
  expect(nextTime(s, when)).toBe(when + 86400000);
});

// @vitest-environment jsdom
import {
  render,
  screen,
  fireEvent,
  waitFor,
  cleanup,
} from "@testing-library/react";
import { it, vi, expect, afterEach } from "vitest";
import Dashboard from "../src/app/dashboard";
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
});
it("shows sign in when the session is missing", async () => {
  vi.stubGlobal("fetch", async () =>
    Response.json({ error: "Access denied" }, { status: 403 }),
  );
  render(<Dashboard error="" />);
  expect(await screen.findByText("Continue with GitHub")).toBeTruthy();
  expect(screen.queryByText("Notify Now")).toBeNull();
});
it("previews, cancels and sends once with the schedule paused", async () => {
  const user = { login: "owner", owner: true, id: "123" };
  const data = {
    user,
    admins: [user],
    s: { enabled: false, clock: "17:00", empty: true },
    f: { cf: true, ac: true, categories: ["d2"] },
    runs: [],
    logs: [],
    now: Date.now(),
    items: [],
    online: true,
  };
  HTMLDialogElement.prototype.showModal = function () {
    this.open = true;
  };
  HTMLDialogElement.prototype.close = function () {
    this.open = false;
  };
  let sends = 0;
  vi.stubGlobal("fetch", async (_: unknown, options: RequestInit) => {
    const { action } = JSON.parse(String(options.body));
    if (action === "send") sends++;
    return Response.json(
      action === "preview"
        ? { parts: ["There is no contest today."], count: 0, already: true }
        : action === "send"
          ? { result: "Sent" }
          : data,
    );
  });
  render(<Dashboard error="" />);
  const notify = await screen.findByText("Notify Now");
  await waitFor(() => expect(notify.hasAttribute("disabled")).toBe(false));
  fireEvent.click(screen.getByText("Preview Message"));
  await screen.findByText("There is no contest today.");
  fireEvent.click(screen.getByText("Cancel"));
  expect(sends).toBe(0);
  fireEvent.click(notify);
  const submit = await screen.findByText("Send to Discord");
  expect(
    screen.getByText("A notification was already sent today."),
  ).toBeTruthy();
  fireEvent.click(submit);
  fireEvent.click(submit);
  await screen.findByText("Sent to Discord.");
  expect(sends).toBe(1);
});

"use client";
import { useEffect, useRef, useState } from "react";
import {
  Radio,
  LayoutDashboard,
  SlidersHorizontal,
  Settings2,
  History,
  Users,
  LogOut,
  Send,
  Eye,
  RefreshCw,
  ArrowUpRight,
  Clock3,
  CalendarDays,
  CheckCheck,
  Activity,
  X,
  Trash2,
  ShieldCheck,
  ChevronRight,
  Hash,
} from "lucide-react";
import { Button as B } from "../components/ui/button";
import {
  at,
  day,
  label,
  groups,
  selected,
  today,
  Contest,
  Filters,
  Settings,
  Platform,
} from "../lib/engine";
type User = { id: string; login: string; owner: boolean };
type Run = {
  id: string;
  actor: string;
  status: string;
  created: string;
  kind: string;
  message: string;
  error: string;
  count: number;
};
type Data = {
  user: User;
  s: Settings;
  f: Filters;
  items: Contest[];
  runs: Run[];
  admins: User[];
  logs: { actor: string; action: string; created: string }[];
  online: boolean;
  now: number;
};
type Preview = {
  parts: string[];
  already: boolean;
  count: number;
  stale: boolean;
};
const nav = [
  "Overview",
  "Preferences",
  "Settings",
  "History",
  "Administrators",
];
const icons = [LayoutDashboard, SlidersHorizontal, Settings2, History, Users];
const brand = (
  <div className="brand">
    <span>
      <Radio size={24} />
    </span>
    Contest Notifier
  </div>
);
const names = { cf: "Codeforces", ac: "AtCoder" };
async function api(action: string, value?: unknown) {
  const r = await fetch("/api/admin", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, value }),
  });
  const json = await r.json();
  if (!r.ok) throw Error(json.error);
  return json;
}
function Toggle({
  text,
  on,
  set,
}: {
  text: string;
  on: boolean;
  set: (v: boolean) => void;
}) {
  return (
    <label className="toggle">
      {text}
      <input
        type="checkbox"
        role="switch"
        checked={on}
        onChange={(e) => set(e.target.checked)}
      />
    </label>
  );
}
export default function Dashboard({ error }: { error: string }) {
  const [data, setData] = useState<Data>(),
    [page, setPage] = useState(0),
    [busy, setBusy] = useState(false),
    [ready, setReady] = useState(false),
    [msg, setMsg] = useState(error);
  const [s, setS] = useState<Settings>(),
    [f, setF] = useState<Filters>(),
    [search, setSearch] = useState(""),
    [login, setLogin] = useState(""),
    [now, setNow] = useState(0);
  const [preview, setPreview] = useState<Preview>(),
    [confirm, setConfirm] = useState(false);
  const modal = useRef<HTMLDialogElement>(null),
    lock = useRef(false);
  async function load() {
    const d: Data = await api("load");
    setData(d);
    setF(d.f);
    setS(d.s);
    setNow(d.now);
  }
  async function run(fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setMsg("");
    try {
      await fn();
    } catch (e) {
      setMsg(e instanceof Error ? e.message : "Request failed");
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }
  async function refresh() {
    const r = await api("refresh");
    setData((d) => d && { ...d, items: r.items });
    if (r.stale) setMsg("Showing cached contest data.");
  }
  useEffect(() => {
    let active = true;
    load()
      .then(() => {
        if (active) run(refresh);
      })
      .catch((e) => {
        if (e.message !== "Access denied")
          setMsg("Service unavailable. Please retry.");
      })
      .finally(() => setReady(true));
    const timer = setInterval(() => setNow(Date.now()), 30000);
    return () => {
      active = false;
      clearInterval(timer);
    };
  }, []);
  async function save(action: string, value: unknown) {
    await run(async () => {
      await api(action, value);
      await load();
      setLogin("");
      setMsg("Changes saved.");
      if (action === "filters") await refresh();
    });
  }
  function open(send: boolean) {
    run(async () => {
      const p = await api("preview");
      setPreview(p);
      setConfirm(send);
      modal.current?.showModal();
    });
  }
  if (!ready) return <main className="welcome">Connecting…</main>;
  if (!data || !f || !s)
    return (
      <main className="welcome">
        <section className="login">
          {brand}
          <div className="art">
            <div className="orbit" />
            <Radio size={54} />
          </div>
          <h1>Admin sign in</h1>
          <p>
            Manage Codeforces and AtCoder alerts for your Discord community.
          </p>
          <B asChild variant="primary" className="w-full">
            <a href="/auth">
              <svg
                width="20"
                height="20"
                viewBox="0 0 24 24"
                fill="currentColor"
              >
                <path d="M12 .5a12 12 0 0 0-3.8 23.4c.6.1.8-.3.8-.6v-2.1c-3.4.7-4.1-1.4-4.1-1.4-.5-1.4-1.3-1.8-1.3-1.8-1.1-.7.1-.7.1-.7 1.2.1 1.9 1.3 1.9 1.3 1.1 1.9 2.8 1.3 3.5 1 .1-.8.4-1.3.8-1.6-2.7-.3-5.5-1.3-5.5-6a4.7 4.7 0 0 1 1.2-3.2c-.1-.3-.5-1.6.2-3.2 0 0 1-.3 3.3 1.2a11 11 0 0 1 6 0c2.3-1.5 3.3-1.2 3.3-1.2.7 1.6.3 2.9.2 3.2a4.7 4.7 0 0 1 1.2 3.2c0 4.7-2.8 5.7-5.5 6 .5.4.9 1.1.9 2.2v3.1c0 .3.2.7.8.6A12 12 0 0 0 12 .5" />
              </svg>
              Continue with GitHub
            </a>
          </B>
          {msg && <p role="alert">{msg}</p>}
          <small>
            <ShieldCheck />
            Approved administrators only
          </small>
        </section>
      </main>
    );
  const { user, runs, admins, logs, online } = data;
  const upcoming = selected(data.items, data.f, now);
  const next = at(day(now), data.s.clock);
  const delivered = runs.find((r) => r.status === "Sent");
  const nextRun =
    next +
    (next <= now || runs.some((r) => r.id === "auto-" + day(now))
      ? 86400000
      : 0);
  const history = (rows: Run[]) =>
    rows.length ? (
      rows.map((r) => (
        <details key={r.id}>
          <summary>
            <ChevronRight />
            <strong>{r.kind}</strong>
            <span>{label(Date.parse(r.created), true)}</span>
            <span className={r.status === "Sent" ? "green" : ""}>
              {r.status}
            </span>
          </summary>
          <small>
            {r.actor} · {r.count} contests
          </small>
          <pre>{r.message}</pre>
          {r.error}
        </details>
      ))
    ) : (
      <p className="empty">No deliveries to show.</p>
    );
  const buttons = (
    <div className="actions">
      <B disabled={busy} onClick={() => open(false)}>
        <Eye />
        Preview Message
      </B>
      <B variant="primary" disabled={busy} onClick={() => open(true)}>
        <Send />
        Notify Now
      </B>
    </div>
  );
  return (
    <div className="shell">
      <aside>
        {brand}
        <nav>
          {nav.map((n, i) => {
            const Icon = icons[i];
            return (
              <button
                key={n}
                aria-current={page === i ? "page" : undefined}
                onClick={() => {
                  setPage(i);
                  setMsg("");
                  setF(data.f);
                  setS(data.s);
                }}
              >
                <Icon />
                {n}
              </button>
            );
          })}
        </nav>
        <footer>
          <div>
            <b>{user.login}</b>
            <p>{user.owner ? "Owner" : "Admin"}</p>
          </div>
          <B
            variant="ghost"
            aria-label="Sign out"
            onClick={() =>
              run(async () => {
                await api("logout");
                location.assign("/");
              })
            }
          >
            <LogOut />
          </B>
        </footer>
      </aside>
      <main className="content">
        <div className="bar">
          <small>
            <Hash />
            contest-alerts
          </small>
          <small className={online ? "green" : ""}>
            ● Discord {online ? "connected" : "unavailable"}
          </small>
        </div>
        <header>
          <div>
            <h1>{nav[page]}</h1>
            <p>
              {new Date(now).toLocaleDateString("en-GB", {
                timeZone: "Asia/Dhaka",
                weekday: "long",
                day: "numeric",
                month: "long",
                year: "numeric",
              })}{" "}
              · BDT
            </p>
          </div>
          {page === 0 && buttons}
        </header>
        {msg && (
          <div role="status">
            {msg}
            <button onClick={() => setMsg("")}>
              <X />
            </button>
          </div>
        )}
        {page === 0 && (
          <>
            <div className="stats">
              {[
                [Activity, "Automation", data.s.enabled ? "Active" : "Paused"],
                [
                  Clock3,
                  "Next notification",
                  data.s.enabled ? label(nextRun, true) : "Paused",
                ],
                [
                  CalendarDays,
                  "Remaining today",
                  today(data.items, data.f, now).length,
                ],
                [
                  CheckCheck,
                  "Last delivery",
                  delivered
                    ? label(Date.parse(delivered.created), true)
                    : "None yet",
                ],
              ].map(([Icon, title, value], i) => {
                const I = Icon as typeof Activity;
                return (
                  <section key={i}>
                    <small>
                      <I />
                      {String(title)}
                    </small>
                    <h2 className={i === 0 && data.s.enabled ? "green" : ""}>
                      {String(value)}
                    </h2>
                  </section>
                );
              })}
            </div>
            <section>
              <div className="bar">
                <h2>Upcoming contests</h2>
                <B
                  variant="ghost"
                  aria-label="Refresh Contests"
                  disabled={busy}
                  onClick={() => run(refresh)}
                >
                  <RefreshCw className={busy ? "animate-spin" : ""} />
                  <span className="hidden sm:inline">Refresh Contests</span>
                </B>
              </div>
              {upcoming.slice(0, 10).map((c) => (
                <a
                  className="row"
                  key={c.url}
                  href={c.url}
                  target="_blank"
                  rel="noreferrer"
                >
                  <b className={c.platform}>{c.platform.toUpperCase()}</b>
                  <div>
                    <strong>{c.title}</strong>
                    <p>{names[c.platform]}</p>
                  </div>
                  <time>
                    {label(c.start, true).replace(/ (AM|PM)$/, "\u00a0$1")}
                  </time>
                  <ArrowUpRight />
                </a>
              ))}
              {!upcoming.length && (
                <p className="empty">
                  {busy
                    ? "Checking schedules…"
                    : "No upcoming contests match your preferences."}
                </p>
              )}
            </section>
            <section>
              <div className="bar">
                <h2>Recent activity</h2>
                <B variant="ghost" onClick={() => setPage(3)}>
                  View history <ChevronRight />
                </B>
              </div>
              {history(runs.slice(0, 4))}
            </section>
          </>
        )}
        {page === 1 && (
          <>
            <div className="grid gap-5 md:grid-cols-2">
              {(["cf", "ac"] as Platform[]).map((p) => {
                const keys = Object.keys(groups[p]);
                const change = (add: string[], remove: string[]) =>
                  setF({
                    ...f,
                    categories: [
                      ...f.categories.filter((k) => !remove.includes(k)),
                      ...add,
                    ],
                  });
                return (
                  <section key={p}>
                    <Toggle
                      text={names[p]}
                      on={f[p]}
                      set={(v) => setF({ ...f, [p]: v })}
                    />
                    <div className="actions">
                      <B variant="ghost" onClick={() => change(keys, keys)}>
                        Select All
                      </B>
                      <B variant="ghost" onClick={() => change([], keys)}>
                        Clear All
                      </B>
                    </div>
                    {Object.entries(groups[p]).map(([k, v]) => (
                      <label className="choice" key={k}>
                        <input
                          type="checkbox"
                          disabled={!f[p]}
                          checked={f.categories.includes(k)}
                          onChange={(e) =>
                            change(e.target.checked ? [k] : [], [k])
                          }
                        />
                        {v}
                      </label>
                    ))}
                  </section>
                );
              })}
            </div>
            <B
              disabled={busy}
              variant="primary"
              onClick={() => save("filters", f)}
            >
              Save Preferences
            </B>
          </>
        )}
        {page === 2 && (
          <section>
            <Toggle
              text="Enable automation"
              on={s.enabled}
              set={(enabled) => setS({ ...s, enabled })}
            />
            <label className="bar">
              Notification time
              <input
                aria-label="Notification time"
                type="time"
                value={s.clock}
                onChange={(e) => setS({ ...s, clock: e.target.value })}
              />
            </label>
            <p>Asia/Dhaka · UTC+6</p>
            <Toggle
              text="Send a message on days without contests"
              on={s.empty}
              set={(empty) => setS({ ...s, empty })}
            />
            <div className="actions">
              <B
                variant="primary"
                disabled={busy}
                onClick={() => save("settings", s)}
              >
                Save Changes
              </B>
              <B disabled={busy} onClick={() => open(false)}>
                Preview Message
              </B>
            </div>
          </section>
        )}
        {page === 3 && (
          <section>
            <input
              type="search"
              placeholder="Search deliveries"
              aria-label="Search deliveries"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
            {history(
              runs.filter((r) =>
                JSON.stringify(r).toLowerCase().includes(search.toLowerCase()),
              ),
            )}
          </section>
        )}
        {page === 4 && (
          <>
            <section>
              <h2>Approved accounts</h2>
              {admins.map((a) => (
                <div className="row" key={a.id}>
                  <div>{a.login}</div>
                  {a.owner ? "Owner" : "Admin"}
                  {user.owner && !a.owner && (
                    <B
                      aria-label={"Remove " + a.login}
                      disabled={busy}
                      onClick={() =>
                        window.confirm("Remove " + a.login + "?") &&
                        save("remove", a.login)
                      }
                    >
                      <Trash2 />
                    </B>
                  )}
                </div>
              ))}
              {user.owner && (
                <form
                  className="actions"
                  onSubmit={(e) => {
                    e.preventDefault();
                    save("add", login.trim());
                  }}
                >
                  <input
                    placeholder="GitHub username"
                    aria-label="GitHub username"
                    required
                    value={login}
                    onChange={(e) => setLogin(e.target.value)}
                  />
                  <B variant="primary" disabled={busy}>
                    Add admin
                  </B>
                </form>
              )}
            </section>
            <section>
              <h2>Activity log</h2>
              {logs.map((l, i) => (
                <div className="row" key={i}>
                  <div>
                    {l.action}
                    <p>{l.actor}</p>
                  </div>
                  {label(Date.parse(l.created), true)}
                </div>
              ))}
            </section>
          </>
        )}
      </main>
      <dialog ref={modal} aria-label="Notification preview">
        <div className="bar">
          <h2>{confirm ? "Send Notification Now" : "Message preview"}</h2>
          <B
            aria-label="Close"
            variant="ghost"
            onClick={() => modal.current?.close()}
          >
            <X />
          </B>
        </div>
        <p>#contest-alerts · {preview?.count} contests</p>
        {preview?.already && (
          <p className="warn">A notification was already sent today.</p>
        )}
        {preview?.stale && <p className="warn">Includes cached data.</p>}
        {preview?.parts.map((part, i) => (
          <pre key={i}>{part}</pre>
        ))}
        <div className="actions">
          <B onClick={() => modal.current?.close()}>Cancel</B>
          {confirm && (
            <B
              variant="primary"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  modal.current?.close();
                  const { result } = await api("send", preview);
                  setMsg(
                    result === "Sent"
                      ? "Sent to Discord."
                      : "Delivery unconfirmed. Check history.",
                  );
                  await load();
                })
              }
            >
              Send to Discord
            </B>
          )}
        </div>
      </dialog>
    </div>
  );
}

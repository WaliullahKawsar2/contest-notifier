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
  Menu,
  PanelLeftClose,
  PanelLeftOpen,
  Sun,
  Moon,
  CircleCheck,
  TriangleAlert,
  CircleAlert,
  ChevronRight,
  X,
  Trash2,
  ShieldCheck,
  Hash,
} from "lucide-react";
import { Button as B } from "../components/ui/button";
import {
  day,
  label,
  groups,
  selected,
  Contest,
  Filters,
  Settings,
  platforms,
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
  last?: string;
  automatic?: string;
  now: number;
};
type Preview = {
  expires: number;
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
import {
  Agenda,
  Summary,
  PlatformMark,
  Signal,
  names,
  nextTime,
} from "./schedule";
import { Modal, Message } from "./modal";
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

type Notice = {
  type: "success" | "error" | "warning";
  text: string;
  history?: boolean;
};
type Panel = "history" | "accounts";
function remember(key: string, v: string) {
  try {
    localStorage.setItem(key, v);
  } catch {}
}
export default function Dashboard({ error }: { error: string }) {
  const [data, setData] = useState<Data>(),
    [loginError, setLoginError] = useState(error),
    [ready, setReady] = useState(false);
  const [page, setPage] = useState(0),
    [dark, setDark] = useState(true),
    [rail, setRail] = useState(false),
    [menu, setMenu] = useState(false);
  const [task, setTask] = useState(""),
    busy = !!task,
    lock = useRef(false);
  const [notice, setNotice] = useState<Notice>(),
    [online, setOnline] = useState<boolean>();
  const [filters, setF] = useState<Filters>(),
    [settings, setS] = useState<Settings>();
  const [search, setSearch] = useState(""),
    [login, setLogin] = useState(""),
    [remove, setRemove] = useState("");
  const [now, setNow] = useState(0),
    offset = useRef(0);
  const [preview, setPreview] = useState<Preview>(),
    [confirm, setConfirm] = useState(false);
  const [source, setSource] = useState<
    "loading" | "fresh" | "cached" | "failed"
  >("loading");
  const [panel, setPanel] = useState<Panel>(),
    [issue, setIssue] = useState("");
  const [history, setHistory] = useState<Run[]>([]);
  const [accounts, setAccounts] = useState<Pick<Data, "admins" | "logs">>({
    admins: [],
    logs: [],
  });
  const refreshSeq = useRef(0);
  const dirty = !!filters || !!settings;
  async function load() {
    const d: Data = await api("load");
    offset.current = d.now - Date.now();
    setData(d);
    setNow(d.now);
  }
  async function refresh() {
    const id = ++refreshSeq.current;
    setSource("loading");
    try {
      const r = await api("refresh");
      if (id !== refreshSeq.current) return;
      setData((d) => d && { ...d, items: r.items });
      setSource(r.stale ? "cached" : "fresh");
    } catch {
      if (id === refreshSeq.current) setSource("failed");
    }
  }
  function connect() {
    setOnline(undefined);
    api("connection")
      .then((x) => setOnline(x.online))
      .catch(() => setOnline(false));
  }
  useEffect(() => {
    let active = true;
    setDark(document.documentElement.dataset.theme !== "light");
    try {
      setRail(localStorage.getItem("cn-rail") === "1");
    } catch {}
    load()
      .then(() => {
        if (active) {
          connect();
          refresh();
        }
      })
      .catch((e) => {
        if (e.message !== "Access denied")
          setLoginError("The service is unavailable. Try again.");
      })
      .finally(() => setReady(true));
    return () => {
      active = false;
    };
  }, []);
  // Recompute from the server clock so a suspended tab never replays missed ticks.
  useEffect(() => {
    if (!ready || !data) return;
    let timer: ReturnType<typeof setTimeout>;
    const tick = () => {
      clearTimeout(timer);
      const ms = Date.now() + offset.current;
      setNow(ms);
      const period = preview ? 1000 : 60000;
      timer = setTimeout(tick, period - (ms % period) + 10);
    };
    tick();
    document.addEventListener("visibilitychange", tick);
    return () => {
      clearTimeout(timer);
      document.removeEventListener("visibilitychange", tick);
    };
  }, [ready, data?.now, preview]);
  const dateKey = day(now),
    previousDay = useRef("");
  useEffect(() => {
    if (!data) return;
    if (previousDay.current && previousDay.current !== dateKey) refresh();
    previousDay.current = dateKey;
  }, [dateKey, !!data]);
  useEffect(() => {
    if (!dirty) return;
    const warn = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = true;
    };
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [dirty]);
  useEffect(() => {
    if (notice?.type !== "success") return;
    const t = setTimeout(() => setNotice(undefined), 5000);
    return () => clearTimeout(t);
  }, [notice]);
  const [revision, bump] = useState(0);
  useEffect(() => {
    if (page < 3) return;
    let active = true;
    const target = page === 3 ? "history" : "accounts";
    setIssue("");
    setPanel(target);
    api(target)
      .then((r) => {
        if (active) {
          if (target === "history") setHistory(r.runs);
          else setAccounts(r);
        }
      })
      .catch(() => {
        if (active) setIssue("Unable to load records.");
      })
      .finally(() => {
        if (active) setPanel(undefined);
      });
    return () => {
      active = false;
    };
  }, [page, revision]);
  async function run(name: string, fn: () => Promise<void>) {
    if (lock.current) return;
    lock.current = true;
    setTask(name);
    try {
      await fn();
    } catch (e) {
      if (name === "send") {
        setPreview(undefined);
        setNotice({
          type: "warning",
          text: "Delivery unconfirmed. Check Discord before retrying.",
          history: true,
        });
      } else {
        setRemove("");
        setPreview(undefined);
        setNotice({
          type: "error",
          text: e instanceof Error ? e.message : "Request failed.",
        });
      }
    } finally {
      lock.current = false;
      setTask("");
    }
  }
  function theme() {
    const next = dark ? "light" : "dark";
    setDark(!dark);
    document.documentElement.dataset.theme = next;
    remember("cn-theme", next);
  }
  function navigate(i: number) {
    setMenu(false);
    setPage(i);
    document.querySelector("main")?.scrollIntoView?.({ block: "start" });
  }
  function save(action: string, value: unknown) {
    run(action, async () => {
      await api(action, value);
      if (action === "settings")
        setS((current) => (current === value ? undefined : current));
      if (action === "filters")
        setF((current) => (current === value ? undefined : current));
      setRemove("");
      setLogin("");
      if (page === 4) bump((v) => v + 1);
      try {
        await load();
        setNotice({ type: "success", text: "Changes saved." });
      } catch {
        setNotice({
          type: "warning",
          text: "Saved. Reload to see the latest settings.",
        });
      }
      if (action === "filters") await refresh();
    });
  }
  const previewOrigin = useRef<HTMLElement | null>(null);
  useEffect(() => {
    if (!preview && !busy && previewOrigin.current) {
      previewOrigin.current.focus();
      previewOrigin.current = null;
    }
  }, [preview, busy]);
  function open(send: boolean) {
    if (!preview) previewOrigin.current = document.activeElement as HTMLElement;
    run(send ? "notify" : "preview", async () => {
      const p = await api("preview");
      setConfirm(send);
      setPreview(p);
    });
  }
  function send() {
    run("send", async () => {
      const r = await api("send", preview);
      setPreview(undefined);
      if (r.result !== "Sent") throw Error();
      setNotice({ type: "success", text: "Sent to Discord." });
      await load().catch(() =>
        setNotice({
          type: "warning",
          text: "Sent to Discord. Reload to update the activity list.",
          history: true,
        }),
      );
    });
  }
  if (!ready)
    return (
      <main className="welcome">
        <section className="login" role="status">
          {brand}
          <div className="skeleton" />
          Loading dashboard…
        </section>
      </main>
    );
  if (!data)
    return (
      <main className="welcome">
        <section className="login">
          {brand}
          <div className="art">
            <Signal />
          </div>
          <h1>Admin sign in</h1>
          <p>Manage contest alerts for your Discord server.</p>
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
          {loginError && (
            <p role="alert">
              {loginError}{" "}
              <button className="link" onClick={() => location.reload()}>
                Retry
              </button>
            </p>
          )}
          <small>
            <ShieldCheck />
            Approved administrators only
          </small>
        </section>
      </main>
    );

  const { user, runs } = data,
    f = filters ?? data.f,
    s = settings ?? data.s;
  const upcoming = selected(data.items, data.f, now + 1);
  const expired = preview && preview.expires <= now;
  const title = nav[page];
  const navigation = (
    <>
      <nav aria-label="Main">
        {nav.map((n, i) => {
          const Icon = icons[i];
          return (
            <button
              key={n}
              aria-label={n}
              title={n}
              aria-current={page === i ? "page" : undefined}
              onClick={() => navigate(i)}
            >
              <Icon />
              <span>{n}</span>
              {((i === 1 && filters) || (i === 2 && settings)) && (
                <sup aria-label="Unsaved changes">●</sup>
              )}
            </button>
          );
        })}
      </nav>
      <footer>
        <div className="avatar">{user.login.slice(0, 2).toUpperCase()}</div>
        <div>
          <strong>{user.login}</strong>
          <p>{user.owner ? "Owner" : "Admin"}</p>
        </div>
        <button
          className="icon"
          title="Sign out"
          aria-label="Sign out"
          disabled={busy}
          onClick={() => {
            if (
              !dirty ||
              window.confirm("Discard unsaved changes and sign out?")
            )
              run("logout", async () => {
                await api("logout");
                location.assign("/");
              });
          }}
        >
          <LogOut />
        </button>
      </footer>
    </>
  );
  function records(rows: Run[]) {
    return rows.length ? (
      rows.map((r) => (
        <details key={r.id}>
          <summary>
            <ChevronRight />
            <div>
              <strong>{r.kind}</strong>
              <p>
                {r.actor} · {r.count} {r.count === 1 ? "contest" : "contests"}
              </p>
            </div>
            <time>{label(Date.parse(r.created), true)} BDT</time>
            <span
              className={
                "badge " +
                (r.status === "Sent"
                  ? "positive"
                  : r.status === "Failed"
                    ? "negative"
                    : "")
              }
            >
              {r.status}
            </span>
          </summary>
          {r.error && <p className="negative">{r.error}</p>}
          {r.message && <Message parts={[r.message]} />}
        </details>
      ))
    ) : (
      <p className="empty">
        {page === 3 && search
          ? "No matching deliveries."
          : "No deliveries yet."}
      </p>
    );
  }
  function saveBar(kind: "settings" | "filters") {
    const draft = kind === "settings" ? settings : filters;
    return (
      <div className="actions saves">
        <small>{draft ? "Unsaved changes" : "All changes saved"}</small>
        <B
          disabled={busy || !draft}
          onClick={() =>
            kind === "settings" ? setS(undefined) : setF(undefined)
          }
        >
          Discard
        </B>
        <B
          variant="primary"
          disabled={busy || !draft || (!s.clock && kind === "settings")}
          onClick={() => save(kind, draft)}
        >
          {busy
            ? "Saving…"
            : kind === "settings"
              ? "Save Changes"
              : "Save Preferences"}
        </B>
      </div>
    );
  }
  const previewBtn = (
    <B disabled={busy} onClick={() => open(false)}>
      <Eye />
      {task === "preview" ? "Preparing…" : "Preview Message"}
    </B>
  );
  return (
    <div className={"shell " + (rail ? "rail" : "")}>
      <aside>
        {brand}
        {navigation}
        <button
          className="rail-toggle"
          aria-label={rail ? "Expand sidebar" : "Collapse sidebar"}
          title={rail ? "Expand sidebar" : "Collapse sidebar"}
          onClick={() => {
            setRail(!rail);
            remember("cn-rail", rail ? "0" : "1");
          }}
        >
          {rail ? <PanelLeftOpen /> : <PanelLeftClose />}
          <span>Collapse sidebar</span>
        </button>
      </aside>
      {menu && (
        <Modal title="Contest Notifier" sheet close={() => setMenu(false)}>
          {navigation}
        </Modal>
      )}
      <main className="content">
        <div className="top">
          <button
            className="icon hamburger"
            aria-label="Open navigation"
            onClick={() => setMenu(true)}
          >
            <Menu />
          </button>
          <span className="line">
            <Hash />
            <a href="/" title="Open public overview">
              Public view
            </a>
          </span>
          <button
            className={"connection " + (online ? "positive" : "")}
            onClick={connect}
            aria-label="Recheck Discord connection"
            title="Recheck Discord connection"
          >
            {online ? (
              <CircleCheck />
            ) : online === false ? (
              <TriangleAlert />
            ) : (
              <Radio />
            )}{" "}
            <span>Discord </span>
            {online === undefined
              ? "Checking…"
              : online
                ? "Connected"
                : "Unavailable"}
          </button>
          <button
            className="icon"
            aria-label={dark ? "Use light theme" : "Use dark theme"}
            onClick={theme}
          >
            {dark ? <Sun /> : <Moon />}
          </button>
        </div>
        <header>
          <div>
            <h1>{title}</h1>
            <p>
              {
                [
                  new Date(now).toLocaleDateString("en-GB", {
                    timeZone: "Asia/Dhaka",
                    weekday: "long",
                    day: "numeric",
                    month: "long",
                    year: "numeric",
                  }) + " · BDT",
                  "These choices control the Discord digest for #contest-alerts.",
                  "Manage scheduling and appearance.",
                  "Search the latest 500 deliveries. Times in BDT.",
                  "Manage approved GitHub accounts and review changes.",
                ][page]
              }
            </p>
          </div>
          {page === 0 && (
            <div className="actions">
              {previewBtn}
              <B variant="primary" disabled={busy} onClick={() => open(true)}>
                <Send />
                {task === "notify" ? "Preparing…" : "Notify Now"}
              </B>
            </div>
          )}
        </header>
        {notice && (
          <div
            className={"notice " + notice.type}
            role={notice.type === "success" ? "status" : "alert"}
          >
            {notice.type === "success" ? (
              <CircleCheck />
            ) : notice.type === "warning" ? (
              <TriangleAlert />
            ) : (
              <CircleAlert />
            )}
            <div>
              {notice.text}{" "}
              {notice.history && (
                <button className="link" onClick={() => navigate(3)}>
                  View history
                </button>
              )}
            </div>
            <button
              className="icon"
              aria-label="Dismiss notification"
              onClick={() => setNotice(undefined)}
            >
              <X />
            </button>
          </div>
        )}
        {page === 0 && (
          <>
            {(source === "cached" || source === "failed") && (
              <div className="notice warning" role="alert">
                <TriangleAlert />
                {source === "cached"
                  ? "Showing cached contest data."
                  : "Could not verify the latest schedule. Previous results may be outdated."}
                <button className="link" onClick={refresh}>
                  Retry
                </button>
              </div>
            )}
            <Summary
              items={upcoming}
              now={now}
              s={data.s}
              automatic={data.automatic}
              last={data.last ?? runs.find((r) => r.status === "Sent")?.created}
              settings={() => navigate(2)}
              waiting={source === "loading"}
              unavailable={source === "failed"}
            />
            <Agenda
              items={upcoming}
              now={now}
              refresh={refresh}
              busy={source === "loading"}
              missing={source === "failed"}
            />
            <section>
              <div className="bar">
                <h2>Recent deliveries</h2>
                <button className="link" onClick={() => navigate(3)}>
                  View history <ChevronRight />
                </button>
              </div>
              {records(runs.slice(0, 4))}
            </section>
          </>
        )}
        {page === 1 && (
          <>
            <div className="columns">
              {platforms.map((p) => {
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
                    <div className="line">
                      <PlatformMark p={p} />
                      <Toggle
                        text={names[p]}
                        on={!!f[p]}
                        set={(v) =>
                          setF({
                            ...f,
                            [p]: v,
                            categories:
                              v && !keys.some((k) => f.categories.includes(k))
                                ? [...f.categories, ...keys]
                                : f.categories,
                          })
                        }
                      />
                    </div>
                    <div className="bar">
                      <small>
                        {keys.filter((k) => f.categories.includes(k)).length} of{" "}
                        {keys.length} selected
                      </small>
                      <div className="line">
                        <button
                          className="link"
                          disabled={!f[p]}
                          onClick={() => change(keys, keys)}
                        >
                          Select all
                        </button>
                        <button
                          className="link"
                          disabled={!f[p]}
                          onClick={() => change([], keys)}
                        >
                          Clear all
                        </button>
                      </div>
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
            {saveBar("filters")}
          </>
        )}
        {page === 2 && (
          <>
            <section>
              <h2>Daily digest</h2>
              <Toggle
                text="Enable automation"
                on={s.enabled}
                set={(enabled) => setS({ ...s, enabled })}
              />
              <p>Notify Now remains available while paused.</p>
              <label className="bar field">
                Notification time
                <input
                  required
                  type="time"
                  value={s.clock}
                  onChange={(e) => setS({ ...s, clock: e.target.value })}
                />
              </label>
              <p>
                Asia/Dhaka · UTC+6{" "}
                {s.enabled &&
                  s.clock &&
                  " · Next run " +
                    label(nextTime(s, now, data.automatic), true)}
              </p>
              <Toggle
                text="Send a message on days without contests"
                on={s.empty}
                set={(empty) => setS({ ...s, empty })}
              />
              <p>
                {s.empty
                  ? "“There is no contest today.”"
                  : "Skip days without matching contests."}
              </p>
              {saveBar("settings")}
            </section>
            <section>
              <h2>Appearance</h2>
              <Toggle text="Dark theme on this device" on={dark} set={theme} />
            </section>
            <section className="bar">
              <div>
                <h2>Discord preview</h2>
                <p>Uses saved preferences and the current time.</p>
              </div>
              {previewBtn}
            </section>
          </>
        )}
        {page >= 3 &&
          (issue ? (
            <section role="alert">
              {issue}{" "}
              <button className="link" onClick={() => bump((v) => v + 1)}>
                Retry
              </button>
            </section>
          ) : panel ? (
            <div
              className="skeleton"
              role="status"
              aria-label="Loading records"
            />
          ) : page === 3 ? (
            <section>
              <label>
                Search deliveries
                <input
                  type="search"
                  placeholder="Contest, date, status or administrator"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>
              {records(
                history.filter((r) =>
                  JSON.stringify(r)
                    .toLowerCase()
                    .includes(search.toLowerCase()),
                ),
              )}
            </section>
          ) : (
            <>
              <section>
                <h2>Approved accounts</h2>
                {accounts.admins.map((a) => (
                  <div className="account" key={a.id}>
                    <div className="avatar">
                      {a.login.slice(0, 2).toUpperCase()}
                    </div>
                    <strong>{a.login}</strong>
                    {a.owner ? "Owner" : "Admin"}
                    {user.owner && !a.owner && (
                      <button
                        className="icon negative"
                        aria-label={"Remove " + a.login}
                        disabled={busy}
                        onClick={() => setRemove(a.login)}
                      >
                        <Trash2 />
                      </button>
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
                    <label>
                      GitHub username
                      <input
                        required
                        pattern="[a-zA-Z0-9\-]{1,39}"
                        value={login}
                        onChange={(e) => setLogin(e.target.value)}
                      />
                    </label>
                    <B variant="primary" disabled={busy}>
                      Add admin
                    </B>
                  </form>
                )}
              </section>
              <section>
                <h2>Activity log</h2>
                {accounts.logs.map((l, i) => (
                  <div className="account" key={i}>
                    <div>
                      {l.action}
                      <p>{l.actor}</p>
                    </div>
                    <small>{label(Date.parse(l.created), true)} BDT</small>
                  </div>
                ))}
                {!accounts.logs.length && <p>No changes recorded.</p>}
              </section>
            </>
          ))}
      </main>
      {remove && (
        <Modal
          title={"Remove " + remove + "?"}
          locked={busy}
          close={() => setRemove("")}
        >
          <p>This account will lose dashboard access.</p>
          <div className="actions">
            <B disabled={busy} onClick={() => setRemove("")}>
              Cancel
            </B>
            <B
              disabled={busy}
              className="negative"
              onClick={() => save("remove", remove)}
            >
              Remove admin
            </B>
          </div>
        </Modal>
      )}
      {preview && (
        <Modal
          title={confirm ? "Send Notification Now" : "Message preview"}
          locked={busy}
          close={() => setPreview(undefined)}
        >
          <p>
            #contest-alerts · {preview.count}{" "}
            {preview.count === 1 ? "contest" : "contests"}
          </p>
          {preview.already && (
            <p className="warn">A notification was already sent today.</p>
          )}
          {preview.stale && <p className="warn">Includes cached data.</p>}
          <Message parts={preview.parts} />
          <p>
            {expired
              ? "Preview expired. Refresh before sending."
              : preview.expires
                ? "Valid for " +
                  Math.ceil((preview.expires - now) / 1000) +
                  "s · Uses saved preferences"
                : ""}
          </p>
          <div className="actions">
            <B disabled={busy} onClick={() => setPreview(undefined)}>
              Cancel
            </B>
            {expired && task !== "send" ? (
              <B
                variant="primary"
                disabled={busy}
                onClick={() => open(confirm)}
              >
                Refresh preview
              </B>
            ) : (
              confirm && (
                <B variant="primary" disabled={busy} onClick={send}>
                  {task === "send" ? "Sending…" : "Send to Discord"}
                </B>
              )
            )}
          </div>
        </Modal>
      )}
    </div>
  );
}

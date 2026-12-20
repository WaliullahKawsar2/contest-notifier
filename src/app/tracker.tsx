"use client";
import { Dropdown } from "../components/ui/select";
import Link from "next/link";

import { useState, useEffect, useRef } from "react";
import {
  Radio,
  Sun,
  Moon,
  Bookmark,
  BookmarkCheck,
  Search,
  CalendarPlus,
  ChevronLeft,
  ChevronRight,
  ArrowUpRight,
  Download,
  Copy,
  TriangleAlert,
  Shield,
  Ellipsis,
} from "lucide-react";
import {
  groups,
  names,
  platforms,
  selected,
  type Contest,
} from "../lib/engine";
import {
  defaults,
  readPrefs,
  writePrefs,
  localDay,
  shift,
  matches,
  overlaps,
  google,
  ics,
  zones,
  schema,
  type Feed,
  type Personal,
} from "../lib/personal";
import { Signal, countdown, PlatformMark } from "./schedule";
import { Modal } from "./modal";
import { Button as B } from "../components/ui/button";
import "./public.css";

function download(name: string, type: string, content: string) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(new Blob([content], { type }));
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const rangeOptions = ["All upcoming", "Today", "Tomorrow", "This week"];
const dateText = (
  d: string,
  opts: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
  },
) => new Date(d).toLocaleDateString("en-GB", { timeZone: "UTC", ...opts });
function Calendar({
  days,
  current,
  pick,
  choose,
}: {
  days: string[];
  current: string;
  pick: string;
  choose: (d: string) => void;
}) {
  const [month, setMonth] = useState("");
  const first = (month || current).slice(0, 7) + "-01";
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const grid = useRef<HTMLDivElement>(null);
  function move(d: string) {
    setMonth(d);
    requestAnimationFrame(() =>
      grid.current
        ?.querySelector<HTMLButtonElement>('[data-day="' + d + '"]')
        ?.focus(),
    );
  }
  return (
    <section className="month">
      <div className="bar">
        <h2>{dateText(first, { month: "long", year: "numeric" })}</h2>
        <div className="line">
          <button
            className="icon"
            aria-label="Previous month"
            onClick={() => setMonth(shift(first, -1))}
          >
            <ChevronLeft />
          </button>
          <button
            className="icon"
            aria-label="Next month"
            onClick={() => setMonth(shift(first, 32))}
          >
            <ChevronRight />
          </button>
        </div>
      </div>
      <div className="days" ref={grid}>
        {["Mo", "Tu", "We", "Th", "Fr", "Sa", "Su"].map((t) => (
          <small key={t}>{t}</small>
        ))}
        {Array.from({ length: 31 }, (_, i) => {
          const d = shift(first, i);
          if (d.slice(0, 7) !== first.slice(0, 7)) return null;
          const n = days.filter((day) => day === d).length;
          return (
            <button
              key={d}
              data-day={d}
              aria-label={d + " · " + n + " listed"}
              aria-current={current === d ? "date" : undefined}
              aria-pressed={d === pick}
              style={{ gridColumnStart: i ? undefined : offset + 1 }}
              onClick={() => choose(pick === d ? "All upcoming" : d)}
              onKeyDown={(e) => {
                const step = (
                  {
                    ArrowUp: -7,
                    ArrowDown: 7,
                    ArrowLeft: -1,
                    ArrowRight: 1,
                  } as Record<string, number>
                )[e.key];
                if (step) {
                  e.preventDefault();
                  move(shift(d, step));
                }
              }}
            >
              {i + 1}
              {n > 0 && <sup>{n}</sup>}
            </button>
          );
        })}
      </div>
      <div className="bar">
        <button
          className="link"
          onClick={() => {
            setMonth(current);
            choose("Today");
          }}
        >
          Today
        </button>
        <small>Counts follow your filters</small>
      </div>
    </section>
  );
}
function Options({
  prefs,
  save,
  report,
}: {
  prefs: Personal;
  save: (v: Personal) => void;
  report: (t: string) => void;
}) {
  const [draft, set] = useState(prefs);
  const f = draft.filters;
  function change(p: keyof typeof groups, enabled: boolean, values?: string[]) {
    const cats = Object.keys(groups[p]);
    const categories = values
      ? [...f.categories.filter((k) => !cats.includes(k)), ...values]
      : f.categories;
    set({ ...draft, filters: { ...f, [p]: enabled, categories } });
  }
  async function restore(file: File) {
    try {
      if (file.size > 2000000) throw Error();
      const v = schema.parse(JSON.parse(await file.text()));
      if (
        window.confirm(
          "Replace this browser’s preferences and bookmarks with the imported backup?",
        )
      ) {
        set(v);
        save(v);
      }
    } catch {
      report("Invalid backup. Choose a Contest Notifier JSON file under 2 MB.");
    }
  }
  return (
    <>
      <header>
        <div>
          <h1>Preferences</h1>
          <p>Personalize this browser. Discord settings stay separate.</p>
        </div>
        <div className="actions">
          <B
            onClick={() => {
              const v = { ...defaults, bookmarks: prefs.bookmarks };
              set(v);
              save(v);
            }}
          >
            Restore Defaults
          </B>
          <B
            variant="primary"
            onClick={() => save({ ...draft, bookmarks: prefs.bookmarks })}
          >
            Save Preferences
          </B>
        </div>
      </header>
      <section className="profile-fields">
        <label>
          Time zone
          <Dropdown
            label="Time zone"
            value={draft.timezone}
            options={zones.map((z) => [z, z] as const)}
            onChange={(timezone) => set({ ...draft, timezone })}
          />
        </label>
        <label>
          Clock
          <Dropdown<Personal["format"]>
            label="Clock"
            value={draft.format}
            options={[
              ["12", "12-hour"],
              ["24", "24-hour"],
            ]}
            onChange={(format) => set({ ...draft, format })}
          />
        </label>
        <label>
          Theme
          <Dropdown<Personal["theme"]>
            label="Theme"
            value={draft.theme}
            options={[
              ["dark", "Dark"],
              ["light", "Light"],
            ]}
            onChange={(theme) => set({ ...draft, theme })}
          />
        </label>
      </section>
      <div className="profile-grid">
        {platforms.map((p) => {
          const keys = Object.keys(groups[p]);
          const chosen = keys.filter((k) => f.categories.includes(k));
          return (
            <section key={p}>
              <div className="line">
                <PlatformMark p={p} />
                <label className="toggle">
                  {names[p]}
                  <input
                    type="checkbox"
                    role="switch"
                    checked={f[p]}
                    onChange={(e) =>
                      change(
                        p,
                        e.target.checked,
                        e.target.checked && !chosen.length ? keys : undefined,
                      )
                    }
                  />
                </label>
              </div>
              <div className="bar">
                <small>
                  {chosen.length} of {keys.length} selected
                </small>
                <div className="line">
                  <button
                    className="link"
                    onClick={() => change(p, true, keys)}
                  >
                    Select All
                  </button>
                  <button className="link" onClick={() => change(p, false, [])}>
                    Clear All
                  </button>
                </div>
              </div>
              {Object.entries(groups[p]).map(([k, n]) => (
                <label className="choice" key={k}>
                  <input
                    type="checkbox"
                    checked={chosen.includes(k)}
                    disabled={!f[p]}
                    onChange={(e) =>
                      change(
                        p,
                        true,
                        e.target.checked
                          ? [...chosen, k]
                          : chosen.filter((x) => x !== k),
                      )
                    }
                  />
                  {n}
                </label>
              ))}
            </section>
          );
        })}
        <section>
          <h2>Browser backup</h2>
          <p>
            Export settings and bookmarks together. Clearing browser data
            removes your saved contests.
          </p>
          <div className="actions">
            <B
              onClick={() =>
                download(
                  "contest-notifier.json",
                  "application/json",
                  JSON.stringify(prefs, null, 2),
                )
              }
            >
              <Download />
              Export saved data
            </B>
            <label>
              Import backup
              <input
                type="file"
                accept=".json,application/json"
                onChange={(e) => {
                  const file = e.target.files?.[0];
                  if (file) restore(file);
                  e.target.value = "";
                }}
              />
            </label>
          </div>
        </section>
      </div>
      <div className="actions saves">
        <small>Changes apply to this browser only.</small>
        <B
          variant="primary"
          onClick={() => save({ ...draft, bookmarks: prefs.bookmarks })}
        >
          Save Preferences
        </B>
      </div>
    </>
  );
}

let session: Personal | undefined;
const memoryWarning =
  "Browser storage unavailable. Changes last only during this visit.";
export default function Tracker({
  view,
}: {
  view: "overview" | "bookmarks" | "preferences";
}) {
  const [prefs, setPrefs] = useState(defaults),
    [now, tick] = useState(0),
    [feeds, update] = useState<Feed[]>(),
    [failed, fail] = useState(false);
  const [message, report] = useState(""),
    [warning, warn] = useState(""),
    [detail, show] = useState<Contest>(),
    [query, search] = useState(""),
    [platform, filter] = useState(""),
    [range, pick] = useState(rangeOptions[0]);
  useEffect(() => {
    function restore() {
      try {
        const { result, warning } = readPrefs(localStorage);
        setPrefs(session || result);
        warn(session ? memoryWarning : warning);
      } catch {
        setPrefs(session || defaults);
        warn(memoryWarning);
      }
    }
    restore();
    const updateClock = () => tick(Date.now());
    updateClock();
    const clock =
      view === "preferences" ? undefined : setInterval(updateClock, 1000);
    document.addEventListener("visibilitychange", updateClock);
    const abort = new AbortController();
    async function refresh() {
      try {
        const r = await fetch("/api/contests", { signal: abort.signal });
        if (!r.ok) throw Error();
        const data = await r.json();
        update(data.feeds);
        fail(false);
      } catch {
        if (!abort.signal.aborted) fail(true);
      }
    }
    if (view !== "preferences") refresh();
    const timer = setInterval(() => {
      if (view !== "preferences") refresh();
    }, 600000);
    window.addEventListener("storage", restore);
    return () => {
      clearInterval(timer);
      clearInterval(clock);
      document.removeEventListener("visibilitychange", updateClock);
      abort.abort();
      window.removeEventListener("storage", restore);
    };
  }, [view]);
  useEffect(() => {
    if (now) document.documentElement.dataset.theme = prefs.theme;
  }, [prefs.theme, !!now]);
  useEffect(() => {
    if (message) {
      const id = setTimeout(() => report(""), 3500);
      return () => clearTimeout(id);
    }
  }, [message]);
  function save(v: Personal, msg = "Preferences saved") {
    setPrefs(v);
    try {
      writePrefs(localStorage, v, session ? undefined : prefs);
      session = undefined;
      warn("");
      report(msg);
    } catch {
      session = v;
      warn(memoryWarning);
    }
  }
  const { filters, bookmarks, timezone, format, theme } = prefs;
  const all = feeds?.flatMap((f) => f.items) ?? [];
  const saved = bookmarks
    .map((b) => all.find((c) => c.url === b.url) || b)
    .sort((a, b) => a.start - b.start);
  const day = (n: number) => localDay(n, timezone);
  const current = day(now);
  const clock = new Intl.DateTimeFormat(format === "12" ? "en-US" : "en-GB", {
    timeZone: timezone,
    hour: "2-digit",
    minute: "2-digit",
    hour12: format === "12",
  });
  const when = (c: Contest) =>
    dateText(day(c.start), {
      weekday: "short",
      month: "short",
      day: "numeric",
      ...(day(c.start).slice(0, 4) !== current.slice(0, 4)
        ? { year: "numeric" }
        : {}),
    }) +
    " · " +
    clock.format(c.start);
  const upcoming = selected(all, filters, now + 1);
  const next = upcoming[0];
  const filtered = upcoming.filter(
    (c) =>
      (!platform || c.platform === platform) &&
      c.title.toLowerCase().includes(query.trim().toLowerCase()),
  );
  const list = filtered.filter((c) => matches(day(c.start), current, range));
  const active = feeds?.filter((f) => filters[f.platform]) || [];
  const problem = active.filter((f) => f.status !== "fresh");
  function star(c: Contest, full = false) {
    const on = bookmarks.some((b) => b.url === c.url);
    function toggle() {
      const res = schema.shape.bookmarks.safeParse(
        on ? saved.filter((b) => b.url !== c.url) : [...saved, c],
      );
      if (res.success)
        save(
          { ...prefs, bookmarks: res.data },
          on ? "Bookmark removed" : "Saved to My Contests",
        );
      else
        report(
          "Unable to save this contest. Check your bookmark limit or contest link.",
        );
    }
    return (
      <button
        className={full ? "btn outline-btn" : "icon"}
        aria-pressed={on}
        aria-label={(on ? "Remove bookmark for " : "Bookmark ") + c.title}
        onClick={toggle}
      >
        {on ? <BookmarkCheck /> : <Bookmark />}
        {full && (on ? "Saved" : "Bookmark")}
      </button>
    );
  }
  function row(c: Contest) {
    const conflict =
      c.end &&
      c.end > now &&
      saved.some((b) => b.end && b.end > now && overlaps(b, c)) &&
      saved.some((b) => b.url === c.url);
    return (
      <div className="contest-line" key={c.url}>
        <PlatformMark p={c.platform} />
        <div>
          <a href={c.url} target="_blank" rel="noopener noreferrer">
            {c.title} <ArrowUpRight />
          </a>
          <p>
            {names[c.platform]} ·{" "}
            {c.duration
              ? Math.round(c.duration / 60) + " min"
              : "Duration unknown"}
            {conflict && (
              <strong className="clash"> · Overlaps another bookmark</strong>
            )}
          </p>
        </div>
        <div className="timing">
          <time dateTime={new Date(c.start).toISOString()}>{when(c)}</time>
          {c.start > now && <p>In {countdown(c.start - now)}</p>}
        </div>
        <div className="line">
          {star(c)}
          <button
            className="icon"
            aria-label={"Calendar and sharing for " + c.title}
            onClick={() => show(c)}
          >
            <Ellipsis />
          </button>
        </div>
      </div>
    );
  }
  function group(title: string, items: Contest[]) {
    return (
      !!items.length && (
        <section className="saved-group">
          <h2>
            {title} · {items.length}
          </h2>
          {items.map((c) => row(c))}
        </section>
      )
    );
  }
  const nav = [
    ["overview", "/", "Overview"],
    ["bookmarks", "/bookmarks", "My Contests"],
    ["preferences", "/preferences", "Preferences"],
  ];
  return (
    <div className="tracker">
      <div className="mast">
        <div className="wrap bar">
          <Link className="brand" href="/">
            <span>
              <Radio />
            </span>
            Contest Notifier
          </Link>
          <div role="navigation">
            {nav.map(([key, path, label]) => (
              <Link
                key={key}
                href={path}
                aria-current={view === key ? "page" : undefined}
              >
                {label}
              </Link>
            ))}
          </div>
          <div className="line">
            {view !== "preferences" && (
              <button
                className="icon"
                aria-label="Toggle theme"
                disabled={!now}
                onClick={() =>
                  save(
                    { ...prefs, theme: theme === "dark" ? "light" : "dark" },
                    "",
                  )
                }
              >
                {theme === "dark" ? <Sun /> : <Moon />}
              </button>
            )}
            <Link href="/admin" className="login-link">
              <Shield /> Admin Login
            </Link>
          </div>
        </div>
      </div>
      <div className="wrap public-body" role="main">
        {message && (
          <div className="notice feedback" role="status">
            {message}
          </div>
        )}
        {warning && <p role="alert">{warning}</p>}
        {failed && (
          <p className="notice" role="alert">
            Couldn’t refresh contests. Displayed times may be out of date.{" "}
            <button className="link" onClick={() => location.reload()}>
              Retry
            </button>
          </p>
        )}
        {!now ? (
          <p role="status">Loading your preferences…</p>
        ) : view === "preferences" ? (
          <Options prefs={prefs} save={save} report={report} />
        ) : view === "bookmarks" ? (
          <>
            <header>
              <div>
                <h1>My Contests</h1>
                <p>
                  Bookmarks stay in this browser, even when you change filters.
                  Times in {timezone}.
                </p>
              </div>
              <Link href="/" className="link">
                Browse contests
              </Link>
            </header>
            {!saved.length && (
              <section className="empty">
                <h2>No bookmarks yet</h2>
                <p>Use the bookmark button on a contest to save it here.</p>
              </section>
            )}
            {group(
              "Upcoming",
              saved.filter((c) => c.start > now),
            )}
            {group(
              "In progress",
              saved.filter((c) => c.start <= now && c.end && c.end > now),
            )}
            {group(
              "Started · end time unknown",
              saved.filter((c) => c.start <= now && !c.end),
            )}
            {group(
              "Completed",
              saved.filter((c) => c.end && c.end <= now).reverse(),
            )}
          </>
        ) : !feeds && !failed ? (
          <p role="status">Loading upcoming contests…</p>
        ) : (
          <>
            {!!problem.length && (
              <div className="notice">
                <TriangleAlert />
                {problem
                  .map(
                    (f) =>
                      names[f.platform] +
                      (f.status === "stale"
                        ? " is showing cached data"
                        : " is unavailable"),
                  )
                  .join(" · ")}
              </div>
            )}
            {next ? (
              <section className="hero spotlight">
                <Signal />
                <div className="line kicker">
                  Next contest <span> / </span>
                  {names[next.platform]}
                </div>
                <h1>{next.title}</h1>
                <div className="line start">
                  <strong role="timer">{countdown(next.start - now)}</strong>
                  <time>
                    {when(next)} · {timezone}
                  </time>
                </div>
                <div className="actions">
                  <B asChild variant="primary">
                    <a
                      href={next.url}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      View contest <ArrowUpRight />
                    </a>
                  </B>
                  {star(next, true)}
                  <B variant="ghost" onClick={() => show(next)}>
                    <CalendarPlus /> Calendar & share
                  </B>
                </div>
              </section>
            ) : (
              <section className="hero">
                <Signal />
                <h1>
                  {failed || problem.length
                    ? "Schedule incomplete"
                    : "No upcoming matches"}
                </h1>
                <Link href="/preferences" className="link">
                  Choose platforms and categories
                </Link>
              </section>
            )}
            <div className="public-grid">
              <section className="schedule-list">
                <div className="bar">
                  <h2>Upcoming contests</h2>
                  <small>{timezone}</small>
                </div>
                <div className="tools">
                  <label>
                    <Search />
                    <input
                      type="search"
                      placeholder="Search contests"
                      aria-label="Search contests"
                      value={query}
                      onChange={(e) => search(e.target.value)}
                    />
                  </label>
                  <Dropdown
                    label="Platform"
                    value={platform || "all"}
                    options={[
                      ["all", "All platforms"],
                      ...platforms
                        .filter((p) => filters[p])
                        .map((p) => [p, names[p]] as const),
                    ]}
                    onChange={(p) => filter(p === "all" ? "" : p)}
                  />
                </div>
                <div className="ranges">
                  {rangeOptions.map((r) => (
                    <button
                      key={r}
                      aria-pressed={range === r}
                      onClick={() => pick(r)}
                    >
                      {r}
                    </button>
                  ))}
                </div>
                {!rangeOptions.includes(range) && (
                  <div className="bar">
                    <strong>{dateText(range)}</strong>
                    <button
                      className="link"
                      onClick={() => pick(rangeOptions[0])}
                    >
                      Clear date
                    </button>
                  </div>
                )}
                {list.length ? (
                  list.map((c) => row(c))
                ) : (
                  <div className="empty">
                    <p>
                      {problem.length || failed
                        ? "No matches in available results"
                        : "No contests match your filters"}
                    </p>
                    <Link className="link" href="/preferences">
                      Edit preferences
                    </Link>
                  </div>
                )}
              </section>
              <div className="month-stack">
                <Calendar
                  days={filtered.map((c) => day(c.start))}
                  current={current}
                  pick={range}
                  choose={pick}
                />
                <section className="sources">
                  <div className="bar">
                    <h2>Sources</h2>
                    <Link className="link" href="/preferences">
                      Customize
                    </Link>
                  </div>
                  <p>Last updated · {timezone}</p>
                  {active.map((f) => (
                    <div key={f.platform} className="bar">
                      <span>{names[f.platform]}</span>
                      <small>
                        {f.status === "fresh" ? "" : f.status + " "}
                        {f.fetched && clock.format(f.fetched)}
                      </small>
                    </div>
                  ))}
                </section>
              </div>
            </div>
          </>
        )}
        {detail && (
          <Modal title="Calendar & share" close={() => show(undefined)}>
            <h2>{detail.title}</h2>
            <p>
              {when(detail)} · {timezone}
            </p>
            <div className="actions">
              {detail.end ? (
                <>
                  <B asChild variant="primary">
                    <a
                      href={google(detail)!}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      Google Calendar <ArrowUpRight />
                    </a>
                  </B>
                  <B
                    onClick={() =>
                      download("contest.ics", "text/calendar", ics(detail))
                    }
                  >
                    <Download />
                    Download .ics
                  </B>
                </>
              ) : (
                <p>
                  Duration unknown. Calendar export and overlap checks are
                  unavailable.
                </p>
              )}
              <B
                onClick={async () => {
                  try {
                    await navigator.clipboard.writeText(
                      [
                        detail.title,
                        when(detail) + " · " + timezone,
                        detail.url,
                      ].join("\n"),
                    );
                    show(undefined);
                    report("Contest details copied");
                  } catch {
                    window.prompt(
                      "Copy contest details",
                      detail.title +
                        " · " +
                        when(detail) +
                        " · " +
                        timezone +
                        " " +
                        detail.url,
                    );
                  }
                }}
              >
                <Copy />
                Copy details
              </B>
            </div>
          </Modal>
        )}
      </div>
    </div>
  );
}

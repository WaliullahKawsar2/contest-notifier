import { useRef, useState } from "react";
import {
  CodeXml,
  ChefHat,
  Hexagon,
  ArrowUpRight,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  Clock3,
  RefreshCw,
  List,
  Radio,
  Settings2,
  CheckCircle2,
  PauseCircle,
} from "lucide-react";
import {
  at,
  day,
  label,
  groups,
  type Contest,
  type Settings,
} from "../lib/engine";

import { names } from "../lib/engine";
export { names };
const DAY = 86400000;
export function date(
  ms: number,
  opts: Intl.DateTimeFormatOptions = {
    weekday: "short",
    day: "numeric",
    month: "short",
  },
) {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Dhaka",
    ...opts,
  }).format(ms);
}
export function countdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(seconds / 86400);
  const pad = (n: number) => String(n).padStart(2, "0");
  return (
    (days ? days + "d " : "") +
    pad(Math.floor(seconds / 3600) % 24) +
    "h " +
    pad(Math.floor(seconds / 60) % 60) +
    "m " +
    pad(seconds % 60) +
    "s"
  );
}
export function nextTime(s: Settings, now: number, automatic?: string) {
  const first = at(day(now), s.clock);
  return first + (first <= now || day(now) === automatic ? DAY : 0);
}
export function Signal() {
  return (
    <svg aria-hidden="true" viewBox="0 0 300 300" className="signal">
      <defs>
        <pattern id="dots" width="10" height="10" patternUnits="userSpaceOnUse">
          <circle cx="5" cy="5" r=".9" fill="currentColor" opacity=".23" />
        </pattern>
        <linearGradient id="sweep" x1="0" x2="1" y1="0" y2="1">
          <stop stopColor="currentColor" stopOpacity="0" />
          <stop offset="1" stopColor="currentColor" stopOpacity=".34" />
        </linearGradient>
      </defs>
      <rect width="300" height="300" fill="url(#dots)" />
      <g transform="translate(150 150)" fill="none" stroke="currentColor">
        {[32, 62, 92, 122, 148].map((r) => (
          <circle
            key={r}
            r={r}
            opacity=".27"
            strokeDasharray={r === 122 ? "2 4" : ""}
          />
        ))}
        <path d="M-150 0H150 M0 -150V150" opacity=".2" />
        <path
          d="M0 0L-24 -120A122 122 0 0 1 98 -73Z"
          stroke="none"
          fill="url(#sweep)"
        />
        <path d="M0 0L98 -73" opacity=".8" />
        {[
          [0, 0],
          [68, -51],
          [-50, 36],
          [22, 89],
          [-73, -64],
        ].map(([x, y], i) => (
          <g
            key={i}
            transform={"translate(" + x + " " + y + ")"}
            opacity={i < 2 ? 1 : 0.6}
          >
            <circle r={i === 1 ? 14 : 8} fill="currentColor" opacity=".18" />
            <circle r={i === 1 ? 5 : 3} fill="currentColor" />
          </g>
        ))}
      </g>
    </svg>
  );
}
export function PlatformMark({ p }: { p: Contest["platform"] }) {
  return (
    <span aria-hidden="true" className={"mark " + p}>
      {p === "cf" ? (
        <svg viewBox="0 0 24 24" fill="currentColor">
          <rect x="2" y="9" width="5" height="12" rx="1.4" />
          <rect x="9.5" y="3" width="5" height="18" rx="1.4" />
          <rect x="17" y="12" width="5" height="9" rx="1.4" />
        </svg>
      ) : p === "lc" ? (
        <CodeXml />
      ) : p === "cc" ? (
        <ChefHat />
      ) : p === "hr" ? (
        <Hexagon />
      ) : (
        <span>AC</span>
      )}
    </span>
  );
}
export function Summary({
  items,
  now,
  s,
  last,
  automatic,
  waiting,
  unavailable,
  settings,
}: {
  items: Contest[];
  now: number;
  s: Settings;
  last?: string;
  automatic?: string;
  waiting: boolean;
  unavailable: boolean;
  settings: () => void;
}) {
  const c = items[0],
    next = nextTime(s, now, automatic);
  return (
    <div className="summary split">
      <section className="hero">
        <Signal />
        <div className="kicker">
          <Radio />
          Next contest
        </div>
        {c ? (
          <>
            <a
              className="hero-title"
              href={c.url}
              target="_blank"
              rel="noreferrer"
            >
              {c.title} <ArrowUpRight />
            </a>
            <div className="meta">
              <span className={c.platform}>{names[c.platform]}</span>
              <span>
                {date(c.start)} · {label(c.start)} BDT
              </span>
            </div>
            <div className="count">
              <Clock3 /> Starts in{" "}
              <strong role="timer">{countdown(c.start - now)}</strong>
            </div>
          </>
        ) : waiting ? (
          <div className="skeleton" />
        ) : (
          <>
            <h2>
              {unavailable
                ? "Schedule unavailable"
                : "No matching contests ahead"}
            </h2>
            <p>
              {unavailable
                ? "Refresh to check the sources again."
                : "Check your preferences or refresh the schedule later."}
            </p>
          </>
        )}
      </section>
      <section className="delivery">
        <div className="bar">
          <h2>Daily notification</h2>
          <button
            className="icon"
            aria-label="Edit schedule"
            title="Edit schedule"
            onClick={settings}
          >
            <Settings2 />
          </button>
        </div>
        <div className="line">
          <strong className="big">{s.enabled ? label(next) : "Paused"}</strong>
          {s.enabled && <small>BDT</small>}
          <span className={"badge " + (s.enabled ? "positive" : "")}>
            {s.enabled ? <CheckCircle2 /> : <PauseCircle />}
            {s.enabled ? "Active" : "Paused"}
          </span>
        </div>
        <p>
          {s.enabled
            ? "Next run · " + date(next)
            : "Notify Now is still available."}
        </p>
        <div className="bar last">
          <small>Last sent</small>
          {last ? label(Date.parse(last), true) : "No deliveries yet"}
        </div>
      </section>
    </div>
  );
}
export function Agenda({
  items,
  now,
  refresh,
  busy,
  missing,
}: {
  items: Contest[];
  now: number;
  refresh: () => void;
  busy: boolean;
  missing: boolean;
}) {
  const [pick, setPick] = useState(""),
    [month, setMonth] = useState(""),
    [calendar, setCalendar] = useState(false);
  const grid = useRef<HTMLDivElement>(null);
  const current = day(now),
    first = at((month || current).slice(0, 7) + "-01", "00:00");
  const offset = new Date(first + 21600000).getUTCDay();
  const shown = items.filter((c) => !pick || day(c.start) === pick);
  function shift(dir: number) {
    setMonth(day(first + (dir < 0 ? -1 : 32) * DAY));
    setPick("");
  }
  function choose(d: string) {
    setPick(d);
    setMonth(d);
    setCalendar(false);
  }
  return (
    <div className={"split agenda " + (calendar ? "show-calendar" : "")}>
      <section className="list">
        <div className="bar">
          <h2>{pick ? date(at(pick, "00:00")) : "Upcoming contests"}</h2>
          <div className="line">
            {pick && (
              <button className="link" onClick={() => setPick("")}>
                Show all
              </button>
            )}
            <button
              className="icon mobile-calendar"
              aria-label="Show calendar"
              onClick={() => setCalendar(true)}
            >
              <CalendarDays />
            </button>
            <button
              className="icon"
              onClick={refresh}
              title="Refresh contests"
              aria-label="Refresh Contests"
              disabled={busy}
            >
              <RefreshCw className={busy ? "spin" : ""} />
            </button>
          </div>
        </div>
        <small role="status">
          {busy
            ? "Checking schedules…"
            : missing
              ? "Schedule data incomplete"
              : pick
                ? shown.length + " remaining on this date"
                : items.filter((c) => day(c.start) === current).length +
                  " remaining today"}{" "}
          · BDT
        </small>
        {shown.map((c) => (
          <a
            key={c.url}
            className="event"
            href={c.url}
            target="_blank"
            rel="noreferrer"
          >
            <PlatformMark p={c.platform} />
            <div>
              <strong>{c.title}</strong>
              <p>
                <span className={c.platform}>{names[c.platform]}</span> ·{" "}
                {
                  Object.entries(groups[c.platform]).find(
                    ([key]) => key === c.category,
                  )?.[1]
                }
              </p>
            </div>
            <time dateTime={new Date(c.start).toISOString()}>
              {label(c.start)}
              <small>
                {day(c.start) === current
                  ? "Today"
                  : date(c.start, { month: "short", day: "numeric" })}
              </small>
            </time>
            <ArrowUpRight />
          </a>
        ))}
        {!shown.length &&
          (busy ? (
            <div className="skeleton" />
          ) : (
            <p className="empty">
              {missing
                ? "Could not verify this schedule."
                : pick
                  ? "No remaining matches for this date."
                  : "No upcoming matches in the published schedules."}
            </p>
          ))}
      </section>
      <section className="calendar">
        <div className="bar">
          <h2>{date(first, { month: "long", year: "numeric" })}</h2>
          <div className="line">
            <button
              className="icon"
              aria-label="Previous month"
              onClick={() => shift(-1)}
            >
              <ChevronLeft />
            </button>
            <button
              className="icon"
              aria-label="Next month"
              onClick={() => shift(1)}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="days" ref={grid}>
          {["Su", "Mo", "Tu", "We", "Th", "Fr", "Sa"].map((d) => (
            <small key={d}>{d}</small>
          ))}
          {Array.from({ length: 31 }, (_, i) => {
            const d = day(first + i * DAY);
            if (d.slice(0, 7) !== day(first).slice(0, 7)) return null;
            const count = items.filter((c) => day(c.start) === d).length;
            return (
              <button
                key={d}
                style={{ gridColumnStart: i ? undefined : offset + 1 }}
                aria-pressed={pick === d}
                aria-current={current === d ? "date" : undefined}
                aria-label={
                  d +
                  " · " +
                  (missing ? "incomplete data" : count + " upcoming")
                }
                onClick={() => choose(d)}
                onKeyDown={(e) => {
                  const step = (
                    {
                      ArrowLeft: -1,
                      ArrowRight: 1,
                      ArrowUp: -7,
                      ArrowDown: 7,
                    } as Record<string, number>
                  )[e.key];
                  if (!step) return;
                  e.preventDefault();
                  const dest = day(first + (i + step) * DAY);
                  setMonth(dest);
                  requestAnimationFrame(() =>
                    grid.current
                      ?.querySelector<HTMLButtonElement>(
                        '[aria-label^="' + dest + '"]',
                      )
                      ?.focus(),
                  );
                }}
              >
                {i + 1}
                {count > 0 && <sup>{count}</sup>}
              </button>
            );
          })}
        </div>
        <div className="bar">
          <button className="link" onClick={() => choose(current)}>
            Today
          </button>
          <small>Upcoming · BDT</small>
          <button
            className="icon mobile-calendar"
            aria-label="Back to list"
            onClick={() => setCalendar(false)}
          >
            <List />
          </button>
        </div>
      </section>
    </div>
  );
}

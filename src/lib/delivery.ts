import { db } from "./auth";
import {
  Contest,
  Filters,
  Settings,
  day,
  at,
  format,
  today,
  due,
  Platform,
} from "./engine";
import { fetchSource } from "./sources";
import { createHmac, randomUUID } from "node:crypto";

export async function preferences() {
  const [s, f] = await Promise.all(
    ["settings", "contest_filters"].map((t) =>
      db().from(t).select("*").single().throwOnError(),
    ),
  );
  return { s: s.data as Settings, f: f.data as Filters };
}
export async function refresh(f: Filters) {
  const results = await Promise.all(
    (["cf", "ac"] as Platform[])
      .filter((p) => f[p])
      .map(async (platform) => {
        const { data: old } = await db()
          .from("contests")
          .select("*")
          .eq("platform", platform)
          .maybeSingle()
          .throwOnError();
        const recent = old && Date.now() - Date.parse(old.fetched) < 600000;
        try {
          const items = await fetchSource(platform);
          if (recent)
            for (const c of old.items as Contest[]) {
              if (
                c.start <= Date.now() &&
                c.start >= Date.now() - 600000 &&
                !items.some((x) => x.url === c.url)
              )
                items.push(c);
            }
          await db()
            .from("contests")
            .upsert({ platform, items, fetched: new Date().toISOString() })
            .throwOnError();
          return { items, stale: false };
        } catch {
          if (!recent) throw Error("Source unavailable");
          return { items: old.items as Contest[], stale: true };
        }
      }),
  );
  return {
    items: results.flatMap((x) => x.items),
    stale: results.some((x) => x.stale),
  };
}
export async function digest(f: Filters, from: number) {
  const { items, stale } = await refresh(f);
  const list = today(items, f, from);
  if (!list.length && stale) throw Error("Cannot verify empty schedule");
  return { parts: format(list), count: list.length, stale };
}
export type Digest = Awaited<ReturnType<typeof digest>>;
export function sign(id: string, actor: string, expires: number, d: Digest) {
  return createHmac("sha256", process.env.CRON_SECRET!)
    .update(JSON.stringify([id, actor, expires, d.parts, d.count, d.stale]))
    .digest("hex");
}
export function preview(actor: string, d: Digest, now: number) {
  const id = randomUUID(),
    expires = Math.min(now + 120000, at(day(now), "00:00") + 86400000);
  return { id, expires, ...d, signature: sign(id, actor, expires, d) };
}
const hook = () => process.env.DISCORD_WEBHOOK_URL;
export async function connected() {
  if (!hook()) return false;
  try {
    return (
      await fetch(hook()!, {
        cache: "no-store",
        signal: AbortSignal.timeout(5000),
      })
    ).ok;
  } catch {
    return false;
  }
}
export async function postPart(content: string) {
  if (!hook() || process.env.VERCEL_ENV === "preview")
    throw Error("Delivery disabled");
  for (let n = 0; n < 3; n++) {
    const res = await fetch(hook()! + "?wait=true", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        content,
        allowed_mentions: { parse: [] },
        flags: 4,
      }),
      signal: AbortSignal.timeout(7000),
      redirect: "error",
    });
    if (res.ok) return;
    if (res.status !== 429) throw Error("Discord rejected delivery");
    const delay = Number((await res.json()).retry_after);
    if (!Number.isFinite(delay) || delay > 5) break;
    await new Promise((r) => setTimeout(r, Math.max(500, delay * 1000)));
  }
  throw Error("Rate limited");
}
export async function deliver(
  id: string,
  actor: string,
  d: Digest,
  skip = false,
) {
  const table = () => db().from("notification_runs");
  const { error } = await table().insert({
    id,
    actor,
    kind: id.startsWith("auto-") ? "Scheduled" : "Manual",
    count: d.count,
    message: d.parts.join("\n\n"),
    status: skip ? "Skipped" : "Sending",
  });
  if (error?.code === "23505") return "Duplicate";
  if (error) throw Error("Claim failed");
  if (skip) return "Skipped";
  let sent = 0;
  try {
    for (const part of d.parts) {
      await postPart(part);
      sent++;
    }
  } catch {
    await table()
      .update({
        status: "Failed",
        error:
          "Delivery unconfirmed. " +
          sent +
          " parts acknowledged. Check Discord before retrying.",
      })
      .eq("id", id)
      .throwOnError();
    return "Failed";
  }
  await table().update({ status: "Sent" }).eq("id", id).throwOnError();
  return "Sent";
}
export async function scheduled(now = Date.now()) {
  const { s, f } = await preferences();
  if (!s.enabled) return "Disabled";
  if (!due(s, now)) {
    const next = at(day(now + 120000), s.clock);
    if (next > now && next - now <= 120000) await refresh(f);
    return "Idle";
  }
  const id = "auto-" + day(now);
  if (
    (
      await db()
        .from("notification_runs")
        .select("id")
        .eq("id", id)
        .maybeSingle()
        .throwOnError()
    ).data
  )
    return "Duplicate";
  const from = at(day(now), s.clock);
  let d: Digest;
  try {
    d = await digest(f, from);
  } catch {
    if (now - from >= 540000)
      await db()
        .from("notification_runs")
        .insert({
          id,
          actor: "Scheduler",
          kind: "Scheduled",
          status: "Failed",
          message: "",
          count: 0,
          error: "Could not verify contest data.",
        });
    throw Error("Source failed");
  }
  const current = await preferences();
  if (JSON.stringify(current) !== JSON.stringify({ s, f }))
    return "Settings changed";
  return deliver(id, "Scheduler", d, !s.empty && !d.count);
}

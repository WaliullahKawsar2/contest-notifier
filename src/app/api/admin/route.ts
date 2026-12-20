import { admin, auth, db } from "../../../lib/auth";
import {
  connected,
  deliver,
  digest,
  preferences,
  preview,
  refresh,
  sign,
} from "../../../lib/delivery";
import { groups, day, at } from "../../../lib/engine";
import { z } from "zod";
export const maxDuration = 60;
const fail = (error: string, status = 400) =>
  Response.json({ error }, { status });
const ok = (data: unknown) =>
  Response.json(data, { headers: { "cache-control": "no-store" } });
const categories = Object.values(groups).flatMap((g) => Object.keys(g));
const filters = z.object({
  cf: z.boolean(),
  lc: z.boolean().optional(),
  cc: z.boolean().optional(),
  hr: z.boolean().optional(),
  ac: z.boolean(),
  categories: z.array(z.enum(categories)).max(categories.length),
});
const settings = z.object({
  enabled: z.boolean(),
  empty: z.boolean(),
  clock: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/),
});
const confirmation = z.object({
  id: z.uuid(),
  expires: z.number(),
  signature: z.string(),
  count: z.number(),
  parts: z.array(z.string().max(2000)),
  stale: z.boolean(),
});
export async function POST(req: Request) {
  if (
    req.headers.get("origin") !== new URL(req.url).origin ||
    !req.headers.get("content-type")?.startsWith("application/json")
  )
    return fail("Forbidden", 403);
  try {
    const user = await admin();
    if (!user) return fail("Access denied", 403);
    const { action, value } = await req.json();

    const now = Date.now();
    const client = db();
    const audit = async (action: string) => {
      await client
        .from("audit_logs")
        .insert({ actor: user.login, action })
        .throwOnError();
    };
    if (action === "connection") return ok({ online: await connected() });
    if (action === "history") {
      const { data: runs } = await client
        .from("notification_runs")
        .select("*")
        .order("created", { ascending: false })
        .limit(500)
        .throwOnError();
      return ok({ runs });
    }
    if (action === "accounts") {
      const [admins, logs] = await Promise.all([
        client
          .from("admins")
          .select("*")
          .order("owner", { ascending: false })
          .throwOnError(),
        client
          .from("audit_logs")
          .select("*")
          .order("created", { ascending: false })
          .limit(100)
          .throwOnError(),
      ]);
      return ok({ admins: admins.data, logs: logs.data });
    }
    switch (action) {
      case "logout":
        await (await auth()).auth.signOut({ scope: "local" });
        return ok({});
      case "load": {
        const [{ s, f }, runs, last, automatic, cache] = await Promise.all([
          preferences(),
          client
            .from("notification_runs")
            .select("*")
            .order("created", { ascending: false })
            .limit(4)
            .throwOnError(),
          client
            .from("notification_runs")
            .select("created")
            .eq("status", "Sent")
            .order("created", { ascending: false })
            .limit(1)
            .throwOnError(),
          client
            .from("notification_runs")
            .select("id")
            .eq("id", "auto-" + day(now))
            .maybeSingle()
            .throwOnError(),
          client.from("contests").select("*").throwOnError(),
        ]);
        return ok({
          user,
          s,
          f,
          runs: runs.data,
          last: last.data[0]?.created,
          automatic: automatic.data ? day(now) : null,
          items: cache.data.flatMap((r) => r.items),
          now,
        });
      }
      case "refresh":
        return ok(await refresh((await preferences()).f));
      case "preview": {
        const { f } = await preferences();
        const d = await digest(f, now);
        const { data } = await client
          .from("notification_runs")
          .select("id")
          .eq("status", "Sent")
          .gte("created", new Date(at(day(now), "00:00")).toISOString())
          .limit(1)
          .throwOnError();
        return ok({ ...preview(user.id, d, now), already: !!data.length });
      }
      case "send": {
        const d = confirmation.parse(value);
        if (
          d.expires <= now ||
          sign(d.id, user.id, d.expires, d) !== d.signature
        )
          return fail("Preview expired. Generate a new preview.");
        const result = await deliver(d.id, user.login, d);
        if (result === "Duplicate")
          return fail("Already submitted. Check history.", 409);
        await audit("Manual delivery · " + result);
        return ok({ result });
      }
      case "filters":
        await client
          .from("contest_filters")
          .update(filters.parse(value))
          .eq("id", 1)
          .throwOnError();
        await audit("Updated contest preferences");
        break;
      case "settings": {
        const { s } = await preferences();
        const update = settings.parse(value);
        await client
          .from("settings")
          .update({
            ...update,
            ...(update.clock !== s.clock || update.enabled !== s.enabled
              ? { changed: new Date().toISOString() }
              : {}),
          })
          .eq("id", 1)
          .throwOnError();
        await audit(
          "Updated automation · " +
            update.clock +
            " BDT · " +
            (update.enabled ? "on" : "off"),
        );
        break;
      }
      case "add":
      case "remove": {
        if (!user.owner) return fail("Owner access required", 403);
        const login = z
          .string()
          .regex(/^[a-zA-Z0-9-]{1,39}$/)
          .parse(value);
        if (action === "add") {
          const res = await fetch("https://api.github.com/users/" + login, {
            cache: "no-store",
            signal: AbortSignal.timeout(6000),
          });
          if (!res.ok) return fail("GitHub account unavailable");
          const account = await res.json();
          if (account.type !== "User")
            return fail("Select a personal GitHub account");
          const { error } = await client
            .from("admins")
            .insert({ id: String(account.id), login: account.login });
          if (error)
            return fail("Could not add this account. Check for duplicates.");
        } else
          await client
            .from("admins")
            .delete()
            .eq("login", login)
            .eq("owner", false)
            .select()
            .single()
            .throwOnError();
        await audit((action === "add" ? "Added " : "Removed ") + login);
        break;
      }
      default:
        return fail("Unknown action");
    }
    return ok({ saved: true });
  } catch (e) {
    return e instanceof z.ZodError
      ? fail("Invalid input")
      : fail(
          "Could not complete request. Check sources and history before retrying.",
          503,
        );
  }
}

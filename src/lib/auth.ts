import { createServerClient } from "@supabase/ssr";
import { createClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

export const configured = () =>
  !!(
    process.env.SUPABASE_URL &&
    process.env.SUPABASE_PUBLISHABLE_KEY &&
    process.env.DATABASE_TOKEN
  );
export const db = () =>
  createClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      global: { headers: { "x-notifier-key": process.env.DATABASE_TOKEN! } },
      auth: { persistSession: false, autoRefreshToken: false },
    },
  );
export async function auth() {
  const jar = await cookies();
  return createServerClient(
    process.env.SUPABASE_URL!,
    process.env.SUPABASE_PUBLISHABLE_KEY!,
    {
      cookies: {
        getAll: () => jar.getAll(),
        setAll(values) {
          for (const { name, value, options } of values)
            jar.set(name, value, {
              ...options,
              httpOnly: true,
              sameSite: "lax",
              secure: process.env.NODE_ENV === "production",
            });
        },
      },
    },
  );
}
export async function admin() {
  if (!configured()) return null;
  const {
    data: { user },
  } = await (await auth()).auth.getUser();
  const id = user?.identities?.find((i) => i.provider === "github")?.id;
  if (!id || !/^\d+$/.test(id)) return null;
  const { data } = await db()
    .from("admins")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  return data as { id: string; login: string; owner: boolean } | null;
}
export async function login(origin: string) {
  const { data } = await (
    await auth()
  ).auth.signInWithOAuth({
    provider: "github",
    options: { redirectTo: origin + "/auth?callback=1" },
  });
  redirect(data.url || "/?error=1");
}

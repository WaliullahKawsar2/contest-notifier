import { auth, admin, configured, login } from "../../lib/auth";
import { redirect } from "next/navigation";
export async function GET(req: Request) {
  if (!configured()) redirect("/admin?setup=1");
  const url = new URL(req.url);
  if (!url.searchParams.has("callback")) return login(url.origin);
  const client = await auth();
  const code = url.searchParams.get("code");
  if (
    code &&
    !(await client.auth.exchangeCodeForSession(code)).error &&
    (await admin())
  )
    redirect("/admin");
  await client.auth.signOut({ scope: "local" });
  redirect("/admin?error=1");
}

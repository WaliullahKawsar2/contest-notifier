import { scheduled } from "../../../lib/delivery";
export const maxDuration = 60;
export async function POST(req: Request) {
  if (
    !process.env.CRON_SECRET ||
    process.env.VERCEL_ENV === "preview" ||
    req.headers.get("authorization") !== "Bearer " + process.env.CRON_SECRET
  )
    return new Response(null, { status: 403 });
  try {
    return Response.json({ status: await scheduled() });
  } catch {
    return Response.json({ error: "Scheduling failed" }, { status: 503 });
  }
}

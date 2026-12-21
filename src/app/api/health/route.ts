import { ensureSchema, isDatabaseConfigured } from "@/db";
import { sql } from "drizzle-orm";

export const dynamic = "force-dynamic";

export async function GET() {
  if (!isDatabaseConfigured()) {
    // A deploy without DATABASE_URL is a healthy preview: the UI runs on samples.
    return Response.json({
      ok: true,
      database: "not configured",
      mode: "preview",
    });
  }
  try {
    const db = await ensureSchema();
    await db.execute(sql`select 1`);
    return Response.json({ ok: true, database: "connected" });
  } catch (error) {
    console.error("Health check failed", error);
    return Response.json(
      { ok: false, database: "unreachable" },
      { status: 500 },
    );
  }
}

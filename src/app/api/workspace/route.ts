import { ensureSchema, isDatabaseConfigured } from "@/db";
import { spaces } from "@/db/schema";
import { and, eq } from "drizzle-orm";
import { cookies } from "next/headers";

export const dynamic = "force-dynamic";

const noStore = { "Cache-Control": "no-store" };
const nullRecord: unknown[] = [];

function cookieSettings(req: Request) {
  const secure =
    req.headers.get("x-forwarded-proto") === "https" ||
    req.url.startsWith("https:");
  return {
    httpOnly: true,
    secure,
    partitioned: secure,
    sameSite: secure ? ("none" as const) : ("strict" as const),
    path: "/",
    maxAge: 31536000,
  };
}

export async function GET(req: Request) {
  if (!isDatabaseConfigured()) {
    return Response.json(
      { records: [], version: 0, storage: "unconfigured" },
      { headers: noStore },
    );
  }
  try {
    const db = await ensureSchema();
    const jar = await cookies();
    const id = jar.get("workspace")?.value;
    const [space] = id
      ? await db.select().from(spaces).where(eq(spaces.id, id))
      : [];
    if (space) {
      return Response.json(
        {
          records: space.records,
          version: space.version,
          storage: "database",
        },
        { headers: noStore },
      );
    }
    const key = crypto.randomUUID();
    await db
      .insert(spaces)
      .values({ id: key, records: nullRecord, version: 0 });
    jar.set("workspace", key, cookieSettings(req));
    return Response.json(
      { records: [], version: 0, storage: "database" },
      { headers: noStore },
    );
  } catch (error) {
    console.error("Workspace load failed", error);
    return Response.json(
      { records: [], version: 0, storage: "unavailable" },
      { headers: noStore },
    );
  }
}

export async function PUT(req: Request) {
  if (!isDatabaseConfigured()) {
    return Response.json(
      {
        error:
          "Preview mode: connect a database (set DATABASE_URL) to save changes.",
      },
      { status: 503 },
    );
  }
  const id = (await cookies()).get("workspace")?.value;
  if (!id || req.headers.get("content-type") !== "application/json")
    return new Response(null, { status: 403 });
  let body: { records?: unknown; version?: unknown };
  try {
    body = await req.json();
  } catch {
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  }
  const { records, version } = body;
  if (
    !Array.isArray(records) ||
    typeof version !== "number" ||
    !Number.isInteger(version)
  )
    return Response.json({ error: "Invalid request body." }, { status: 400 });
  try {
    const db = await ensureSchema();
    const saved = await db
      .update(spaces)
      .set({ records, version: version + 1 })
      .where(and(eq(spaces.id, id), eq(spaces.version, version)))
      .returning({ version: spaces.version });
    if (!saved.length) {
      return Response.json(
        { error: "Workspace changed in another tab. Reload before saving." },
        { status: 409 },
      );
    }
    return new Response(null, { status: 204 });
  } catch (error) {
    console.error("Workspace save failed", error);
    return Response.json(
      {
        error:
          "Could not save because workspace storage is unavailable. Please try again.",
      },
      { status: 503 },
    );
  }
}

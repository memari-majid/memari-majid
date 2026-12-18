import { cookies } from "next/headers";
import { db } from "@/lib/db/client";
import { classroomSessions, sessionState } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

const SESSION_COOKIE = "classsims-session";

export async function GET(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const cookieStore = await cookies();
  const cookieId = cookieStore.get(SESSION_COOKIE)?.value;

  const [session] = await db
    .select()
    .from(classroomSessions)
    .where(eq(classroomSessions.id, id))
    .limit(1);

  if (!session) return Response.json({ error: "Not found" }, { status: 404 });
  if (session.cookieId !== cookieId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const [state] = await db
    .select()
    .from(sessionState)
    .where(eq(sessionState.sessionId, id))
    .limit(1);

  return Response.json({ session, state });
}

export async function DELETE(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const cookieStore = await cookies();
  const cookieId = cookieStore.get(SESSION_COOKIE)?.value;

  const [session] = await db
    .select()
    .from(classroomSessions)
    .where(eq(classroomSessions.id, id))
    .limit(1);

  if (!session) return Response.json({ error: "Not found" }, { status: 404 });
  if (session.cookieId !== cookieId) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  await db
    .update(classroomSessions)
    .set({ status: "ended", updatedAt: new Date() })
    .where(eq(classroomSessions.id, id));

  return Response.json({ ok: true });
}

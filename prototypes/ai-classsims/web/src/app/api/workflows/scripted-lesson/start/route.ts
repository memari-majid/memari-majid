/**
 * POST /api/workflows/scripted-lesson/start
 *
 * Starts a durable scripted-lesson workflow for the current anonymous session.
 * Body: { messages: string[] } — the scripted teacher turns to run.
 */
import { cookies } from "next/headers";
import { db } from "@/lib/db/client";
import { classroomSessions } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { start } from "workflow/api";
import { runScriptedLesson } from "@/workflows/scripted-lesson";

const SESSION_COOKIE = "classsims-session";

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const cookieId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!cookieId) return Response.json({ error: "No active session" }, { status: 401 });

  const body = (await req.json()) as { messages?: string[] };
  if (!Array.isArray(body.messages) || body.messages.length === 0) {
    return Response.json({ error: "messages must be a non-empty array" }, { status: 400 });
  }

  const [session] = await db
    .select({ id: classroomSessions.id })
    .from(classroomSessions)
    .where(eq(classroomSessions.cookieId, cookieId))
    .limit(1);
  if (!session) return Response.json({ error: "Session not found" }, { status: 404 });

  const run = await start(runScriptedLesson, [{ sessionId: session.id, messages: body.messages }]);
  return Response.json({ runId: run.runId, status: "started" });
}

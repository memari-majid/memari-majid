/**
 * POST /api/classroom/session/[id]/export
 *
 * Exports a completed classroom session transcript to Vercel Blob as JSON.
 * Returns the public Blob URL so the researcher can download or archive it.
 *
 * Requires BLOB_READ_WRITE_TOKEN to be set. Falls back to returning the
 * transcript inline if Blob is not configured.
 */
import { cookies } from "next/headers";
import { db } from "@/lib/db/client";
import { classroomSessions, turnLogs } from "@/lib/db/schema";
import { and, eq, asc } from "drizzle-orm";
import { put } from "@vercel/blob";

export const maxDuration = 60;

const SESSION_COOKIE = "classsims-session";

export async function POST(
  _req: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;
  const cookieStore = await cookies();
  const cookieId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!cookieId) return Response.json({ error: "No active session" }, { status: 401 });

  const [session] = await db
    .select()
    .from(classroomSessions)
    .where(and(eq(classroomSessions.id, id), eq(classroomSessions.cookieId, cookieId)))
    .limit(1);

  if (!session) return Response.json({ error: "Session not found" }, { status: 404 });

  const turns = await db
    .select()
    .from(turnLogs)
    .where(eq(turnLogs.sessionId, id))
    .orderBy(asc(turnLogs.turnNumber));

  const transcript = {
    sessionId: id,
    exportedAt: new Date().toISOString(),
    config: {
      numStudents: session.numStudents,
      studentNames: session.studentNames,
      model: session.model,
    },
    turns: turns.map((t) => ({
      turn: t.turnNumber,
      teacherMessage: t.teacherMessage,
      studentResponses: t.studentResponses,
      peerResponses: t.peerResponses,
      strategiesDetected: t.strategiesDetected,
      feedback: t.feedback,
    })),
  };

  if (!process.env.BLOB_READ_WRITE_TOKEN) {
    return Response.json({ transcript });
  }

  const json = JSON.stringify(transcript, null, 2);
  const blob = await put(
    `transcripts/${id}/transcript-${Date.now()}.json`,
    json,
    { access: "public", contentType: "application/json", addRandomSuffix: false },
  );

  return Response.json({ blobUrl: blob.url, turns: turns.length });
}

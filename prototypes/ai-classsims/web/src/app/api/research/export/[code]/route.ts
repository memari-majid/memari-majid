import { db } from "@/lib/db/client";
import { classroomSessions, researchParticipants, turnLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";

export async function GET(
  req: Request,
  { params }: { params: Promise<{ code: string }> },
) {
  const { code } = await params;

  // Admin check: token must match the first 16 chars of AUTH_SECRET
  const url = new URL(req.url);
  const token = url.searchParams.get("token");
  const secret = process.env.AUTH_SECRET ?? "";
  if (!secret || token !== secret.slice(0, 16)) {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const [participant] = await db
    .select()
    .from(researchParticipants)
    .where(eq(researchParticipants.participantCode, code))
    .limit(1);

  if (!participant) return Response.json({ error: "Not found" }, { status: 404 });

  let sessionData = null;
  let turns: (typeof turnLogs.$inferSelect)[] = [];

  if (participant.sessionId) {
    const [sess] = await db
      .select()
      .from(classroomSessions)
      .where(eq(classroomSessions.id, participant.sessionId))
      .limit(1);
    sessionData = sess ?? null;

    turns = await db
      .select()
      .from(turnLogs)
      .where(eq(turnLogs.sessionId, participant.sessionId))
      .orderBy(turnLogs.turnNumber);
  }

  await db
    .update(researchParticipants)
    .set({ exportedAt: new Date() })
    .where(eq(researchParticipants.participantCode, code));

  return Response.json({ participant, session: sessionData, turns });
}

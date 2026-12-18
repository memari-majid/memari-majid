/**
 * Vercel Cron — nightly AI-ClassSims session cleanup.
 *
 * Runs at 03:00 UTC daily. Removes anonymous classroom sessions and their
 * associated state + turn logs that have not been active for 7 days.
 * These are ephemeral demo sessions (no login) — safe to reap.
 */
import { db } from "@/lib/db/client";
import { classroomSessions, sessionState, turnLogs } from "@/lib/db/schema";
import { and, eq, lt } from "drizzle-orm";
import { logger } from "@/lib/logger";

export const maxDuration = 60;

export async function GET(req: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || req.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  const startedAt = Date.now();
  const cutoff = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  // Find stale session IDs first
  const staleSessions = await db
    .select({ id: classroomSessions.id })
    .from(classroomSessions)
    .where(lt(classroomSessions.updatedAt, cutoff));

  const staleIds = staleSessions.map((s) => s.id);

  if (staleIds.length > 0) {
    // Delete child rows first (no cascade configured)
    for (const sessionId of staleIds) {
      await db.delete(turnLogs).where(eq(turnLogs.sessionId, sessionId));
      await db.delete(sessionState).where(eq(sessionState.sessionId, sessionId));
    }
    await db
      .delete(classroomSessions)
      .where(and(lt(classroomSessions.updatedAt, cutoff)));
  }

  logger.info({ job: "cleanup", deleted: staleIds.length, cutoff }, "classsims cleanup done");

  return Response.json({
    ok: true,
    job: "cleanup",
    deletedSessions: staleIds.length,
    ranAt: new Date().toISOString(),
    durationMs: Date.now() - startedAt,
  });
}

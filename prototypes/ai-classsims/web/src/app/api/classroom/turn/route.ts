import { cookies } from "next/headers";
import { db } from "@/lib/db/client";
import { classroomSessions, sessionState, turnLogs } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { processClassroomTurn } from "@/lib/classroom/session";
import { getScenarioById } from "@/lib/classroom/scenarios";
import type {
  SessionStatePayload,
  SessionConfig,
  ScenarioPromptContext,
} from "@/lib/classroom/types";

export const maxDuration = 60;

const SESSION_COOKIE = "classsims-session";
const bodySchema = z.object({ message: z.string().min(1).max(2000) });

export async function POST(req: Request) {
  const cookieStore = await cookies();
  const cookieId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!cookieId) return Response.json({ error: "No active session" }, { status: 401 });

  let json: unknown;
  try { json = await req.json(); }
  catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const [session] = await db
    .select()
    .from(classroomSessions)
    .where(eq(classroomSessions.cookieId, cookieId))
    .limit(1);

  if (!session || session.status === "ended") {
    return Response.json({ error: "Session not found or ended" }, { status: 404 });
  }

  const [state] = await db
    .select()
    .from(sessionState)
    .where(eq(sessionState.sessionId, session.id))
    .limit(1);

  if (!state) return Response.json({ error: "Session state not found" }, { status: 404 });

  const currentState: SessionStatePayload = {
    turnCount: state.turnCount,
    conversationHistory: state.conversationHistory as SessionStatePayload["conversationHistory"],
    studentStates: state.studentStates as SessionStatePayload["studentStates"],
    lastFeedback: state.lastFeedback as SessionStatePayload["lastFeedback"],
    lastStrategies: state.lastStrategies as SessionStatePayload["lastStrategies"],
  };

  const scenario = session.scenarioId ? getScenarioById(session.scenarioId) : undefined;
  const scenarioContext: ScenarioPromptContext | undefined = scenario
    ? {
        title: scenario.title,
        category: scenario.category,
        subject: scenario.subject,
        gradeLevel: scenario.gradeLevel,
        topic: scenario.topic,
        timeOfDay: scenario.timeOfDay,
        backgroundContext: scenario.backgroundContext,
        objectives: scenario.objectives.map((o) => o.description),
        studentNotes: (scenario.studentOverlays ?? [])
          .filter((o) => o.contextNote || (o.needs && o.needs.length > 0))
          .map((o) => ({
            name: o.name,
            note: o.contextNote ?? "",
            needs: o.needs,
          })),
        ambientEvents: scenario.ambientEvents,
      }
    : undefined;

  const config: SessionConfig = {
    numStudents: session.numStudents,
    studentNames: session.studentNames,
    enableMemory: session.enableMemory,
    enablePeerInteractions: session.enablePeerInteractions,
    peerInteractionProbability: parseFloat(session.peerInteractionProbability),
    model: session.model,
    sessionId: session.id,
    scenarioId: session.scenarioId ?? undefined,
    scenarioContext,
  };

  const { result, nextState } = await processClassroomTurn(
    parsed.data.message,
    currentState,
    config,
  );

  // Persist updated state
  await db
    .update(sessionState)
    .set({
      turnCount: nextState.turnCount,
      conversationHistory: nextState.conversationHistory,
      studentStates: nextState.studentStates,
      lastFeedback: nextState.lastFeedback,
      lastStrategies: nextState.lastStrategies,
      updatedAt: new Date(),
    })
    .where(eq(sessionState.sessionId, session.id));

  // Append turn log
  await db.insert(turnLogs).values({
    sessionId: session.id,
    turnNumber: nextState.turnCount,
    teacherMessage: result.teacherMessage,
    studentResponses: result.studentResponses,
    peerResponses: result.peerResponses,
    strategiesDetected: result.strategiesDetected,
    feedback: result.feedback,
    model: session.model,
  });

  // Bump session updatedAt
  await db
    .update(classroomSessions)
    .set({ updatedAt: new Date() })
    .where(eq(classroomSessions.id, session.id));

  return Response.json({ result, turnCount: nextState.turnCount });
}

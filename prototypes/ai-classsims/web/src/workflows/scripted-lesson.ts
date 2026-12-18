/**
 * Vercel Workflow — durable scripted lesson runner for AI-ClassSims.
 *
 * Runs a full scripted lesson (a list of teacher messages) turn-by-turn,
 * persisting each turn to the DB. Each turn is a retryable step, so a long
 * lesson survives crashes, timeouts, and redeploys. After the lesson, a
 * final step generates a performance report.
 *
 * Trigger: POST /api/workflows/scripted-lesson/start
 * Monitor: npx workflow web (local) or Vercel Observability (prod)
 */

// ── Steps ────────────────────────────────────────────────────────────────────

async function runOneTurn(
  sessionId: string,
  message: string,
): Promise<{ turnCount: number }> {
  "use step";
  const { db } = await import("@/lib/db/client");
  const { classroomSessions, sessionState, turnLogs } = await import("@/lib/db/schema");
  const { eq } = await import("drizzle-orm");
  const { processClassroomTurn } = await import("@/lib/classroom/session");
  const type = await import("@/lib/classroom/types");
  void type;

  const [session] = await db
    .select()
    .from(classroomSessions)
    .where(eq(classroomSessions.id, sessionId))
    .limit(1);
  if (!session) throw new Error("session not found");

  const [state] = await db
    .select()
    .from(sessionState)
    .where(eq(sessionState.sessionId, sessionId))
    .limit(1);
  if (!state) throw new Error("session state not found");

  const currentState = {
    turnCount: state.turnCount,
    conversationHistory: state.conversationHistory as never,
    studentStates: state.studentStates as never,
    lastFeedback: state.lastFeedback as never,
    lastStrategies: state.lastStrategies as never,
  };

  const config = {
    numStudents: session.numStudents,
    studentNames: session.studentNames,
    enableMemory: session.enableMemory,
    enablePeerInteractions: session.enablePeerInteractions,
    peerInteractionProbability: parseFloat(session.peerInteractionProbability),
    model: session.model,
    sessionId: session.id,
  };

  const { result, nextState } = await processClassroomTurn(message, currentState, config);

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
    .where(eq(sessionState.sessionId, sessionId));

  await db.insert(turnLogs).values({
    sessionId,
    turnNumber: nextState.turnCount,
    teacherMessage: result.teacherMessage,
    studentResponses: result.studentResponses,
    peerResponses: result.peerResponses,
    strategiesDetected: result.strategiesDetected,
    feedback: result.feedback,
    model: session.model,
  });

  return { turnCount: nextState.turnCount };
}

async function generateReport(sessionId: string): Promise<{ reportLength: number }> {
  "use step";
  const { db } = await import("@/lib/db/client");
  const { turnLogs } = await import("@/lib/db/schema");
  const { eq, asc } = await import("drizzle-orm");
  const { generateText } = await import("ai");
  const { FALLBACK_MODELS } = await import("@/lib/ai/model");

  const turns = await db
    .select()
    .from(turnLogs)
    .where(eq(turnLogs.sessionId, sessionId))
    .orderBy(asc(turnLogs.turnNumber));

  const transcript = turns
    .map((t) => `Teacher: ${t.teacherMessage}`)
    .join("\n");

  const { text } = await generateText({
    model: (process.env.AI_MODEL ?? "anthropic/claude-haiku-4.5") as never,
    maxOutputTokens: 800,
    system:
      "You are a teacher-education coach. Summarise the pre-service teacher's classroom management performance with concrete strengths and 2-3 growth areas.",
    prompt: `Lesson transcript (teacher turns):\n${transcript}\n\nWrite a concise performance report.`,
    providerOptions: {
      gateway: { models: [...FALLBACK_MODELS], tags: ["feature:session-report", "app:ai-classsims"] },
    },
  });

  // Persisted in the session_state.lastFeedback for retrieval by the UI.
  const { sessionState } = await import("@/lib/db/schema");
  const [state] = await db
    .select({ lastFeedback: sessionState.lastFeedback })
    .from(sessionState)
    .where(eq(sessionState.sessionId, sessionId))
    .limit(1);
  const existing = (state?.lastFeedback ?? {}) as Record<string, unknown>;
  await db
    .update(sessionState)
    .set({ lastFeedback: { ...existing, performanceReport: text.trim() }, updatedAt: new Date() })
    .where(eq(sessionState.sessionId, sessionId));

  return { reportLength: text.length };
}

// ── Workflow orchestrator ────────────────────────────────────────────────────

export type ScriptedLessonInput = {
  sessionId: string;
  messages: string[];
};

export async function runScriptedLesson(
  input: ScriptedLessonInput,
): Promise<{ turns: number; status: string }> {
  "use workflow";

  let lastTurn = 0;
  for (const message of input.messages) {
    const { turnCount } = await runOneTurn(input.sessionId, message);
    lastTurn = turnCount;
  }

  await generateReport(input.sessionId);

  return { turns: lastTurn, status: "done" };
}

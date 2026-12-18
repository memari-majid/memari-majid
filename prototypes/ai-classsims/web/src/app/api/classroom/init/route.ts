import { cookies } from "next/headers";
import { db } from "@/lib/db/client";
import { classroomSessions, sessionState } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";
import { initializeSessionState } from "@/lib/classroom/session";
import { ALL_PROFILES, selectProfiles } from "@/lib/classroom/profiles";
import { getScenarioById } from "@/lib/classroom/scenarios";
import type { SessionConfig } from "@/lib/classroom/types";

export const maxDuration = 30;

const SESSION_COOKIE = "classsims-session";
const COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

const bodySchema = z.object({
  numStudents: z.number().min(1).max(10).default(4),
  studentNames: z.array(z.string()).optional(),
  enableMemory: z.boolean().default(true),
  enablePeerInteractions: z.boolean().default(true),
  peerInteractionProbability: z.number().min(0).max(1).default(0.3),
  model: z.string().default("anthropic/claude-haiku-4.5"),
  scenarioId: z.string().min(1),
});

/** GET — resume existing session from cookie */
export async function GET() {
  const cookieStore = await cookies();
  const cookieId = cookieStore.get(SESSION_COOKIE)?.value;
  if (!cookieId) return Response.json({ session: null });

  const [session] = await db
    .select()
    .from(classroomSessions)
    .where(eq(classroomSessions.cookieId, cookieId))
    .limit(1);

  if (!session || session.status === "ended") return Response.json({ session: null });

  const [state] = await db
    .select()
    .from(sessionState)
    .where(eq(sessionState.sessionId, session.id))
    .limit(1);

  return Response.json({ session, state });
}

/** POST — create new session */
export async function POST(req: Request) {
  let json: unknown;
  try { json = await req.json(); } catch { json = {}; }
  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const config = parsed.data;

  // Resolve required scenario preset. Scenario owns roster size/composition
  // and supplies overlays + background context applied on init.
  const scenario = getScenarioById(config.scenarioId);
  if (!scenario) {
    return Response.json({ error: "Invalid scenarioId" }, { status: 400 });
  }

  const requestedCount = Math.max(1, Math.min(10, config.numStudents));
  const allPersonaNames = new Set(ALL_PROFILES.map((p) => p.name));
  const requestedRoster = (config.studentNames ?? [])
    .filter((name, idx, arr) => arr.indexOf(name) === idx)
    .filter((name) => allPersonaNames.has(name));

  const scenarioRoster = [...new Set(scenario.studentNames)].filter((name) => allPersonaNames.has(name));
  const fillCandidates = ALL_PROFILES
    .map((p) => p.name)
    .filter((name) => !scenarioRoster.includes(name));

  const baseRoster = requestedRoster.length > 0 ? requestedRoster : scenarioRoster;
  const effectiveStudentNames = [
    ...baseRoster.slice(0, requestedCount),
    ...fillCandidates
      .filter((name) => !baseRoster.includes(name))
      .slice(0, Math.max(0, requestedCount - baseRoster.length)),
  ];
  const effectiveNumStudents = effectiveStudentNames.length;

  const profiles = selectProfiles(effectiveNumStudents, effectiveStudentNames);
  const cookieId = crypto.randomUUID();

  const [session] = await db.insert(classroomSessions).values({
    cookieId,
    model: config.model,
    numStudents: effectiveNumStudents,
    studentNames: profiles.map((p) => p.name),
    enableMemory: config.enableMemory,
    enablePeerInteractions: config.enablePeerInteractions,
    peerInteractionProbability: String(config.peerInteractionProbability),
    scenarioId: scenario.id,
    status: "active",
  }).returning();

  if (!session) return Response.json({ error: "Failed to create session" }, { status: 500 });

  const sessionConfig: SessionConfig = {
    numStudents: effectiveNumStudents,
    studentNames: profiles.map((p) => p.name),
    enableMemory: config.enableMemory,
    enablePeerInteractions: config.enablePeerInteractions,
    peerInteractionProbability: config.peerInteractionProbability,
    model: config.model,
    scenarioId: scenario.id,
  };

  const initialState = initializeSessionState(sessionConfig, scenario);

  await db.insert(sessionState).values({
    sessionId: session.id,
    turnCount: 0,
    conversationHistory: initialState.conversationHistory,
    studentStates: initialState.studentStates,
    lastFeedback: {},
    lastStrategies: [],
  });

  const cookieStore = await cookies();
  cookieStore.set(SESSION_COOKIE, cookieId, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: COOKIE_MAX_AGE,
    path: "/",
  });

  return Response.json({
    sessionId: session.id,
    scenarioId: scenario.id,
    students: profiles.map((p) => ({ name: p.name, age: p.age, background: p.background })),
    initialStudentStates: initialState.studentStates,
    message: `Classroom initialized for ${scenario.title} with ${profiles.length} student${profiles.length !== 1 ? "s" : ""}: ${profiles.map((p) => p.name).join(", ")}. Start teaching!`,
  });
}

/**
 * Drizzle schema — AI-ClassSims classroom simulation.
 * Auth tables (required by Auth.js adapter — kept even though ClassSims uses
 * anonymous sessions, so the DrizzleAdapter and seed-admin script work correctly).
 */
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  primaryKey,
  text,
  timestamp,
  uuid,
  vector,
} from "drizzle-orm/pg-core";

// ─── Auth.js core (kept for DrizzleAdapter / seed-admin) ─────────────────────

export const users = pgTable("user", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  name: text("name"),
  email: text("email").notNull().unique(),
  emailVerified: timestamp("emailVerified", { mode: "date" }),
  image: text("image"),
  passwordHash: text("password_hash"),
  role: text("role").notNull().default("user"),
  createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
});

export const accounts = pgTable(
  "account",
  {
    userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
    type: text("type").notNull(),
    provider: text("provider").notNull(),
    providerAccountId: text("providerAccountId").notNull(),
    refresh_token: text("refresh_token"),
    access_token: text("access_token"),
    expires_at: integer("expires_at"),
    token_type: text("token_type"),
    scope: text("scope"),
    id_token: text("id_token"),
    session_state: text("session_state"),
  },
  (account) => ({
    compoundKey: primaryKey({ columns: [account.provider, account.providerAccountId] }),
  }),
);

export const sessions = pgTable("session", {
  sessionToken: text("sessionToken").primaryKey(),
  userId: text("userId").notNull().references(() => users.id, { onDelete: "cascade" }),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

export const verificationTokens = pgTable(
  "verificationToken",
  {
    identifier: text("identifier").notNull(),
    token: text("token").notNull(),
    expires: timestamp("expires", { mode: "date" }).notNull(),
  },
  (t) => ({ compositePk: primaryKey({ columns: [t.identifier, t.token] }) }),
);

export const passwordResetTokens = pgTable("password_reset_token", {
  id: text("id").primaryKey().$defaultFn(() => crypto.randomUUID()),
  email: text("email").notNull(),
  token: text("token").notNull().unique(),
  expires: timestamp("expires", { mode: "date" }).notNull(),
});

// ─── Classroom sessions ───────────────────────────────────────────────────────

/**
 * One row per browser session (keyed by anonymous UUID cookie).
 */
export const classroomSessions = pgTable(
  "classroom_sessions",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    cookieId: text("cookie_id").notNull().unique(),
    model: text("model").notNull().default("anthropic/claude-haiku-4.5"),
    numStudents: integer("num_students").notNull().default(3),
    studentNames: text("student_names").array().notNull().default([]),
    enableMemory: boolean("enable_memory").notNull().default(true),
    enablePeerInteractions: boolean("enable_peer_interactions").notNull().default(true),
    peerInteractionProbability: text("peer_interaction_probability").notNull().default("0.3"),
    /** Optional preset scenario id from `lib/classroom/scenarios.ts`. */
    scenarioId: text("scenario_id"),
    status: text("status").notNull().default("active"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => ({
    cookieIdx: index("classroom_sessions_cookie_idx").on(t.cookieId),
    statusIdx: index("classroom_sessions_status_idx").on(t.status),
  }),
);

/**
 * Rolling per-session state updated on every teacher turn.
 * studentStates: { [name]: { mood, engagement, comprehension, frustration, energy, attentionSpan, behavioralState } }
 * conversationHistory: array of { role, student?, content, timestamp }
 */
export const sessionState = pgTable("session_state", {
  id: uuid("id").primaryKey().defaultRandom(),
  sessionId: uuid("session_id")
    .notNull()
    .unique()
    .references(() => classroomSessions.id, { onDelete: "cascade" }),
  turnCount: integer("turn_count").notNull().default(0),
  conversationHistory: jsonb("conversation_history").notNull().default([]),
  studentStates: jsonb("student_states").notNull().default({}),
  lastFeedback: jsonb("last_feedback").notNull().default({}),
  lastStrategies: jsonb("last_strategies").notNull().default([]),
  updatedAt: timestamp("updated_at", { mode: "date" }).defaultNow().notNull(),
});

/**
 * Append-only log of each teacher turn + student responses.
 * Replaces JSONL files from the Python/Gradio app.
 */
export const turnLogs = pgTable(
  "turn_logs",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => classroomSessions.id, { onDelete: "cascade" }),
    turnNumber: integer("turn_number").notNull(),
    teacherMessage: text("teacher_message").notNull(),
    studentResponses: jsonb("student_responses").notNull().default([]),
    peerResponses: jsonb("peer_responses").notNull().default([]),
    strategiesDetected: jsonb("strategies_detected").notNull().default([]),
    feedback: jsonb("feedback").notNull().default({}),
    model: text("model"),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => ({
    sessionIdx: index("turn_logs_session_idx").on(t.sessionId, t.turnNumber),
  }),
);

/**
 * Optional research tracking: participant codes, consent, and survey responses.
 */
export const researchParticipants = pgTable(
  "research_participants",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    participantCode: text("participant_code").notNull().unique(),
    sessionId: uuid("session_id").references(() => classroomSessions.id, {
      onDelete: "set null",
    }),
    consentedAt: timestamp("consented_at", { mode: "date" }),
    surveyData: jsonb("survey_data").notNull().default({}),
    exportedAt: timestamp("exported_at", { mode: "date" }),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => ({
    codeIdx: index("research_participants_code_idx").on(t.participantCode),
  }),
);

/**
 * Episodic memory (pgvector) — optional v2 upgrade.
 *
 * When a session has `enableMemory = true`, each teacher turn is embedded and
 * stored here so future turns can retrieve semantically similar past moments
 * (top-k) instead of relying only on the last-N-turns window.
 *
 * Requires the `vector` extension on Neon:
 *   CREATE EXTENSION IF NOT EXISTS vector;
 * (Generated migration includes this; apply with `npm run db:migrate`.)
 */
export const memoryItems = pgTable(
  "memory_items",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => classroomSessions.id, { onDelete: "cascade" }),
    turnNumber: integer("turn_number").notNull(),
    role: text("role").notNull(), // "teacher" | "student"
    studentName: text("student_name"),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 1024 }).notNull(),
    createdAt: timestamp("created_at", { mode: "date" }).defaultNow().notNull(),
  },
  (t) => ({
    embeddingIdx: index("memory_items_embedding_idx").using(
      "hnsw",
      t.embedding.op("vector_cosine_ops"),
    ),
    sessionIdx: index("memory_items_session_idx").on(t.sessionId, t.turnNumber),
  }),
);

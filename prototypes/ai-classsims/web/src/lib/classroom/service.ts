/**
 * AI service — calls Vercel AI Gateway via AI SDK v6.
 * One batched generateObject call per teacher turn returns all student
 * responses as a Zod-validated array — no manual JSON.parse needed.
 *
 * Every call passes:
 *   - providerOptions.gateway.models: fallback chain tried on rate-limit/failure.
 *   - providerOptions.gateway.tags: feature label visible in Vercel Observability.
 */
import { generateObject, generateText } from "ai";
import { z } from "zod";
import { FALLBACK_MODELS } from "@/lib/ai/model";
import {
  buildStudentResponsePrompt,
  buildPeerResponsePrompt,
} from "./prompts";
import type {
  StudentStateData,
  ConversationTurn,
  SessionConfig,
  StudentResponse,
} from "./types";
import { STUDENT_EMOJI } from "./profiles";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function gm(selectedModel?: string): any { return (selectedModel || process.env.AI_MODEL || "anthropic/claude-haiku-4.5") as any; }

/** providerOptions.gateway block with fallback chain + observability tag. */
function gateway(feature: string) {
  return {
    providerOptions: {
      gateway: {
        models: [...FALLBACK_MODELS],
        tags: [`feature:${feature}`, "app:ai-classsims"],
      },
    },
  };
}

// ── Zod schema for the student response array ────────────────────────────────

const studentResponsesSchema = z.array(
  z.object({
    student: z.string(),
    responds: z.boolean(),
    message: z.string(),
  }),
);

// ── Service functions ────────────────────────────────────────────────────────

export async function generateStudentResponses(
  studentStates: Record<string, StudentStateData>,
  teacherMessage: string,
  history: ConversationTurn[],
  config: SessionConfig,
): Promise<StudentResponse[]> {
  const prompt = buildStudentResponsePrompt(
    studentStates,
    teacherMessage,
    history,
    config,
  );

  try {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const { object } = await (generateObject as any)({
      model: gm(config.model),
      schema: studentResponsesSchema,
      temperature: 0.85,
      prompt,
      ...gateway("student-responses"),
    });

    const parsed = object as z.infer<typeof studentResponsesSchema>;
    return parsed
      .filter((r) => r.responds && r.message?.trim())
      .map((r) => ({
        name: r.student,
        emoji: STUDENT_EMOJI[r.student] ?? "🎓",
        message: r.message.trim(),
        behavioralState: studentStates[r.student]?.behavioralState ?? "normal",
      }));
  } catch {
    return [];
  }
}

export async function generatePeerResponse(
  speakerName: string,
  listenerName: string,
  speakerMessage: string,
  listenerState: StudentStateData,
  history: ConversationTurn[],
  model?: string,
): Promise<string> {
  const prompt = buildPeerResponsePrompt(
    speakerName,
    listenerName,
    speakerMessage,
    listenerState,
    history,
  );

  try {
    const { text } = await generateText({
      model: gm(model),
      maxOutputTokens: 100,
      temperature: 0.85,
      prompt,
      ...gateway("peer-response"),
    });
    return text.trim();
  } catch {
    return "";
  }
}

/** Stateless public samples; no visitor messages, history, accounts or database. */
export async function generatePublicClassroomDemo(exampleId: string): Promise<string> {
  const { demoCatalog } = await import("@/lib/public-demo/catalog");
  const example = demoCatalog.examples.find((item) => item.id === exampleId);
  if (!example) throw new Error("Unknown sample");
  const { text } = await generateText({
    model: "openai/gpt-4o-mini", system: demoCatalog.system, prompt: example.prompt,
    maxOutputTokens: 450, experimental_telemetry: { isEnabled: false },
  });
  return text;
}

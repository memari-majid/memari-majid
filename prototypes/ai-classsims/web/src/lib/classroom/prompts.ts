import type { StudentStateData, ConversationTurn, SessionConfig } from "./types";
import { ALL_PROFILES } from "./profiles";

export function buildStudentResponsePrompt(
  studentStates: Record<string, StudentStateData>,
  teacherMessage: string,
  history: ConversationTurn[],
  config: SessionConfig,
): string {
  const recentHistory = history.slice(-8);
  const historyText = recentHistory
    .map((t) => {
      if (t.role === "teacher") return `Teacher: ${t.content}`;
      if (t.role === "peer") return `[Peer] ${t.student}: ${t.content}`;
      if (t.role === "system") return `[Context] ${t.content}`;
      return `${t.student}: ${t.content}`;
    })
    .join("\n");

  const scenarioContextById = config.scenarioContext
    ? new Map(
        config.scenarioContext.studentNotes.map((n) => [
          n.name,
          { note: n.note, needs: n.needs ?? [] },
        ]),
      )
    : null;

  const studentContexts = Object.values(studentStates)
    .map((s) => {
      const profile = ALL_PROFILES.find((p) => p.name === s.name);
      const scenarioEntry = scenarioContextById?.get(s.name);
      const scenarioNote = scenarioEntry?.note;
      const needsLine = scenarioEntry && scenarioEntry.needs.length > 0
        ? `\n  Identity / learning needs to respect: ${scenarioEntry.needs.join(", ")}`
        : "";
      return `${s.name} (age ${s.age}, ${profile?.learningStyle ?? "mixed"} learner):
  Personality: extraversion=${s.personality.extraversion.toFixed(1)}, neuroticism=${s.personality.neuroticism.toFixed(1)}, conscientiousness=${s.personality.conscientiousness.toFixed(1)}
  Traits: ${profile?.traits.join(", ") ?? ""}
  Background: ${profile?.background ?? ""}${needsLine}${scenarioNote ? `\n  Scenario note: ${scenarioNote}` : ""}
  Current state: mood=${s.mood.toFixed(2)}, engagement=${s.engagement.toFixed(2)}, comprehension=${s.comprehension.toFixed(2)}, frustration=${s.frustration.toFixed(2)}, energy=${s.energy.toFixed(2)}, attentionSpan=${s.attentionSpan.toFixed(2)}
  Behavioral state: ${s.behavioralState}`;
    })
    .join("\n\n");

  const numStudents = Object.keys(studentStates).length;

  const scenarioHeader = config.scenarioContext
    ? `SCENARIO: ${config.scenarioContext.title}
Category: ${config.scenarioContext.category} · Subject: ${config.scenarioContext.subject} · Grade ${config.scenarioContext.gradeLevel}${config.scenarioContext.timeOfDay && config.scenarioContext.timeOfDay !== "any" ? ` · ${config.scenarioContext.timeOfDay.replace(/_/g, " ")}` : ""} · Topic: ${config.scenarioContext.topic}
Context: ${config.scenarioContext.backgroundContext}
Objectives this teacher is practicing:
${config.scenarioContext.objectives.map((o) => `  • ${o}`).join("\n")}${
        config.scenarioContext.ambientEvents && config.scenarioContext.ambientEvents.length > 0
          ? `\nAmbient events that may occur (only mention if natural for the situation):\n${config.scenarioContext.ambientEvents.map((e) => `  • ${e.description}`).join("\n")}`
          : ""
      }

`
    : "";

  return `You are simulating a realistic elementary classroom. Generate authentic student responses to a teacher's message.

${scenarioHeader}STUDENTS:
${studentContexts}

RECENT CONVERSATION:
${historyText || "(start of session)"}

TEACHER SAYS: "${teacherMessage}"

RULES:
1. Each student independently decides whether to respond based on their personality and state.
   - High extraversion → more likely to respond
   - High neuroticism → less likely to volunteer (unless teacher uses their name)
   - Low engagement → less likely to respond
   - If teacher uses a student's name directly, that student MUST respond
2. Keep responses SHORT and authentic (1-2 sentences max). Use age-appropriate language for elementary students.
3. Responses must be consistent with each student's personality, background, current state, and the scenario topic/subject above.
4. Not all students need to respond — 0-3 responses is normal for one teacher turn.
5. If a student is frustrated/confused, show it subtly in their response.
6. If a student is bored/tired, they may give a short distracted or off-topic reply.

Return ONLY a JSON array with NO extra text. Each entry: { "student": string, "responds": boolean, "message": string }
Include all ${numStudents} students in the array (responds: false for those who stay quiet).`;
}

export function buildPeerResponsePrompt(
  speakerName: string,
  listenerName: string,
  speakerMessage: string,
  listenerState: StudentStateData,
  history: ConversationTurn[],
): string {
  const recentHistory = history
    .slice(-4)
    .map((t) =>
      t.role === "teacher" ? `Teacher: ${t.content}` : `${t.student}: ${t.content}`,
    )
    .join("\n");

  const profile = ALL_PROFILES.find((p) => p.name === listenerName);

  return `You are simulating ${listenerName}, an elementary student reacting to a classmate.
Background: ${profile?.background ?? ""}
Traits: ${profile?.traits.join(", ") ?? ""}
Current state: engagement=${listenerState.engagement.toFixed(2)}, mood=${listenerState.mood.toFixed(2)}

Recent context:
${recentHistory}

${speakerName} just said: "${speakerMessage}"

Write a very brief (1 sentence) authentic peer response from ${listenerName}.
Keep it natural, age-appropriate. Return ONLY the response text, no quotes or labels.`;
}

/**
 * Stateless classroom session orchestrator.
 * Takes session state from DB, processes one teacher turn, returns updated state + TurnResult.
 * Does NOT store anything in module-level variables.
 */
import type {
  SessionStatePayload,
  SessionConfig,
  TurnResult,
  StudentStateData,
  ConversationTurn,
} from "./types";
import { selectProfiles } from "./profiles";
import { StudentState, initFromProfile } from "./student-state";
import { BehaviorEngine } from "./behavior-engine";
import { TeachingStrategyDetector } from "./strategy-detector";
import { buildTurnFeedback } from "./feedback";
import { generateStudentResponses, generatePeerResponse } from "./service";
import { retrieveMemories, storeMemory } from "./memory";

export async function processClassroomTurn(
  message: string,
  state: SessionStatePayload,
  config: SessionConfig,
): Promise<{ result: TurnResult; nextState: SessionStatePayload }> {
  const trimmed = message.trim();

  // Reconstruct StudentState objects from DB jsonb
  const studentObjects: Record<string, StudentState> = {};
  for (const name of config.studentNames) {
    const saved = state.studentStates[name];
    if (saved) {
      studentObjects[name] = new StudentState(saved);
    } else {
      const profile = selectProfiles(1, [name])[0];
      if (profile) studentObjects[name] = initFromProfile(profile);
    }
  }

  // Per-turn state tick
  const behaviorEngine = new BehaviorEngine();
  for (const s of Object.values(studentObjects)) s.processTurn();

  // Strategy detection over conversation history + new message
  const detector = new TeachingStrategyDetector();
  for (const t of state.conversationHistory) {
    detector.addConversationTurn(
      t.role === "teacher" ? "teacher" : "student",
      t.content,
    );
  }
  detector.addConversationTurn("teacher", trimmed);
  const strategies = detector.detectStrategies(10);

  // Snapshot current states for the LLM prompt
  const currentStates: Record<string, StudentStateData> = {};
  for (const [n, s] of Object.entries(studentObjects)) {
    currentStates[n] = s.toData();
  }

  // Optional episodic memory (pgvector): retrieve semantically similar past
  // turns and prepend them as context. Gated on config.enableMemory.
  let historyForLLM = state.conversationHistory;
  if (config.enableMemory) {
    const sessionId = config.sessionId;
    if (sessionId) {
      const recalled = await retrieveMemories(sessionId, trimmed, 3);
      if (recalled.length > 0) {
        const memoryTurns: ConversationTurn[] = recalled.map((content) => ({
          role: "teacher" as const,
          content: `[earlier moment] ${content}`,
          timestamp: new Date(0).toISOString(),
        }));
        historyForLLM = [...memoryTurns, ...state.conversationHistory];
      }
    }
  }

  // Batched single LLM call → JSON array of student responses
  const rawResponses = await generateStudentResponses(
    currentStates,
    trimmed,
    historyForLLM,
    config,
  );

  // Apply behavior engine to each responding student
  const processedResponses = rawResponses.map((resp) => {
    const s = studentObjects[resp.name];
    if (!s) return resp;
    const modified = behaviorEngine.processResponse(s, resp.message);
    const active = behaviorEngine.getActiveBehaviors(s);
    behaviorEngine.applyBehavioralEffects(s, active);
    return { ...resp, message: modified, behavioralState: s.behavioralState };
  });

  // Optional peer interaction
  const peerResponses: TurnResult["peerResponses"] = [];
  if (
    config.enablePeerInteractions &&
    processedResponses.length > 0 &&
    Math.random() < config.peerInteractionProbability
  ) {
    const lastSpeaker = processedResponses[processedResponses.length - 1];
    if (lastSpeaker) {
      const others = config.studentNames.filter((n) => n !== lastSpeaker.name);
      if (others.length > 0) {
        const listenerName = others[Math.floor(Math.random() * others.length)]!;
        const listenerState = studentObjects[listenerName]?.toData();
        if (listenerState) {
          const peerMsg = await generatePeerResponse(
            lastSpeaker.name,
            listenerName,
            lastSpeaker.message,
            listenerState,
            state.conversationHistory,
            config.model,
          );
          if (peerMsg) {
            peerResponses.push({
              speaker: lastSpeaker.name,
              listener: listenerName,
              message: peerMsg,
            });
          }
        }
      }
    }
  }

  // No additional intervention suggestions in v1 (deterministic behavior engine
  // effects are already applied above via applyBehavioralEffects)
  const interventions: string[] = [];

  const feedback = buildTurnFeedback(trimmed, strategies, interventions);

  // Build updated conversation history (cap at 40 turns)
  const newHistory: ConversationTurn[] = [
    ...state.conversationHistory,
    { role: "teacher" as const, content: trimmed, timestamp: new Date().toISOString() },
    ...processedResponses.map((r) => ({
      role: "student" as const,
      student: r.name,
      content: r.message,
      timestamp: new Date().toISOString(),
    })),
    ...peerResponses.map((pr) => ({
      role: "peer" as const,
      student: pr.speaker,
      content: pr.message,
      timestamp: new Date().toISOString(),
    })),
  ].slice(-40);

  // Final student states
  const updatedStates: Record<string, StudentStateData> = {};
  for (const [n, s] of Object.entries(studentObjects)) {
    updatedStates[n] = s.toData();
  }

  const strategyPayload = strategies.map((d) => ({
    strategy: d.strategy,
    confidence: d.confidence,
    evidence: d.evidence,
    context: d.context,
    timestamp: d.timestamp,
  }));

  const result: TurnResult = {
    teacherMessage: trimmed,
    studentResponses: processedResponses,
    peerResponses,
    noResponse: processedResponses.length === 0,
    strategiesDetected: strategyPayload,
    feedback,
    stateSnapshot: updatedStates,
  };

  const nextState: SessionStatePayload = {
    turnCount: state.turnCount + 1,
    conversationHistory: newHistory,
    studentStates: updatedStates,
    lastFeedback: feedback,
    lastStrategies: strategyPayload,
  };

  // Persist this teacher turn as an episodic memory (best-effort, gated).
  if (config.enableMemory && config.sessionId) {
    await storeMemory(config.sessionId, nextState.turnCount, trimmed);
  }

  return { result, nextState };
}

export function initializeSessionState(
  config: SessionConfig,
  scenario?: import("./types").Scenario,
): SessionStatePayload {
  const profiles = selectProfiles(config.numStudents, config.studentNames);
  const studentStates: Record<string, StudentStateData> = {};
  const overlayByName = new Map(
    (scenario?.studentOverlays ?? []).map((o) => [o.name, o]),
  );

  // Time-of-day energy/attention adjustments (small biases applied before
  // scenario-specific overlays so explicit overlay values still win).
  const timeOfDayBias = ((): {
    energy?: number;
    attentionSpan?: number;
    mood?: number;
  } => {
    switch (scenario?.timeOfDay) {
      case "morning_arrival":
        return { energy: 0.95, attentionSpan: 0.7 };
      case "morning_block":
        return { energy: 0.85, attentionSpan: 0.8 };
      case "pre_lunch":
        return { energy: 0.7, attentionSpan: 0.55, mood: 0.6 };
      case "post_lunch":
        return { energy: 0.6, attentionSpan: 0.5 };
      case "after_recess":
        return { energy: 0.95, attentionSpan: 0.4 };
      case "after_specials":
        return { energy: 0.85, attentionSpan: 0.55 };
      case "afternoon":
        return { energy: 0.65, attentionSpan: 0.5 };
      case "end_of_day":
        return { energy: 0.55, attentionSpan: 0.4 };
      case "any":
      default:
        return {};
    }
  })();

  for (const p of profiles) {
    const state = initFromProfile(p);
    if (timeOfDayBias.energy !== undefined) state.energy = timeOfDayBias.energy;
    if (timeOfDayBias.attentionSpan !== undefined) state.attentionSpan = timeOfDayBias.attentionSpan;
    if (timeOfDayBias.mood !== undefined) state.mood = timeOfDayBias.mood;

    const overlay = overlayByName.get(p.name);
    if (overlay?.initialState) {
      const init = overlay.initialState;
      if (init.mood !== undefined) state.mood = init.mood;
      if (init.engagement !== undefined) state.engagement = init.engagement;
      if (init.comprehension !== undefined) state.comprehension = init.comprehension;
      if (init.frustration !== undefined) state.frustration = init.frustration;
      if (init.energy !== undefined) state.energy = init.energy;
      if (init.attentionSpan !== undefined) state.attentionSpan = init.attentionSpan;
    }
    studentStates[p.name] = state.toData();
  }

  const conversationHistory: ConversationTurn[] = [];
  if (scenario) {
    const timing = scenario.timeOfDay && scenario.timeOfDay !== "any"
      ? ` Time-of-day: ${scenario.timeOfDay.replace(/_/g, " ")}.`
      : "";
    conversationHistory.push({
      role: "system" as const,
      content: `Scenario: ${scenario.title} — ${scenario.subject}, Grade ${scenario.gradeLevel}, ${scenario.durationMinutes} min. Topic: ${scenario.topic}.${timing} ${scenario.backgroundContext}`,
      timestamp: new Date().toISOString(),
    });
  }

  return {
    turnCount: 0,
    conversationHistory,
    studentStates,
    lastFeedback: {},
    lastStrategies: [],
  };
}

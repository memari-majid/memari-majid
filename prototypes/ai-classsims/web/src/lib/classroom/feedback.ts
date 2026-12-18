import type { TurnFeedback, StrategyDetection, TeachingStrategy } from "./types";

const STRATEGY_OBSERVATIONS: Record<TeachingStrategy, string> = {
  positive_reinforcement: "Used positive reinforcement to encourage students",
  questioning_technique: "Asked thought-provoking questions to engage students",
  scaffolding: "Provided scaffolding to support learning step-by-step",
  wait_time: "Gave students appropriate wait time to think before answering",
  differentiation: "Differentiated instruction to meet diverse learner needs",
  guided_discovery: "Used guided discovery to help students build understanding",
  cooperative_learning: "Encouraged collaborative learning among peers",
  formative_assessment: "Checked for student understanding in real time",
  metacognitive_reflection: "Prompted students to reflect on their own thinking",
};

const ALL_RECOMMENDATIONS: Array<{ text: string; suppressedBy: TeachingStrategy[] }> = [
  {
    text: "Try asking open-ended 'why' and 'how' questions to promote deeper thinking",
    suppressedBy: ["questioning_technique"],
  },
  {
    text: "Acknowledge correct answers with specific praise to reinforce learning",
    suppressedBy: ["positive_reinforcement"],
  },
  {
    text: "Use wait time — pause 5 seconds after asking a question before calling on anyone",
    suppressedBy: ["wait_time"],
  },
  {
    text: "Check for understanding before moving on (thumbs up/down or a quick question)",
    suppressedBy: ["formative_assessment"],
  },
  {
    text: "Break complex ideas into smaller scaffolded steps to reduce cognitive load",
    suppressedBy: ["scaffolding"],
  },
  {
    text: "Ask students to explain their reasoning to surface metacognitive awareness",
    suppressedBy: ["metacognitive_reflection"],
  },
  {
    text: "Invite students to share ideas with a partner before answering as a group",
    suppressedBy: ["cooperative_learning"],
  },
];

/**
 * Build structured feedback for a single teacher turn.
 * @param message - The teacher's message
 * @param strategies - Detected teaching strategies from TeachingStrategyDetector
 * @param interventions - Optional student-state intervention suggestions
 */
export function buildTurnFeedback(
  message: string,
  strategies: StrategyDetection[],
  interventions?: string[],
): TurnFeedback {
  const observations: string[] = strategies
    .filter((s) => s.confidence >= 0.6)
    .map((s) => STRATEGY_OBSERVATIONS[s.strategy])
    .filter(Boolean);

  if (interventions) {
    for (const iv of interventions) {
      if (iv && !observations.includes(iv)) {
        observations.push(`Student alert: ${iv}`);
      }
    }
  }

  const usedStrategies = new Set(strategies.map((s) => s.strategy));
  const recommendations = ALL_RECOMMENDATIONS.filter(
    (r) => !r.suppressedBy.some((s) => usedStrategies.has(s)),
  )
    .slice(0, 3)
    .map((r) => r.text);

  return {
    observations,
    recommendations,
    teacherMessage: message,
    strategyCount: strategies.length,
  };
}

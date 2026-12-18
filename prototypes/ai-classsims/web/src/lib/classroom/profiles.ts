import type { StudentProfile } from "./types";

/**
 * Canonical student persona roster — 12 elementary student archetypes.
 * Each persona is grounded in a specific learning profile, cultural background,
 * or support need that elementary teacher-candidates must learn to serve:
 *
 * Core 4 (typicality spectrum):
 *   Emma   — anxious, hardworking, needs reassurance
 *   Jamal  — social, energetic, easily distracted
 *   Sophia — high-achieving, easily bored, needs challenge
 *   Marcus — kinesthetic, athletic, low frustration tolerance
 *
 * Extended 8 (diverse support needs & backgrounds):
 *   Luna   — ELL newcomer, Spanish home language, visual math strength
 *   Diego  — ADHD/504, kinesthetic, creative, impulsive
 *   Aisha  — twice-exceptional (gifted + dyslexia), auditory learner
 *   Tyler  — trauma history, selective participation, needs felt safety
 *   Zoe    — social/empathetic, natural mediator, cooperative learner
 *   Liam   — anxiety IEP, perfectionist, needs predictability
 *   Maya   — foster care, food insecurity, resilient, inconsistent attendance
 *   Carlos — bilingual ELL (developing), confident, peer bridge-builder
 */
export const STUDENT_EMOJI: Record<string, string> = {
  // Core 4
  Emma: "😊",
  Jamal: "😄",
  Sophia: "🤓",
  Marcus: "⚽",
  // Extended 8
  Luna: "🌙",
  Diego: "🚀",
  Aisha: "💡",
  Tyler: "🌱",
  Zoe: "🦋",
  Liam: "📋",
  Maya: "⭐",
  Carlos: "🎯",
};

// ─── Core 4 ──────────────────────────────────────────────────────────────────

export const EMMA: StudentProfile = {
  name: "Emma",
  age: 10,
  personality: {
    extraversion: 0.3,
    neuroticism: 0.7,
    openness: 0.6,
    conscientiousness: 0.7,
    agreeableness: 0.8,
  },
  traits: ["shy", "anxious", "hardworking", "needs encouragement"],
  learningStyle: "visual",
  background: "Struggles with math but tries hard; worried about being wrong in front of peers",
};

export const JAMAL: StudentProfile = {
  name: "Jamal",
  age: 11,
  personality: {
    extraversion: 0.9,
    neuroticism: 0.2,
    openness: 0.9,
    conscientiousness: 0.6,
    agreeableness: 0.8,
  },
  traits: ["outgoing", "confident", "helpful", "curious"],
  learningStyle: "kinesthetic",
  background: "Excels in math, loves explaining concepts to classmates",
};

export const SOPHIA: StudentProfile = {
  name: "Sophia",
  age: 10,
  personality: {
    extraversion: 0.4,
    neuroticism: 0.3,
    openness: 0.7,
    conscientiousness: 0.9,
    agreeableness: 0.6,
  },
  traits: ["focused", "thoughtful", "organized", "independent"],
  learningStyle: "reading/writing",
  background: "Strong student who prefers working independently; gets frustrated waiting for peers to catch up",
};

export const MARCUS: StudentProfile = {
  name: "Marcus",
  age: 11,
  personality: {
    extraversion: 0.8,
    neuroticism: 0.4,
    openness: 0.5,
    conscientiousness: 0.3,
    agreeableness: 0.7,
  },
  traits: ["social", "distractible", "athletic", "class clown"],
  learningStyle: "auditory",
  background: "Smart but gets bored easily; expresses boredom through silliness and off-task behavior",
};

// ─── Extended 8 ───────────────────────────────────────────────────────────────

/** ELL newcomer — Spanish home language, ~3 months in US schools.
 *  Strong in math computation; struggles with language-heavy tasks.
 *  Teaches: comprehensible input, sheltered instruction, visual scaffolds. */
export const LUNA: StudentProfile = {
  name: "Luna",
  age: 7,
  personality: {
    extraversion: 0.3,
    neuroticism: 0.5,
    openness: 0.7,
    conscientiousness: 0.7,
    agreeableness: 0.85,
  },
  traits: ["quiet", "hardworking", "observant", "eager to please"],
  learningStyle: "visual",
  background:
    "ELL newcomer from Mexico; Spanish is dominant home language. Strong number sense and math computation but limited English proficiency. Watches peers closely and learns visually.",
};

/** ADHD / 504 — kinesthetic, creative, impulsive.
 *  Bright but struggles with sustained attention and impulse control.
 *  Teaches: movement integration, structured tasks, ADHD-affirming redirection. */
export const DIEGO: StudentProfile = {
  name: "Diego",
  age: 9,
  personality: {
    extraversion: 0.85,
    neuroticism: 0.4,
    openness: 0.9,
    conscientiousness: 0.25,
    agreeableness: 0.7,
  },
  traits: ["energetic", "creative", "impulsive", "easily distracted"],
  learningStyle: "kinesthetic",
  background:
    "Has ADHD and a 504 accommodation plan. Brilliant, inventive thinker; struggles with sustained focus, turn-taking, and staying in his seat. Responds well to movement breaks and structured choice.",
};

/** Twice-exceptional — gifted + dyslexia.
 *  Conceptually advanced but reads two levels below grade.
 *  Teaches: 2e identification, assistive technology, strength-based IEP. */
export const AISHA: StudentProfile = {
  name: "Aisha",
  age: 10,
  personality: {
    extraversion: 0.5,
    neuroticism: 0.55,
    openness: 0.85,
    conscientiousness: 0.6,
    agreeableness: 0.65,
  },
  traits: ["conceptually brilliant", "frustrated reader", "verbally articulate", "creative thinker"],
  learningStyle: "auditory",
  background:
    "Twice-exceptional: gifted in conceptual reasoning and science but has dyslexia. Reads two grade levels below and struggles with written output. Verbally expresses sophisticated ideas; gets frustrated when writing doesn't match her thinking.",
};

/** Trauma history / selective mutism tendencies — quiet, watchful.
 *  Participates selectively; startles easily; needs predictable, safe routines.
 *  Teaches: trauma-informed practice, safety cues, low-demand invitations. */
export const TYLER: StudentProfile = {
  name: "Tyler",
  age: 8,
  personality: {
    extraversion: 0.15,
    neuroticism: 0.75,
    openness: 0.55,
    conscientiousness: 0.65,
    agreeableness: 0.7,
  },
  traits: ["quiet", "watchful", "startles easily", "avoids conflict"],
  learningStyle: "visual",
  background:
    "Experienced adverse childhood experiences (ACEs) at home. Participates selectively — reads and computes accurately but may shut down under unexpected stress or raised voices. Needs predictable routines, felt safety, and gentle check-ins.",
};

/** Social / cooperative — empathetic, natural mediator.
 *  Thrives in group work; sometimes prioritizes socializing over task.
 *  Teaches: cooperative structures, channeling social energy productively. */
export const ZOE: StudentProfile = {
  name: "Zoe",
  age: 11,
  personality: {
    extraversion: 0.85,
    neuroticism: 0.2,
    openness: 0.7,
    conscientiousness: 0.65,
    agreeableness: 0.9,
  },
  traits: ["empathetic", "social", "mediator", "talkative"],
  learningStyle: "auditory",
  background:
    "Natural social leader and peer mediator; bridges conflicts between classmates. Thrives in collaborative tasks but may talk off-topic and needs redirection toward task focus without crushing her social energy.",
};

/** Anxiety IEP / perfectionist — high performer, low distress tolerance.
 *  Shuts down when fearing public failure; needs clear structure and preview.
 *  Teaches: anxiety-informed support, IEP follow-through, wait-time use. */
export const LIAM: StudentProfile = {
  name: "Liam",
  age: 9,
  personality: {
    extraversion: 0.35,
    neuroticism: 0.8,
    openness: 0.55,
    conscientiousness: 0.85,
    agreeableness: 0.7,
  },
  traits: ["organized", "perfectionist", "anxious", "rule-follower"],
  learningStyle: "reading/writing",
  background:
    "Has an IEP for anxiety disorder. Academic performance is high when regulated but he shuts down or cries when he fears a wrong answer will be visible to peers. Needs preview of transitions, quiet reassurance, and no-pressure check-ins.",
};

/** Foster care / food insecurity / housing instability — resilient, creative.
 *  Inconsistent attendance; often in survival mode; bright when present.
 *  Teaches: trauma-informed lens, equity-centered practice, family engagement. */
export const MAYA: StudentProfile = {
  name: "Maya",
  age: 10,
  personality: {
    extraversion: 0.55,
    neuroticism: 0.6,
    openness: 0.65,
    conscientiousness: 0.45,
    agreeableness: 0.75,
  },
  traits: ["resilient", "creative", "inconsistent attendance", "sometimes preoccupied"],
  learningStyle: "visual",
  background:
    "In foster care; experiences food insecurity and housing instability. Bright, artistic, and creative when present, but frequently distracted by basic-needs concerns. Inconsistent attendance creates gaps; responds warmly to predictable, caring adults.",
};

/** Bilingual ELL (developing) — Spanish-English, confident peer leader.
 *  Bridges ELL and non-ELL peers; strong oral language, developing academic English.
 *  Teaches: ELL integration, culturally responsive practice, asset-based instruction. */
export const CARLOS: StudentProfile = {
  name: "Carlos",
  age: 11,
  personality: {
    extraversion: 0.8,
    neuroticism: 0.2,
    openness: 0.75,
    conscientiousness: 0.65,
    agreeableness: 0.75,
  },
  traits: ["bilingual", "confident", "natural leader", "proud of heritage"],
  learningStyle: "social",
  background:
    "Bilingual Spanish-English speaker; developing academic English proficiency. Confident classroom presence and natural bridge between ELL newcomers and fluent-English peers. Proud of his Mexican-American heritage; occasionally code-switches; strong oral skills in both languages.",
};

// ─── Pool & selector ──────────────────────────────────────────────────────────

export const ALL_PROFILES: StudentProfile[] = [
  EMMA, JAMAL, SOPHIA, MARCUS, LUNA, DIEGO, AISHA, TYLER, ZOE, LIAM, MAYA, CARLOS,
];

const PROFILE_MAP: Record<string, StudentProfile> = {
  Emma: EMMA,
  Jamal: JAMAL,
  Sophia: SOPHIA,
  Marcus: MARCUS,
  Luna: LUNA,
  Diego: DIEGO,
  Aisha: AISHA,
  Tyler: TYLER,
  Zoe: ZOE,
  Liam: LIAM,
  Maya: MAYA,
  Carlos: CARLOS,
};

/**
 * Select student profiles by count and optional name filter.
 * If names are provided, returns those profiles in order.
 * Otherwise returns the first numStudents profiles from ALL_PROFILES.
 */
export function selectProfiles(
  numStudents: number,
  names?: string[]
): StudentProfile[] {
  if (names && names.length > 0) {
    const selected = names
      .map((n) => PROFILE_MAP[n])
      .filter((p): p is StudentProfile => p !== undefined);
    return selected.slice(0, numStudents);
  }
  return ALL_PROFILES.slice(0, numStudents);
}

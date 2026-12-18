export type StudentProfile = {
  name: string;
  age: number;
  personality: {
    extraversion: number;
    neuroticism: number;
    openness: number;
    conscientiousness: number;
    agreeableness: number;
  };
  traits: string[];
  learningStyle: string;
  background: string;
};

export type StudentStateData = {
  name: string;
  age: number;
  mood: number;
  engagement: number;
  comprehension: number;
  frustration: number;
  energy: number;
  attentionSpan: number;
  personality: StudentProfile["personality"];
  behavioralState: BehavioralState;
  turnsSinceLastResponse: number;
  totalInteractions: number;
};

export type BehavioralState =
  | "normal"
  | "engaged"
  | "frustrated"
  | "tired"
  | "confused"
  | "excited"
  | "bored"
  | "exhausted";

export type StrategyDetection = {
  strategy: TeachingStrategy;
  confidence: number;
  context: string;
  evidence: string[];
  timestamp: number;
};

export type TeachingStrategy =
  | "scaffolding"
  | "wait_time"
  | "positive_reinforcement"
  | "differentiation"
  | "questioning_technique"
  | "guided_discovery"
  | "cooperative_learning"
  | "formative_assessment"
  | "metacognitive_reflection";

export type TurnFeedback = {
  observations: string[];
  recommendations: string[];
  teacherMessage: string;
  strategyCount: number;
};

export type StudentResponse = {
  name: string;
  emoji: string;
  message: string;
  behavioralState: BehavioralState;
};

export type TurnResult = {
  teacherMessage: string;
  studentResponses: StudentResponse[];
  peerResponses: Array<{ speaker: string; listener: string; message: string }>;
  noResponse: boolean;
  strategiesDetected: StrategyDetection[];
  feedback: TurnFeedback;
  stateSnapshot: Record<string, StudentStateData>;
};

export type ConversationTurn = {
  role: "teacher" | "student" | "peer" | "system";
  student?: string;
  content: string;
  timestamp: string;
};

export type SessionConfig = {
  numStudents: number;
  studentNames: string[];
  enableMemory: boolean;
  enablePeerInteractions: boolean;
  peerInteractionProbability: number;
  model: string;
  /** Set when episodic memory (pgvector) is enabled — needed to store/retrieve. */
  sessionId?: string;
  /** Optional scenario preset loaded from `scenarios.ts`. */
  scenarioId?: string;
  /** Resolved scenario context the prompt builder injects each turn. */
  scenarioContext?: ScenarioPromptContext;
};

export type SessionStatePayload = {
  turnCount: number;
  conversationHistory: ConversationTurn[];
  studentStates: Record<string, StudentStateData>;
  lastFeedback: TurnFeedback | Record<string, never>;
  lastStrategies: StrategyDetection[];
};

// ─── Scenarios ───────────────────────────────────────────────────────────────

export type ScenarioSubject =
  | "Mathematics"
  | "Science"
  | "Literacy"
  | "Social Studies"
  | "Classroom Management";

export type ScenarioType =
  | "introduction"
  | "practice"
  | "assessment"
  | "intervention"
  | "behavioral"
  | "differentiated"
  | "collaborative";

/**
 * Management-focused coursework taxonomy for an elementary (K–6) teacher-prep
 * program. Mirrors how pre-service teachers actually practice classroom
 * competencies (Wong routines, PBIS, CASEL SEL, Kagan cooperative structures,
 * UDL, culturally responsive pedagogy, family communication, formative
 * assessment, trauma-informed care, IDEA/504 coordination, crisis response).
 */
export type ScenarioCategory =
  | "Routines, Procedures & Transitions"
  | "Building Classroom Community"
  | "Positive Behavior Support & Redirection"
  | "De-escalation & Conflict Resolution"
  | "Engagement & Active Participation"
  | "Differentiation & UDL"
  | "Social-Emotional Learning"
  | "Cooperative Learning Structures"
  | "Culturally Responsive Practice"
  | "Formative Assessment & Feedback"
  | "Family & Caregiver Communication"
  | "Tier 2/3 Interventions & IEP Coordination"
  | "Crisis Response & Safety";

export type ScenarioDifficulty = "beginner" | "intermediate" | "advanced" | "expert";

export type GradeLevel = "K" | "1" | "2" | "3" | "4" | "5" | "6";

export type ScenarioObjective = {
  id: string;
  description: string;
  successCriteria: string[];
  weight: number;
};

/** When in the school day the scenario takes place. Used to adjust initial
 * energy/attention defaults so behavior is realistic. */
export type TimeOfDay =
  | "morning_arrival"
  | "morning_block"
  | "pre_lunch"
  | "post_lunch"
  | "afternoon"
  | "end_of_day"
  | "after_recess"
  | "after_specials"
  | "any";

/** Identity/learning-needs flags the simulation should respect even when not
 * called out in the persona text (IEP/504 accommodations, ELL status, sensory
 * needs, trauma history, etc.). Kept as plain strings so scenario authors can
 * tag any combination without locking the schema. */
export type StudentNeed =
  | "IEP"
  | "504"
  | "ELL_newcomer"
  | "ELL_developing"
  | "ADHD"
  | "autism"
  | "twice_exceptional"
  | "dyslexia"
  | "speech_language"
  | "gifted"
  | "selective_mutism"
  | "trauma_history"
  | "food_insecurity"
  | "foster_care"
  | "recent_grief";

export type StudentOverlay = {
  /** Must match one of the canonical persona names: Emma, Jamal, Sophia, Marcus, Luna, Diego, Aisha, Tyler, Zoe, Liam, Maya, Carlos. */
  name: string;
  /** Per-scenario starting state overrides (0–1). */
  initialState?: Partial<
    Pick<
      StudentStateData,
      "mood" | "engagement" | "comprehension" | "frustration" | "energy" | "attentionSpan"
    >
  >;
  /** Scenario-specific notes the prompt builder can inject as context. */
  contextNote?: string;
  /** IEP/504/ELL/etc. tags the LLM should honour. */
  needs?: StudentNeed[];
};

/** An optional in-scenario event that the simulation may surface to the
 * teacher mid-session (PA announcement, knock at door, nurse call, etc.). */
export type AmbientEvent = {
  id: string;
  description: string;
  /** Likelihood per turn (0–1) that this event fires; default 0. */
  probability?: number;
};

export type Scenario = {
  id: string;
  title: string;
  description: string;
  type: ScenarioType;
  /** Teacher-prep coursework category (used to group scenarios on the picker). */
  category: ScenarioCategory;
  difficulty: ScenarioDifficulty;
  subject: ScenarioSubject;
  gradeLevel: GradeLevel;
  topic: string;
  durationMinutes: number;
  /** When in the school day the scenario takes place (defaults to "any"). */
  timeOfDay?: TimeOfDay;
  /** Canonical persona names to include in this scenario. */
  studentNames: string[];
  studentOverlays?: StudentOverlay[];
  objectives: ScenarioObjective[];
  setupInstructions: string[];
  teachingHints: string[];
  commonChallenges: string[];
  recommendedStrategies: string[];
  backgroundContext: string;
  triggerBehaviors: BehavioralState[];
  triggerProbability: number;
  /** Optional in-session events the LLM may surface (intercom, fire drill, etc.). */
  ambientEvents?: AmbientEvent[];
  /** Post-session reflection prompts the UI can show the teacher. */
  reflectionPrompts?: string[];
  tags: string[];
};

/** Compact, prompt-friendly subset of a Scenario, passed into prompt builders. */
export type ScenarioPromptContext = {
  title: string;
  category: ScenarioCategory;
  subject: ScenarioSubject;
  gradeLevel: GradeLevel;
  topic: string;
  timeOfDay?: TimeOfDay;
  backgroundContext: string;
  objectives: string[];
  studentNotes: Array<{ name: string; note: string; needs?: StudentNeed[] }>;
  ambientEvents?: AmbientEvent[];
};

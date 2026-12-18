import { SCENARIOS } from "./scenarios";
import type { Scenario, ScenarioCategory, ScenarioDifficulty, ScenarioSubject, TimeOfDay } from "./types";

export type ExperimentFactorKey =
  | "category"
  | "subject"
  | "gradeLevel"
  | "difficulty"
  | "timeOfDay"
  | "classSize"
  | "studentNeedsProfile"
  | "interventionFocus"
  | "peerInteractionLevel";

export type FactorOption = {
  value: string;
  label: string;
  description?: string;
};

export type FactorDefinition = {
  key: ExperimentFactorKey;
  label: string;
  description: string;
  options: FactorOption[];
};

export type ResearchOptionsCatalog = {
  generatedAt: string;
  totalScenarios: number;
  factors: FactorDefinition[];
  publicationTemplate: {
    requiredFields: string[];
    suggestedAnalyses: string[];
    reportingChecklist: string[];
  };
};

export type ExperimentRun = {
  runId: string;
  order: number;
  factors: Partial<Record<ExperimentFactorKey, string>>;
  matchedScenarioIds: string[];
  matchedScenarioCount: number;
};

export type ExperimentDesignResult = {
  designType: "full_factorial";
  seed: number;
  requestedFactors: Partial<Record<ExperimentFactorKey, string[]>>;
  runs: ExperimentRun[];
  warnings: string[];
  metadata: {
    totalRuns: number;
    runsWithNoScenarioMatch: number;
    averageScenarioMatchesPerRun: number;
  };
};

const INTERVENTION_FOCUS_OPTIONS: FactorOption[] = [
  { value: "proactive_routines", label: "Proactive Routines", description: "Procedures and transition structures" },
  { value: "behavior_redirection", label: "Behavior Redirection", description: "PBIS and in-the-moment correction" },
  { value: "deescalation", label: "De-escalation", description: "Regulation and conflict de-escalation" },
  { value: "differentiation", label: "Differentiation", description: "UDL, accommodations, supports" },
  { value: "family_partnership", label: "Family Partnership", description: "Caregiver communication and collaboration" },
  { value: "assessment_feedback", label: "Assessment & Feedback", description: "Formative checks and conferring" },
  { value: "safety_response", label: "Safety Response", description: "Crisis/emergency procedures" },
];

const NEEDS_PROFILE_OPTIONS: FactorOption[] = [
  { value: "general_ed", label: "General Education Mix", description: "No explicit identified supports" },
  { value: "iep_504", label: "IEP/504 Focus", description: "Accommodation fidelity and legal supports" },
  { value: "ell_newcomer", label: "ELL/Newcomer Focus", description: "Language-access supports" },
  { value: "adhd_regulation", label: "ADHD/Regulation Focus", description: "Attention and behavior self-regulation supports" },
  { value: "trauma_informed", label: "Trauma-Informed Focus", description: "Safety, predictability, and affective regulation" },
  { value: "multi_need", label: "Multiple Needs in One Room", description: "Competing student needs simultaneously" },
];

const PEER_INTERACTION_OPTIONS: FactorOption[] = [
  { value: "low", label: "Low", description: "Mostly teacher-student interactions" },
  { value: "medium", label: "Medium", description: "Occasional peer effects" },
  { value: "high", label: "High", description: "Frequent peer dynamics and spillover" },
];

function uniqueSorted<T extends string>(items: T[]): T[] {
  return [...new Set(items)].sort((a, b) => a.localeCompare(b));
}

function getScenarioTimeOfDay(s: Scenario): TimeOfDay {
  return s.timeOfDay ?? "any";
}

function seededRandom(seed: number): () => number {
  let x = seed >>> 0;
  return () => {
    x ^= x << 13;
    x ^= x >>> 17;
    x ^= x << 5;
    return (x >>> 0) / 4294967296;
  };
}

function shuffleSeeded<T>(arr: T[], seed: number): T[] {
  const out = arr.slice();
  const rand = seededRandom(seed);
  for (let i = out.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rand() * (i + 1));
    const tmp = out[i];
    out[i] = out[j]!;
    out[j] = tmp!;
  }
  return out;
}

function cartesianProduct(entries: Array<[ExperimentFactorKey, string[]]>): Array<Partial<Record<ExperimentFactorKey, string>>> {
  if (entries.length === 0) return [{}];

  const [headKey, headVals] = entries[0]!;
  const tail = cartesianProduct(entries.slice(1));
  const out: Array<Partial<Record<ExperimentFactorKey, string>>> = [];

  for (const v of headVals) {
    for (const t of tail) {
      out.push({ ...t, [headKey]: v });
    }
  }
  return out;
}

function inferInterventionFocus(s: Scenario): string {
  const tags = s.tags.map((t) => t.toLowerCase());
  if (tags.some((t) => t.includes("safety") || t.includes("mandated") || t.includes("medical"))) return "safety_response";
  if (tags.some((t) => t.includes("iep") || t.includes("accommodation") || t.includes("udl") || t.includes("ell"))) return "differentiation";
  if (tags.some((t) => t.includes("de-escalation") || t.includes("conflict"))) return "deescalation";
  if (tags.some((t) => t.includes("pbis") || t.includes("behavior") || t.includes("redirection"))) return "behavior_redirection";
  if (tags.some((t) => t.includes("family") || t.includes("parent") || t.includes("caregiver"))) return "family_partnership";
  if (tags.some((t) => t.includes("assessment") || t.includes("feedback") || t.includes("exit-ticket") || t.includes("conferring"))) return "assessment_feedback";
  if (tags.some((t) => t.includes("routine") || t.includes("transition") || t.includes("arrival"))) return "proactive_routines";
  return "differentiation";
}

function inferNeedsProfile(s: Scenario): string {
  const needs = (s.studentOverlays ?? []).flatMap((o) => o.needs ?? []);
  if (needs.includes("IEP") || needs.includes("504")) return "iep_504";
  if (needs.includes("ELL_newcomer") || needs.includes("ELL_developing")) return "ell_newcomer";
  if (needs.includes("ADHD") || needs.includes("autism")) return "adhd_regulation";
  if (needs.includes("trauma_history") || needs.includes("food_insecurity") || needs.includes("foster_care") || needs.includes("recent_grief")) return "trauma_informed";
  if (needs.length >= 2) return "multi_need";
  return "general_ed";
}

function inferPeerInteractionLevel(s: Scenario): string {
  const tags = s.tags.map((t) => t.toLowerCase());
  if (tags.some((t) => t.includes("group") || t.includes("cooperative") || t.includes("jigsaw") || t.includes("peer"))) return "high";
  if (s.category === "Cooperative Learning Structures") return "high";
  if (s.category === "Building Classroom Community") return "medium";
  return "low";
}

export function buildResearchOptionsCatalog(): ResearchOptionsCatalog {
  const categories = uniqueSorted(SCENARIOS.map((s) => s.category as ScenarioCategory));
  const subjects = uniqueSorted(SCENARIOS.map((s) => s.subject as ScenarioSubject));
  const grades = uniqueSorted(SCENARIOS.map((s) => s.gradeLevel));
  const difficulties = uniqueSorted(SCENARIOS.map((s) => s.difficulty as ScenarioDifficulty));
  const times = uniqueSorted(SCENARIOS.map((s) => getScenarioTimeOfDay(s)));
  const classSizes = uniqueSorted(SCENARIOS.map((s) => String(s.studentNames.length)));

  return {
    generatedAt: new Date().toISOString(),
    totalScenarios: SCENARIOS.length,
    factors: [
      {
        key: "category",
        label: "Management Competency",
        description: "Primary classroom-management competency category.",
        options: categories.map((c) => ({ value: c, label: c })),
      },
      {
        key: "subject",
        label: "Content Area",
        description: "Academic subject context.",
        options: subjects.map((s) => ({ value: s, label: s })),
      },
      {
        key: "gradeLevel",
        label: "Grade Level",
        description: "Elementary grade-level setting.",
        options: grades.map((g) => ({ value: g, label: `Grade ${g}` })),
      },
      {
        key: "difficulty",
        label: "Scenario Difficulty",
        description: "Complexity/difficulty condition.",
        options: difficulties.map((d) => ({ value: d, label: d })),
      },
      {
        key: "timeOfDay",
        label: "Time of Day",
        description: "Temporal context affecting student regulation/energy.",
        options: times.map((t) => ({ value: t, label: t.replaceAll("_", " ") })),
      },
      {
        key: "classSize",
        label: "Simulated Class Size",
        description: "Number of active AI students in the scenario.",
        options: classSizes.map((n) => ({ value: n, label: `${n} students` })),
      },
      {
        key: "studentNeedsProfile",
        label: "Student Needs Profile",
        description: "Support-profile focus for inclusion and legal accommodations.",
        options: NEEDS_PROFILE_OPTIONS,
      },
      {
        key: "interventionFocus",
        label: "Intervention Focus",
        description: "Instructional/management response model being practiced.",
        options: INTERVENTION_FOCUS_OPTIONS,
      },
      {
        key: "peerInteractionLevel",
        label: "Peer Dynamics Level",
        description: "Expected intensity of peer-to-peer interaction effects.",
        options: PEER_INTERACTION_OPTIONS,
      },
    ],
    publicationTemplate: {
      requiredFields: [
        "research_question",
        "independent_variables",
        "dependent_variables",
        "condition_assignment_method",
        "participant_inclusion_criteria",
        "inter_rater_reliability_plan",
        "analysis_plan",
      ],
      suggestedAnalyses: [
        "mixed_effects_model_by_condition",
        "pre_post_effect_size",
        "condition_by_grade_interaction",
        "strategy_use_frequency_by_condition",
      ],
      reportingChecklist: [
        "state randomization seed",
        "report condition counts",
        "report missing data handling",
        "report scenario matching logic",
      ],
    },
  };
}

export function matchScenariosToCondition(
  factors: Partial<Record<ExperimentFactorKey, string>>,
  scenarios: Scenario[] = SCENARIOS,
): string[] {
  return scenarios
    .filter((s) => {
      if (factors.category && s.category !== factors.category) return false;
      if (factors.subject && s.subject !== factors.subject) return false;
      if (factors.gradeLevel && s.gradeLevel !== factors.gradeLevel) return false;
      if (factors.difficulty && s.difficulty !== factors.difficulty) return false;
      if (factors.timeOfDay && getScenarioTimeOfDay(s) !== factors.timeOfDay) return false;
      if (factors.classSize && String(s.studentNames.length) !== factors.classSize) return false;
      if (factors.studentNeedsProfile && inferNeedsProfile(s) !== factors.studentNeedsProfile) return false;
      if (factors.interventionFocus && inferInterventionFocus(s) !== factors.interventionFocus) return false;
      if (factors.peerInteractionLevel && inferPeerInteractionLevel(s) !== factors.peerInteractionLevel) return false;
      return true;
    })
    .map((s) => s.id);
}

export function generateFullFactorialDesign(input: {
  factors: Partial<Record<ExperimentFactorKey, string[]>>;
  maxRuns?: number;
  seed?: number;
  randomizeOrder?: boolean;
}): ExperimentDesignResult {
  const maxRuns = input.maxRuns ?? 120;
  const seed = input.seed ?? 20260610;
  const randomizeOrder = input.randomizeOrder ?? true;

  const activeEntries = (Object.entries(input.factors) as Array<[ExperimentFactorKey, string[]]>).filter(
    ([, vals]) => Array.isArray(vals) && vals.length > 0,
  );

  const warnings: string[] = [];
  if (activeEntries.length === 0) {
    warnings.push("No factors selected; returning a single unconstrained run.");
  }

  const allConditions = cartesianProduct(activeEntries);
  if (allConditions.length > maxRuns) {
    warnings.push(
      `Full factorial produced ${allConditions.length} runs; truncated to maxRuns=${maxRuns}.`,
    );
  }

  const sliced = allConditions.slice(0, maxRuns);
  const ordered = randomizeOrder ? shuffleSeeded(sliced, seed) : sliced;

  const runs: ExperimentRun[] = ordered.map((factors, idx) => {
    const matchedScenarioIds = matchScenariosToCondition(factors);
    return {
      runId: `run_${String(idx + 1).padStart(3, "0")}`,
      order: idx + 1,
      factors,
      matchedScenarioIds,
      matchedScenarioCount: matchedScenarioIds.length,
    };
  });

  const noMatch = runs.filter((r) => r.matchedScenarioCount === 0).length;
  const avgMatches =
    runs.length === 0
      ? 0
      : runs.reduce((sum, r) => sum + r.matchedScenarioCount, 0) / runs.length;

  if (noMatch > 0) {
    warnings.push(
      `${noMatch} run(s) currently have no matching scenario; relax factors or add scenarios for those cells.`,
    );
  }

  return {
    designType: "full_factorial",
    seed,
    requestedFactors: input.factors,
    runs,
    warnings,
    metadata: {
      totalRuns: runs.length,
      runsWithNoScenarioMatch: noMatch,
      averageScenarioMatchesPerRun: Number(avgMatches.toFixed(3)),
    },
  };
}

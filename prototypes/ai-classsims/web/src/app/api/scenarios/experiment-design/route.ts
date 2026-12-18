import { z } from "zod";
import {
  buildResearchOptionsCatalog,
  generateFullFactorialDesign,
  type ExperimentFactorKey,
} from "@/lib/classroom/research-design";

const FACTOR_KEYS: ExperimentFactorKey[] = [
  "category",
  "subject",
  "gradeLevel",
  "difficulty",
  "timeOfDay",
  "classSize",
  "studentNeedsProfile",
  "interventionFocus",
  "peerInteractionLevel",
];

const bodySchema = z.object({
  factors: z.record(z.string(), z.array(z.string())).default({}),
  maxRuns: z.number().int().min(1).max(500).default(120),
  seed: z.number().int().min(1).max(2147483647).default(20260610),
  randomizeOrder: z.boolean().default(true),
});

/**
 * POST /api/scenarios/experiment-design
 * Builds a reproducible full-factorial run matrix from selected factors,
 * including run order randomization + scenario cell matching for study design.
 */
export async function POST(req: Request) {
  let json: unknown;
  try {
    json = await req.json();
  } catch {
    return Response.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) {
    return Response.json({ error: "Invalid input", details: parsed.error.flatten() }, { status: 400 });
  }

  const incomingFactors = parsed.data.factors;
  const unknownKeys = Object.keys(incomingFactors).filter(
    (k) => !FACTOR_KEYS.includes(k as ExperimentFactorKey),
  );
  if (unknownKeys.length > 0) {
    return Response.json(
      { error: "Unknown factor keys", unknownKeys, allowedKeys: FACTOR_KEYS },
      { status: 400 },
    );
  }

  const knownFactors = FACTOR_KEYS.reduce<Partial<Record<ExperimentFactorKey, string[]>>>(
    (acc, key) => {
      const vals = incomingFactors[key];
      if (Array.isArray(vals) && vals.length > 0) acc[key] = vals;
      return acc;
    },
    {},
  );

  const optionsCatalog = buildResearchOptionsCatalog();
  const validOptionsByKey = new Map(
    optionsCatalog.factors.map((f) => [f.key, new Set(f.options.map((o) => o.value))]),
  );

  const invalidLevels: Record<string, string[]> = {};
  for (const [key, vals] of Object.entries(knownFactors) as Array<[
    ExperimentFactorKey,
    string[],
  ]>) {
    const allowed = validOptionsByKey.get(key);
    if (!allowed) continue;
    const bad = vals.filter((v) => !allowed.has(v));
    if (bad.length > 0) invalidLevels[key] = bad;
  }

  if (Object.keys(invalidLevels).length > 0) {
    return Response.json(
      {
        error: "Invalid factor levels",
        invalidLevels,
      },
      { status: 400 },
    );
  }

  const design = generateFullFactorialDesign({
    factors: knownFactors,
    maxRuns: parsed.data.maxRuns,
    seed: parsed.data.seed,
    randomizeOrder: parsed.data.randomizeOrder,
  });

  return Response.json(design);
}

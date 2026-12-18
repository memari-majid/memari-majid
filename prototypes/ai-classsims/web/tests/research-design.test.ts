import { describe, expect, it } from "vitest";
import {
  buildResearchOptionsCatalog,
  generateFullFactorialDesign,
  matchScenariosToCondition,
} from "@/lib/classroom/research-design";

describe("research scenario design toolkit", () => {
  it("returns organized options catalog with core factors", () => {
    const catalog = buildResearchOptionsCatalog();

    expect(catalog.totalScenarios).toBeGreaterThanOrEqual(40);
    expect(catalog.factors.length).toBeGreaterThanOrEqual(9);

    const keys = catalog.factors.map((f) => f.key);
    expect(keys).toContain("category");
    expect(keys).toContain("subject");
    expect(keys).toContain("difficulty");
    expect(keys).toContain("studentNeedsProfile");
  });

  it("generates deterministic factorial designs with a seed", () => {
    const a = generateFullFactorialDesign({
      factors: {
        category: ["Differentiation & UDL", "Crisis Response & Safety"],
        difficulty: ["intermediate", "advanced"],
      },
      seed: 777,
      randomizeOrder: true,
    });

    const b = generateFullFactorialDesign({
      factors: {
        category: ["Differentiation & UDL", "Crisis Response & Safety"],
        difficulty: ["intermediate", "advanced"],
      },
      seed: 777,
      randomizeOrder: true,
    });

    expect(a.runs.length).toBe(4);
    expect(a.runs.map((r) => r.factors)).toEqual(b.runs.map((r) => r.factors));
  });

  it("matches scenarios for a realistic condition", () => {
    const matched = matchScenariosToCondition({
      category: "Crisis Response & Safety",
      subject: "Classroom Management",
    });

    expect(matched.length).toBeGreaterThanOrEqual(1);
  });

  it("reports warnings when some factorial cells have no match", () => {
    const design = generateFullFactorialDesign({
      factors: {
        category: ["Family & Caregiver Communication"],
        subject: ["Science"],
      },
      randomizeOrder: false,
    });

    expect(design.metadata.totalRuns).toBe(1);
    expect(design.metadata.runsWithNoScenarioMatch).toBeGreaterThanOrEqual(1);
    expect(design.warnings.length).toBeGreaterThanOrEqual(1);
  });
});

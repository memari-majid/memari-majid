import { describe, expect, it } from "vitest";
import {
  SCENARIOS,
  SCENARIO_CATEGORY_ORDER,
  groupScenariosByCategory,
  listScenarios,
} from "@/lib/classroom/scenarios";

describe("scenario library integrity", () => {
  it("keeps scenario ids unique", () => {
    const ids = SCENARIOS.map((s) => s.id);
    const unique = new Set(ids);
    expect(unique.size).toBe(ids.length);
  });

  it("contains at least 40 scenarios", () => {
    expect(SCENARIOS.length).toBeGreaterThanOrEqual(40);
  });

  it("has at least one scenario in each configured category", () => {
    const grouped = groupScenariosByCategory();
    const categoriesPresent = new Set(grouped.map((g) => g.category));

    for (const category of SCENARIO_CATEGORY_ORDER) {
      expect(categoriesPresent.has(category), `Missing category: ${category}`).toBe(true);
    }
  });

  it("scenario category filter returns only matching scenarios", () => {
    for (const category of SCENARIO_CATEGORY_ORDER) {
      const filtered = listScenarios({ category });
      expect(filtered.length, `No scenarios for category: ${category}`).toBeGreaterThan(0);
      expect(filtered.every((s) => s.category === category)).toBe(true);
    }
  });

  it("scenario subject filter returns only matching scenarios", () => {
    const subjects = [...new Set(SCENARIOS.map((s) => s.subject))];
    for (const subject of subjects) {
      const filtered = listScenarios({ subject });
      expect(filtered.length, `No scenarios for subject: ${subject}`).toBeGreaterThan(0);
      expect(filtered.every((s) => s.subject === subject)).toBe(true);
    }
  });
});

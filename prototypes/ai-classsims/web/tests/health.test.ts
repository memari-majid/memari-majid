import { describe, it, expect } from "vitest";
import { isAllowedModel } from "@/lib/ai/model";

describe("isAllowedModel", () => {
  it("accepts valid gateway model strings", () => {
    expect(isAllowedModel("openai/gpt-5-mini")).toBe(true);
    expect(isAllowedModel("anthropic/claude-haiku-4.5")).toBe(true);
  });

  it("rejects invalid model strings", () => {
    expect(isAllowedModel("not-a-model")).toBe(false);
    expect(isAllowedModel("unknown-provider/model")).toBe(false);
    expect(isAllowedModel(42)).toBe(false);
    expect(isAllowedModel(null)).toBe(false);
  });
});

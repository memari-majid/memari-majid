import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("ai", () => ({
  generateObject: vi.fn().mockResolvedValue({ object: [] }),
  generateText: vi.fn().mockResolvedValue({ text: "Let's try that together." }),
}));

import { generateObject, generateText } from "ai";
import { generateStudentResponses, generatePeerResponse } from "@/lib/classroom/service";
import { initializeSessionState } from "@/lib/classroom/session";
import type { SessionConfig } from "@/lib/classroom/types";

const config: SessionConfig = {
  numStudents: 1,
  studentNames: ["Emma"],
  enableMemory: false,
  enablePeerInteractions: false,
  peerInteractionProbability: 0,
  model: "openai/gpt-4o-mini",
};

describe("classroom model selection", () => {
  beforeEach(() => vi.clearAllMocks());

  it("uses the selected model for student replies", async () => {
    const state = initializeSessionState(config);
    await generateStudentResponses(state.studentStates, "What is one half?", [], config);
    expect(generateObject).toHaveBeenCalledWith(expect.objectContaining({ model: config.model }));
  });

  it("uses the selected model for peer replies", async () => {
    const state = initializeSessionState(config);
    await generatePeerResponse("Jamal", "Emma", "One half!", state.studentStates.Emma!, [], config.model);
    expect(generateText).toHaveBeenCalledWith(expect.objectContaining({ model: config.model }));
  });
});

import { groupScenariosByCategory, listScenarios } from "@/lib/classroom/scenarios";

/**
 * GET /api/scenarios — return scenarios for the setup picker.
 *
 * Response always includes a flat `scenarios` array, plus a `groups` array
 * that buckets scenarios under their teacher-prep category in display order
 * so the UI can render a grouped picker without re-sorting.
 *
 * Optional filter query params: ?subject=...&difficulty=...&type=...&category=...
 */
export function GET(req: Request) {
  const url = new URL(req.url);
  const subject = url.searchParams.get("subject") ?? undefined;
  const difficulty = url.searchParams.get("difficulty") ?? undefined;
  const type = url.searchParams.get("type") ?? undefined;
  const category = url.searchParams.get("category") ?? undefined;

  const scenarios = listScenarios({
    subject: subject as never,
    difficulty: difficulty as never,
    type: type as never,
    category: category as never,
  });

  const summarise = (s: import("@/lib/classroom/types").Scenario) => ({
    id: s.id,
    title: s.title,
    description: s.description,
    category: s.category,
    subject: s.subject,
    difficulty: s.difficulty,
    type: s.type,
    gradeLevel: s.gradeLevel,
    topic: s.topic,
    durationMinutes: s.durationMinutes,
    studentNames: s.studentNames,
    tags: s.tags,
  });

  return Response.json({
    scenarios: scenarios.map(summarise),
    groups: groupScenariosByCategory(scenarios).map((g) => ({
      category: g.category,
      scenarios: g.scenarios.map(summarise),
    })),
  });
}

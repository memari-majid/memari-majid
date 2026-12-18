import { buildResearchOptionsCatalog } from "@/lib/classroom/research-design";

/**
 * GET /api/scenarios/options
 * Returns organized experiment-design options for scientific research workflows.
 */
export function GET() {
  return Response.json(buildResearchOptionsCatalog());
}

/**
 * Model selection — all calls route through Vercel AI Gateway.
 * Change PRIMARY_MODEL to swap providers; no other code needs to change.
 */

export const PRIMARY_MODEL = "openai/gpt-5-mini" as const;

export const FALLBACK_MODELS = [
  "openai/gpt-4o-mini",
  "anthropic/claude-haiku-4.5",
] as const;

export const TEMPERATURE = 0.7;

const ALLOWED_PROVIDERS = ["openai", "anthropic", "google", "xai", "mistral", "deepseek", "meta"] as const;

export function isAllowedModel(modelId: unknown): modelId is string {
  if (typeof modelId !== "string") return false;
  if (modelId.length > 80) return false;
  if (!/^[a-z0-9._-]+\/[a-z0-9._-]+$/i.test(modelId)) return false;
  const provider = modelId.split("/", 1)[0]?.toLowerCase();
  return ALLOWED_PROVIDERS.includes(provider as (typeof ALLOWED_PROVIDERS)[number]);
}

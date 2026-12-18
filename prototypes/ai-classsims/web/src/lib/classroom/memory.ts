/**
 * Episodic memory for AI-ClassSims (pgvector via Neon).
 *
 * Optional: only used when a session has `enableMemory = true`. Embeds teacher
 * turns through the Vercel AI Gateway embeddings endpoint and retrieves the
 * top-k semantically similar past turns to enrich the prompt context.
 *
 * Embeddings use voyage/voyage-3-large (1024 dims) through the AI Gateway,
 * matching the `memory_items.embedding` column dimension.
 */
import { db } from "@/lib/db/client";
import { memoryItems } from "@/lib/db/schema";
import { eq, sql } from "drizzle-orm";

const EMBED_MODEL = "voyage/voyage-3-large";
const EMBED_URL = "https://ai-gateway.vercel.sh/v1/embeddings";

function gatewayKey(): string | undefined {
  return process.env.AI_GATEWAY_API_KEY ?? process.env.VERCEL_OIDC_TOKEN;
}

/** True when memory can actually run (creds present). */
export function memoryAvailable(): boolean {
  return Boolean(gatewayKey());
}

async function embed(text: string): Promise<number[] | null> {
  const key = gatewayKey();
  if (!key) return null;
  try {
    const res = await fetch(EMBED_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json", Authorization: `Bearer ${key}` },
      body: JSON.stringify({ model: EMBED_MODEL, input: [text] }),
    });
    if (!res.ok) return null;
    const data = (await res.json()) as { data: { embedding: number[] }[] };
    return data.data[0]?.embedding ?? null;
  } catch {
    return null;
  }
}

/** Store one teacher turn as an episodic memory (best-effort). */
export async function storeMemory(
  sessionId: string,
  turnNumber: number,
  content: string,
): Promise<void> {
  const vector = await embed(content);
  if (!vector) return;
  try {
    await db.insert(memoryItems).values({
      sessionId,
      turnNumber,
      role: "teacher",
      content,
      embedding: vector,
    });
  } catch {
    /* best-effort — memory is non-critical */
  }
}

/** Retrieve top-k past turns most similar to the current message. */
export async function retrieveMemories(
  sessionId: string,
  query: string,
  k = 3,
): Promise<string[]> {
  const vector = await embed(query);
  if (!vector) return [];
  try {
    const literal = `[${vector.join(",")}]`;
    const rows = await db
      .select({ content: memoryItems.content })
      .from(memoryItems)
      .where(eq(memoryItems.sessionId, sessionId))
      .orderBy(sql`${memoryItems.embedding} <=> ${literal}::vector`)
      .limit(k);
    return rows.map((r) => r.content);
  } catch {
    return [];
  }
}

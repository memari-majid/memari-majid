import { db } from "@/lib/db/client";
import { researchParticipants } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const bodySchema = z.object({
  participantCode: z.string().min(2).max(50),
  surveyType: z.enum(["sus", "nasa_tlx", "authenticity"]),
  responses: z.record(z.string(), z.unknown()),
});

export async function POST(req: Request) {
  let json: unknown;
  try { json = await req.json(); }
  catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });

  const [participant] = await db
    .select()
    .from(researchParticipants)
    .where(eq(researchParticipants.participantCode, parsed.data.participantCode))
    .limit(1);

  if (!participant) return Response.json({ error: "Participant not found" }, { status: 404 });

  const current = (participant.surveyData as Record<string, unknown>) ?? {};
  const updated = { ...current, [parsed.data.surveyType]: parsed.data.responses };

  await db
    .update(researchParticipants)
    .set({ surveyData: updated })
    .where(eq(researchParticipants.participantCode, parsed.data.participantCode));

  return Response.json({ ok: true });
}

import { cookies } from "next/headers";
import { db } from "@/lib/db/client";
import { classroomSessions, researchParticipants } from "@/lib/db/schema";
import { eq } from "drizzle-orm";
import { z } from "zod";

const SESSION_COOKIE = "classsims-session";
const bodySchema = z.object({
  participantCode: z.string().min(2).max(50),
  consented: z.boolean(),
});

export async function POST(req: Request) {
  let json: unknown;
  try { json = await req.json(); }
  catch { return Response.json({ error: "Invalid JSON" }, { status: 400 }); }

  const parsed = bodySchema.safeParse(json);
  if (!parsed.success) return Response.json({ error: "Invalid input" }, { status: 400 });
  if (!parsed.data.consented) return Response.json({ error: "Consent required" }, { status: 400 });

  const cookieStore = await cookies();
  const cookieId = cookieStore.get(SESSION_COOKIE)?.value;
  let sessionId: string | undefined;

  if (cookieId) {
    const [session] = await db
      .select({ id: classroomSessions.id })
      .from(classroomSessions)
      .where(eq(classroomSessions.cookieId, cookieId))
      .limit(1);
    sessionId = session?.id;
  }

  const [existing] = await db
    .select({ id: researchParticipants.id })
    .from(researchParticipants)
    .where(eq(researchParticipants.participantCode, parsed.data.participantCode))
    .limit(1);

  if (existing) return Response.json({ error: "Participant code already registered" }, { status: 409 });

  await db.insert(researchParticipants).values({
    participantCode: parsed.data.participantCode,
    sessionId: sessionId ?? undefined,
    consentedAt: new Date(),
    surveyData: {},
  });

  return Response.json({ ok: true });
}

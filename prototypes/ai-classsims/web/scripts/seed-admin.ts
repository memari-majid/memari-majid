/**
 * Seed (or refresh) an admin account for local testing.
 *
 * Usage:
 *   npm run seed:admin
 *   npm run seed:admin -- --email you@example.com --password "Sup3rSecret!"
 */

import { config as loadEnv } from "dotenv";
loadEnv({ path: ".env.local" });
loadEnv();

function flag(name: string): string | undefined {
  const args = process.argv.slice(2);
  const i = args.indexOf(`--${name}`);
  return i >= 0 && args[i + 1] ? args[i + 1] : undefined;
}

async function main() {
  const bcrypt = (await import("bcryptjs")).default;
  const { eq } = await import("drizzle-orm");
  const { getScriptDb, closeScriptDb } = await import("./script-db");
  const { users } = await import("../src/lib/db/schema");

  const db = getScriptDb();

  const email = (flag("email") ?? process.env.ADMIN_SEED_EMAIL ?? "admin@dev.local")
    .trim()
    .toLowerCase();
  const password = flag("password") ?? process.env.ADMIN_SEED_PASSWORD;
  const name = flag("name") ?? "Dev Admin";

  if (!password || password.length < 8) { console.error("Set --password or ADMIN_SEED_PASSWORD (8 characters or more)."); process.exit(1); }

  const passwordHash = await bcrypt.hash(password, 12);
  const now = new Date();

  const [existing] = await db.select().from(users).where(eq(users.email, email)).limit(1);

  if (existing) {
    await db.update(users).set({ passwordHash, name, role: "admin", emailVerified: now }).where(eq(users.id, existing.id));
    console.log(`Updated existing account → admin: ${email}`);
  } else {
    await db.insert(users).values({ email, passwordHash, name, role: "admin", emailVerified: now }).returning();
    console.log(`Created admin account: ${email}`);
  }

  await closeScriptDb();

  console.log("\n─────────────────────────────────────");
  console.log("Sign in at /sign-in with:");
  console.log(`  email:    ${email}`);
  console.log("─────────────────────────────────────");
}

main().catch((e) => { console.error(e); process.exit(1); });

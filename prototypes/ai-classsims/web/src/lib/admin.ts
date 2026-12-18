import { auth } from "@/auth";

/**
 * Returns true if the current session user has the admin role
 * or their email is in the ADMIN_EMAILS env var.
 */
export async function isAdmin(): Promise<boolean> {
  const session = await auth();
  if (!session?.user) return false;
  if (session.user.role === "admin") return true;
  const adminEmails = (process.env.ADMIN_EMAILS ?? "")
    .split(/[,\n]/)
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  return adminEmails.includes((session.user.email ?? "").toLowerCase());
}

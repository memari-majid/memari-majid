"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { signIn } from "next-auth/react";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignInForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const callbackUrl = searchParams.get("callbackUrl") ?? "/dashboard";
  const verified = searchParams.get("verified") === "1";
  const reset = searchParams.get("reset") === "1";
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [unverifiedEmail, setUnverifiedEmail] = useState<string | null>(null);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setUnverifiedEmail(null);
    setPending(true);
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim().toLowerCase();
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    const res = await signIn("credentials", { email, password, redirect: false, callbackUrl });
    setPending(false);
    if (res?.code === "EmailNotVerified") {
      setUnverifiedEmail(email);
      setError("Please verify your email before signing in.");
      return;
    }
    if (res?.error) {
      setError("Invalid email or password.");
      return;
    }
    router.push(callbackUrl);
    router.refresh();
  }

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center gap-8 px-4">
      <h1 className="text-center text-2xl font-bold tracking-tight">AI ClassSims</h1>
      <div className="rounded-2xl border border-primary/20 bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold tracking-tight">Sign in</h2>
        {verified && (
          <p className="mt-2 text-sm text-green-600">Email verified. You can sign in now.</p>
        )}
        {reset && (
          <p className="mt-2 text-sm text-green-600">Password updated. Sign in with your new password.</p>
        )}
        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" autoComplete="current-password" required />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          {unverifiedEmail && (
            <button
              type="button"
              className="text-sm text-primary underline-offset-4 hover:underline"
              disabled={pending}
              onClick={async () => {
                setPending(true);
                await fetch("/api/auth/send-verification", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ email: unverifiedEmail }),
                });
                setPending(false);
                setError("Verification email sent. Check your inbox.");
              }}
            >
              Resend verification email
            </button>
          )}
          <div className="text-right">
            <Link href="/forgot-password" className="text-sm text-primary underline-offset-4 hover:underline">
              Forgot password?
            </Link>
          </div>
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Signing in…" : "Sign in"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          No account?{" "}
          <Link href="/sign-up" className="text-primary underline-offset-4 hover:underline">
            Sign up
          </Link>
        </p>
      </div>
    </div>
  );
}

"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";

import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function SignUpForm() {
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const [verifyPrompt, setVerifyPrompt] = useState(false);
  const [registeredEmail, setRegisteredEmail] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    setPending(true);
    const form = e.currentTarget;
    const email = (form.elements.namedItem("email") as HTMLInputElement).value.trim().toLowerCase();
    const password = (form.elements.namedItem("password") as HTMLInputElement).value;
    const name = (form.elements.namedItem("name") as HTMLInputElement).value.trim();
    const res = await fetch("/api/register", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email, password, name }),
    });
    setPending(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError((j as { error?: string }).error ?? "Registration failed.");
      return;
    }
    const data = (await res.json()) as { verificationSent?: boolean };
    if (data.verificationSent) {
      setRegisteredEmail(email);
      setVerifyPrompt(true);
      return;
    }
    const { signIn } = await import("next-auth/react");
    await signIn("credentials", { email, password, redirect: false });
    router.push("/dashboard");
    router.refresh();
  }

  async function resendVerification() {
    setPending(true);
    setError(null);
    const res = await fetch("/api/auth/send-verification", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ email: registeredEmail }),
    });
    setPending(false);
    if (!res.ok) {
      const j = await res.json().catch(() => ({}));
      setError((j as { error?: string }).error ?? "Could not resend email.");
    }
  }

  if (verifyPrompt) {
    return (
      <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center gap-8 px-4">
        <h1 className="text-center text-2xl font-bold tracking-tight">AI ClassSims</h1>
        <div className="rounded-2xl border border-primary/20 bg-card p-6 shadow-sm">
          <h2 className="text-lg font-semibold tracking-tight">Check your email</h2>
          <p className="mt-4 text-sm text-muted-foreground">
            We sent a verification link to <span className="font-mono text-foreground">{registeredEmail}</span>.
            Open it to activate your account, then sign in.
          </p>
          {error && <p className="mt-2 text-sm text-destructive">{error}</p>}
          <Button type="button" variant="outline" className="mt-6 w-full" disabled={pending} onClick={resendVerification}>
            {pending ? "Sending…" : "Resend verification email"}
          </Button>
          <p className="mt-4 text-center text-sm text-muted-foreground">
            <Link href="/sign-in" className="text-primary underline-offset-4 hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="mx-auto flex min-h-[80vh] w-full max-w-md flex-col justify-center gap-8 px-4">
      <h1 className="text-center text-2xl font-bold tracking-tight">AI ClassSims</h1>
      <div className="rounded-2xl border border-primary/20 bg-card p-6 shadow-sm">
        <h2 className="text-lg font-semibold tracking-tight">Create account</h2>
        <form className="mt-6 flex flex-col gap-4" onSubmit={handleSubmit}>
          <div className="space-y-2">
            <Label htmlFor="name">Name</Label>
            <Input id="name" name="name" type="text" autoComplete="name" />
          </div>
          <div className="space-y-2">
            <Label htmlFor="email">Email</Label>
            <Input id="email" name="email" type="email" autoComplete="email" required />
          </div>
          <div className="space-y-2">
            <Label htmlFor="password">Password</Label>
            <Input id="password" name="password" type="password" autoComplete="new-password" required minLength={8} />
          </div>
          {error && <p className="text-sm text-destructive">{error}</p>}
          <Button type="submit" className="w-full" disabled={pending}>
            {pending ? "Creating account…" : "Create account"}
          </Button>
        </form>
        <p className="mt-4 text-center text-sm text-muted-foreground">
          Have an account?{" "}
          <Link href="/sign-in" className="text-primary underline-offset-4 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}

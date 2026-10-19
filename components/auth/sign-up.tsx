"use client";

import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { Button, Field, Input, TextButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { demoActions } from "@/lib/store";
import { AuthTitle } from "./auth-layout";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const FREE = /@(gmail|outlook|hotmail|yahoo|icloud)\./i;
const linkCls = "focus-ring rounded-tiny text-ink underline decoration-1 underline-offset-3 hover:decoration-accent";

function strength(p: string) {
  let s = 0;
  if (p.length >= 10) s++;
  if (/[A-Z]/.test(p) && /[a-z]/.test(p)) s++;
  if (/\d/.test(p)) s++;
  if (/[^A-Za-z0-9]/.test(p)) s++;
  return s;
}

/** Sign up mirrors sign in: email first, then the details, then the code, then setup. */
export function SignUpForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "details">("email");
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const s = strength(password);

  return (
    <>
      <AuthTitle sub={step === "details" ? "Your name is what approvers see on every decision you make." : "Set up takes about five minutes."}>
        {step === "details" ? "Tell us about you" : "Create your account"}
      </AuthTitle>
      {step === "email" ? (
        <form
          className="flex flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (!EMAIL.test(email)) return setError("Enter a work email, like priya@fieldstone.com.");
            if (FREE.test(email)) return setError("Use your work email so your team can find your workspace.");
            setError(null);
            setStep("details");
          }}
        >
          <Button size="lg" block className="justify-start gap-4 px-5" onClick={() => router.push("/verify?next=/welcome")}>
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src="/google.svg" alt="" width={18} height={18} />
            Sign up with Google
          </Button>
          <div className="my-5 flex items-center gap-4 text-label text-ink-secondary">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <Field label="Work email" error={error}>
            {(f) => <Input id={f.id} size="lg" type="email" autoComplete="email" placeholder="you@company.com" value={email} invalid={f.invalid} aria-describedby={f.describedBy} onChange={(e) => { setEmail(e.target.value); setError(null); }} />}
          </Field>
          <Button type="submit" variant="primary" size="lg" block className="mt-4">
            Continue with email
          </Button>
          <p className="mt-6 text-center text-body text-ink-secondary">
            Already have an account?{" "}
            <Link href="/sign-in" className={linkCls}>
              Sign in
            </Link>
          </p>
        </form>
      ) : (
        <form
          className="flex flex-col gap-5"
          onSubmit={(e) => {
            e.preventDefault();
            if (!name.trim() || s < 2) return;
            const domain = email.split("@")[1]!.split(".")[0]!;
            demoActions.setAccount({ name: name.trim(), email, company: domain.replace(/^./, (c) => c.toUpperCase()), role: "", agentCount: "" });
            router.push(`/verify?next=/welcome&email=${encodeURIComponent(email)}`);
          }}
        >
          <div className="flex items-center gap-3 rounded-card border border-border bg-section px-4 py-3">
            <span className="min-w-0 flex-1 truncate text-body text-ink">{email}</span>
            <TextButton tone="secondary" onClick={() => setStep("email")}>
              Change
            </TextButton>
          </div>
          <Field label="Full name">
            {(f) => <Input id={f.id} size="lg" autoFocus autoComplete="name" placeholder="Maya Chen" value={name} onChange={(e) => setName(e.target.value)} />}
          </Field>
          <Field label="Password">
            {(f) => (
              <Input
                id={f.id}
                size="lg"
                type={show ? "text" : "password"}
                autoComplete="new-password"
                placeholder="At least 10 characters"
                value={password}
                aria-describedby="pw-strength"
                onChange={(e) => setPassword(e.target.value)}
                end={
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="focus-ring flex size-8 items-center justify-center rounded-control text-ink-secondary hover:text-ink [&_svg]:size-4">
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                }
              />
            )}
          </Field>
          <div id="pw-strength" aria-live="polite" className="-mt-2">
            <div className="flex gap-1" aria-hidden>
              {[0, 1, 2, 3].map((i) => (
                <span key={i} className={cn("h-1 flex-1 rounded-full", i < s ? (s >= 3 ? "bg-approved-solid" : "bg-waiting-solid") : "bg-border")} />
              ))}
            </div>
            <p className="mt-1.5 text-label text-ink-secondary">
              {!password ? "Use 10 or more characters with a mix of letters, numbers, and symbols." : s >= 3 ? "Strong password." : s === 2 ? "Good. Add a symbol or number to make it stronger." : "Too weak. Use 10 or more characters."}
            </p>
          </div>
          <Button type="submit" variant="primary" size="lg" block className="mt-2" disabled={!name.trim() || s < 2}>
            Create account
          </Button>
          <p className="-mt-1 text-center text-micro text-ink-secondary">By creating an account you agree to the Warg terms and privacy policy.</p>
        </form>
      )}
    </>
  );
}

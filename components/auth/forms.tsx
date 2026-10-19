"use client";

import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { Eye, EyeOff } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Button, Field, Input, TextButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { AuthTitle } from "./auth-layout";
import { demoActions } from "@/lib/store";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const linkCls = "focus-ring rounded-tiny text-ink underline decoration-1 underline-offset-3 hover:decoration-accent";

function GoogleMark() {
  // The Google mark keeps its own brand colors, so it lives as a static file.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/google.svg" alt="" width={18} height={18} />;
}

/** Mock rules: any work email; the password "fieldstone" signs in. */
export function SignInForm() {
  const router = useRouter();
  const [step, setStep] = useState<"email" | "password">("email");
  const [email, setEmail] = useState("priya@fieldstone.com");
  const [password, setPassword] = useState("");
  const [show, setShow] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  return (
    <>
      <AuthTitle>Sign in to Warg</AuthTitle>
      {step === "email" ? (
        <form
          className="flex flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (!EMAIL.test(email)) return setError("Enter a work email, like priya@fieldstone.com.");
            setError(null);
            setStep("password");
          }}
        >
          <Button size="lg" block className="justify-start gap-4 px-5" onClick={() => router.push("/verify")}>
            <GoogleMark />
            Continue with Google
          </Button>
          <div className="my-5 flex items-center gap-4 text-label text-ink-secondary">
            <span className="h-px flex-1 bg-border" />
            or
            <span className="h-px flex-1 bg-border" />
          </div>
          <Field label="Email address" hideLabel error={error}>
            {(f) => <Input id={f.id} size="lg" type="email" autoComplete="email" placeholder="Email address" value={email} invalid={f.invalid} aria-describedby={f.describedBy} onChange={(e) => setEmail(e.target.value)} />}
          </Field>
          <Button type="submit" variant="primary" size="lg" block className="mt-4">
            Continue
          </Button>
          <p className="mt-5 text-body text-ink-secondary">
            Don&apos;t have an account?{" "}
            <Link href="/sign-up" className={linkCls}>
              Sign up
            </Link>
          </p>
        </form>
      ) : (
        <form
          className="flex flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            setBusy(true);
            window.setTimeout(() => {
              setBusy(false);
              if (password !== "fieldstone") setError("That password is incorrect. Try again or reset it.");
              else {
                // Signing in as the seeded controller replaces any account made at sign up.
                demoActions.setAccount(null);
                router.push(`/verify?email=${encodeURIComponent(email)}`);
              }
            }, 500);
          }}
        >
          <Input
            size="lg"
            readOnly
            aria-label="Email address"
            value={email}
            end={
              <TextButton className="px-2" onClick={() => setStep("email")}>
                Edit
              </TextButton>
            }
          />
          <Field label="Password" hideLabel error={error} className="mt-3">
            {(f) => (
              <Input
                id={f.id}
                size="lg"
                autoFocus
                type={show ? "text" : "password"}
                autoComplete="current-password"
                placeholder="Password"
                value={password}
                invalid={f.invalid}
                aria-describedby={f.describedBy}
                onChange={(e) => {
                  setPassword(e.target.value);
                  setError(null);
                }}
                end={
                  <button type="button" aria-label={show ? "Hide password" : "Show password"} onClick={() => setShow(!show)} className="focus-ring flex size-8 items-center justify-center rounded-control text-ink-secondary hover:text-ink [&_svg]:size-4">
                    {show ? <EyeOff /> : <Eye />}
                  </button>
                }
              />
            )}
          </Field>
          <Link href={`/forgot-password?email=${encodeURIComponent(email)}`} className={cn(linkCls, "mt-4 self-start text-body")}>
            Forgot password?
          </Link>
          <Button type="submit" variant="primary" size="lg" block className="mt-6" loading={busy} disabled={!password}>
            Continue
          </Button>
          <p className="mt-5 text-small text-ink-secondary">For this preview, the password is fieldstone.</p>
        </form>
      )}
    </>
  );
}

export function ForgotForm({ initialEmail }: { initialEmail: string }) {
  const [email, setEmail] = useState(initialEmail);
  const [sent, setSent] = useState(false);
  return (
    <>
      <AuthTitle sub={sent ? `If ${email} has a Warg account, a reset link is on its way. It works for 30 minutes.` : "Enter your email and we will send you a link to reset your password."}>
        {sent ? "Check your email" : "Reset your password"}
      </AuthTitle>
      {!sent && (
        <form
          className="flex flex-col"
          onSubmit={(e) => {
            e.preventDefault();
            if (EMAIL.test(email)) setSent(true);
          }}
        >
          <Field label="Email address">{(f) => <Input id={f.id} size="lg" type="email" value={email} onChange={(e) => setEmail(e.target.value)} />}</Field>
          <Button type="submit" variant="primary" size="lg" block className="mt-4" disabled={!EMAIL.test(email)}>
            Send reset link
          </Button>
        </form>
      )}
      <p className="mt-6 text-center text-body">
        <Link href="/sign-in" className={linkCls}>
          Back to sign in
        </Link>
      </p>
    </>
  );
}

/** Mock rule: 123456 passes. */
export function VerifyForm({ next = "/approvals", email = "priya@fieldstone.com" }: { next?: string; email?: string }) {
  const router = useRouter();
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [wait, setWait] = useState(30);
  useEffect(() => {
    if (wait <= 0) return;
    const t = window.setTimeout(() => setWait((w) => w - 1), 1000);
    return () => window.clearTimeout(t);
  }, [wait]);
  const submit = (v = code) => {
    if (v.length < 6) return;
    if (v !== "123456") setError("That code is not right. Check the latest email or send a new code.");
    else router.push(next.startsWith("/") ? next : "/approvals");
  };
  return (
    <>
      <AuthTitle sub={<>We sent a 6-digit code to {email}</>}>Check your email</AuthTitle>
      <form
        className="flex flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          submit();
        }}
      >
        <label htmlFor="otp" className="sr-only">
          6-digit code
        </label>
        <OTPInput
          id="otp"
          maxLength={6}
          pattern={REGEXP_ONLY_DIGITS}
          value={code}
          autoFocus
          onChange={(v) => {
            setCode(v);
            setError(null);
          }}
          onComplete={submit}
          aria-describedby={error ? "otp-error" : "otp-help"}
          containerClassName={cn("group flex h-12 items-center rounded-control border bg-panel px-4 has-[:focus-visible]:border-accent", error ? "border-rejected-solid" : "border-border-strong")}
          render={({ slots }) => (
            <div className="flex w-full justify-between">
              {slots.map((s, i) => (
                <span
                  key={i}
                  className={cn("tabular flex h-8 w-8 items-center justify-center rounded-tiny text-heading text-ink", s.isActive && "bg-selected", !s.char && "text-ink-tertiary")}
                >
                  {s.char ?? (s.hasFakeCaret ? <span className="h-4 w-px bg-ink" /> : "0")}
                </span>
              ))}
            </div>
          )}
        />
        {error ? (
          <p id="otp-error" className="mt-2 text-label text-rejected">
            {error}
          </p>
        ) : (
          <p id="otp-help" className="mt-2 text-label text-ink-secondary">
            For this preview, the code is 123456.
          </p>
        )}
        <Button type="submit" variant="primary" size="lg" block className="mt-4" disabled={code.length < 6}>
          Continue
        </Button>
      </form>
      <p className="mt-5 text-center text-body text-ink-secondary">
        Didn&apos;t get a code?{" "}
        {wait > 0 ? (
          <span>Resend in {wait}s</span>
        ) : (
          <TextButton onClick={() => setWait(30)}>Resend</TextButton>
        )}
      </p>
      <p className="mt-6 text-center text-body">
        <Link href="/sign-in" className={linkCls}>
          Go back
        </Link>
      </p>
    </>
  );
}

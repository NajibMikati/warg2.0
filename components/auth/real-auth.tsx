"use client";

import { OTPInput, REGEXP_ONLY_DIGITS } from "input-otp";
import { KeyRound } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Button, Field, Input, TextButton } from "@/components/ui";
import { cn } from "@/lib/cn";
import { AuthTitle } from "./showcase";

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const linkCls = "focus-ring rounded-tiny text-ink underline decoration-1 underline-offset-3 hover:decoration-accent";

const PROBLEMS: Record<string, string> = {
  no_workspace: "There is no Warg account for this email yet. Sign up to create one.",
  ambiguous: "This email belongs to more than one workspace. Contact us and we will sort it out.",
  unverified: "Verify your email address first, then try again.",
  failed: "That did not complete. Try again.",
  unavailable: "Sign-in is not available right now. Try again in a moment.",
  no_sso: "SSO is not set up for this email's domain. Sign in another way, or ask your IT team to set it up.",
};

function GoogleMark() {
  // The Google mark keeps its own brand colors, so it lives as a static file.
  // eslint-disable-next-line @next/next/no-img-element
  return <img src="/google.svg" alt="" width={18} height={18} />;
}

function MicrosoftMark() {
  return (
    <svg viewBox="0 0 18 18" width={18} height={18} aria-hidden>
      <path fill="#f25022" d="M1 1h7.5v7.5H1z" />
      <path fill="#7fba00" d="M9.5 1H17v7.5H9.5z" />
      <path fill="#00a4ef" d="M1 9.5h7.5V17H1z" />
      <path fill="#ffb900" d="M9.5 9.5H17V17H9.5z" />
    </svg>
  );
}

/** Warg's own sign-in and sign-up: the pages stay Warg's, and WorkOS does the identity work behind them. */
export function RealAuthForm({ intent, error: initial }: { intent: "signin" | "signup"; error?: string }) {
  const signup = intent === "signup";
  const [step, setStep] = useState<"choose" | "code" | "sso">("choose");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(initial ? (PROBLEMS[initial] ?? PROBLEMS.failed!) : null);
  const [busy, setBusy] = useState(false);
  const verb = signup ? "Sign up" : "Continue";
  const leave = (provider: string) => window.location.assign(`/auth/login?provider=${provider}${signup ? "&intent=signup" : ""}${provider === "sso" ? `&email=${encodeURIComponent(email)}` : ""}`);

  const post = async (path: string, body: object) => {
    const res = await fetch(path, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
    return { ok: res.ok, data: (await res.json().catch(() => ({}))) as { error?: string; problem?: string; next?: string } };
  };
  const send = async () => {
    setBusy(true);
    try {
      const { ok, data } = await post("/auth/code", { email });
      if (ok) {
        setStep("code");
        setError(null);
      } else setError(data.error ?? PROBLEMS.failed!);
    } catch {
      setError(PROBLEMS.failed!);
    } finally {
      setBusy(false);
    }
  };
  const verify = async (value: string) => {
    setBusy(true);
    try {
      const { ok, data } = await post("/auth/code/verify", { email, code: value, intent });
      if (ok && data.next) return window.location.assign(data.next);
      setError(data.problem ? (PROBLEMS[data.problem] ?? PROBLEMS.failed!) : (data.error ?? PROBLEMS.failed!));
      setCode("");
    } catch {
      setError(PROBLEMS.failed!);
    }
    setBusy(false);
  };

  if (step === "code") {
    return (
      <>
        <AuthTitle sub={`We sent a 6-digit code to ${email}.`}>Check your email</AuthTitle>
        <label htmlFor="otp" className="sr-only">
          6-digit code
        </label>
        <OTPInput
          id="otp"
          maxLength={6}
          pattern={REGEXP_ONLY_DIGITS}
          value={code}
          autoFocus
          disabled={busy}
          onChange={(v) => {
            setCode(v);
            setError(null);
          }}
          onComplete={(v: string) => void verify(v)}
          containerClassName={cn("group flex h-12 items-center rounded-control border bg-panel px-4 has-[:focus-visible]:border-accent", error ? "border-rejected-solid" : "border-border-control")}
          render={({ slots }) => (
            <div className="flex w-full justify-between">
              {slots.map((s, i) => (
                <span key={i} className={cn("tabular flex h-8 w-8 items-center justify-center rounded-tiny text-heading text-ink", s.isActive && "bg-selected", !s.char && "text-ink-tertiary")}>
                  {s.char ?? (s.hasFakeCaret ? <span className="h-4 w-px bg-ink" /> : "0")}
                </span>
              ))}
            </div>
          )}
        />
        {error && <p role="alert" className="mt-2 text-small text-rejected">{error}</p>}
        <div className="mt-5 flex justify-between">
          <TextButton tone="secondary" onClick={() => { setStep("choose"); setCode(""); setError(null); }}>
            Use another email
          </TextButton>
          <TextButton tone="secondary" onClick={() => void send()} disabled={busy}>
            Send a new code
          </TextButton>
        </div>
      </>
    );
  }

  const sso = step === "sso";
  return (
    <>
      <AuthTitle sub={signup ? "Set up takes about five minutes." : undefined}>{sso ? "Sign in with SSO" : signup ? "Create your account" : "Sign in to Warg"}</AuthTitle>
      <form
        className="flex flex-col"
        onSubmit={(e) => {
          e.preventDefault();
          if (!EMAIL.test(email)) return setError("Enter a valid email address.");
          setError(null);
          if (sso) leave("sso");
          else void send();
        }}
      >
        {!sso && (
          <>
            <div className="flex flex-col gap-3">
              <Button size="lg" block className="justify-start gap-4 px-5" onClick={() => leave("google")}>
                <GoogleMark />
                {verb} with Google
              </Button>
              <Button size="lg" block className="justify-start gap-4 px-5" onClick={() => leave("microsoft")}>
                <MicrosoftMark />
                {verb} with Microsoft
              </Button>
              <Button size="lg" block className="justify-start gap-4 px-5" onClick={() => { setStep("sso"); setError(null); }}>
                <KeyRound className="size-[18px]" aria-hidden />
                {verb} with SSO
              </Button>
            </div>
            <div className="my-5 flex items-center gap-4 text-label text-ink-secondary">
              <span className="h-px flex-1 bg-border" />
              or
              <span className="h-px flex-1 bg-border" />
            </div>
          </>
        )}
        <Field label="Work email" error={error}>
          {(f) => <Input id={f.id} size="lg" type="email" autoComplete="email" autoFocus={sso} placeholder="you@company.com" value={email} invalid={f.invalid} aria-describedby={f.describedBy} onChange={(e) => { setEmail(e.target.value); setError(null); }} />}
        </Field>
        <Button type="submit" variant="primary" size="lg" block className="mt-4" loading={busy}>
          {sso ? "Continue with SSO" : "Continue with email"}
        </Button>
        {sso ? (
          <TextButton tone="secondary" className="mt-5 self-center" onClick={() => { setStep("choose"); setError(null); }}>
            Other ways to continue
          </TextButton>
        ) : (
          <p className="mt-6 text-center text-body text-ink-secondary">
            {signup ? "Already have an account? " : "Don't have an account? "}
            <Link href={signup ? "/sign-in" : "/sign-up"} className={linkCls}>
              {signup ? "Sign in" : "Sign up"}
            </Link>
          </p>
        )}
      </form>
    </>
  );
}

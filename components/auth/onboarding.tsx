"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { WargMark } from "@/components/brand/warg-mark";
import { Button, Field, Input, Select, TextButton } from "@/components/ui";
import { cn } from "@/lib/cn";

/** Unify 13: one card, three-dot step indicator, Log out top right. */
export function Onboarding() {
  const router = useRouter();
  const [f, setF] = useState({ first: "Priya", last: "Raman", role: "", site: "fieldstone.com", agents: "" });
  const ready = f.first.trim() && f.last.trim() && f.role && f.agents;
  return (
    <div className="flex min-h-dvh flex-col items-center bg-panel px-4 text-ink">
      <div className="flex w-full items-center p-8">
        <WargMark className="text-ink" title="Warg" />
      </div>
      <main className="w-120 max-w-full rounded-dialog border border-border bg-panel px-10 pb-10 pt-8 max-sm:px-5">
        <div className="relative mb-8 flex h-6 items-center justify-center">
          <ol className="flex items-center gap-1.5" aria-label="Step 1 of 3">
            {[0, 1, 2].map((i) => (
              <li key={i} aria-current={i === 0 ? "step" : undefined} className={cn("h-1 rounded-full", i === 0 ? "w-3.5 bg-ink" : "w-1 bg-border-strong")} />
            ))}
          </ol>
          <TextButton tone="secondary" className="absolute right-0 no-underline hover:underline" onClick={() => router.push("/sign-in")}>
            Log out
          </TextButton>
        </div>
        <h1 className="font-serif text-greeting font-medium">Let&apos;s set up your workspace.</h1>
        <p className="mt-2 text-body text-ink-secondary">A few details so Warg can match your team, your agents, and the systems your money moves through.</p>
        <form
          className="mt-8 flex flex-col gap-6"
          onSubmit={(e) => {
            e.preventDefault();
            if (ready) router.push("/approvals?setup=1");
          }}
        >
          <fieldset>
            <legend className="mb-2 text-small font-medium">Your name</legend>
            <div className="grid grid-cols-2 gap-3">
              <Input aria-label="First name" value={f.first} onChange={(e) => setF({ ...f, first: e.target.value })} />
              <Input aria-label="Last name" value={f.last} onChange={(e) => setF({ ...f, last: e.target.value })} />
            </div>
          </fieldset>
          <Field label="Your role">
            {(x) => (
              <Select
                id={x.id}
                placeholder="Choose your role"
                value={f.role || undefined}
                onValueChange={(v) => setF({ ...f, role: v })}
                options={["Finance or controller", "Support operations", "Sales leadership", "IT or security", "Compliance", "Founder or executive"].map((v) => ({ value: v, label: v }))}
              />
            )}
          </Field>
          <Field label="Company website">{(x) => <Input id={x.id} value={f.site} onChange={(e) => setF({ ...f, site: e.target.value })} />}</Field>
          <Field label="How many AI agents do you run today?">
            {(x) => (
              <Select
                id={x.id}
                placeholder="Choose a range"
                value={f.agents || undefined}
                onValueChange={(v) => setF({ ...f, agents: v })}
                options={["None yet", "1 to 2", "3 to 10", "More than 10"].map((v) => ({ value: v, label: v }))}
              />
            )}
          </Field>
          <Button type="submit" variant="primary" size="footer" block disabled={!ready}>
            Continue
          </Button>
        </form>
      </main>
      <p className="mt-6 max-w-120 pb-10 text-center text-micro text-ink-secondary">
        By continuing you agree to the Warg terms and privacy policy on behalf of your organization.
      </p>
    </div>
  );
}

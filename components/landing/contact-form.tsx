"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { contact as c } from "@/content/landing";

/** The contact form. It says thanks only once the message is safely saved (server/api/contact.ts). */
export function ContactForm() {
  const [sent, setSent] = useState(false);
  const [sending, setSending] = useState(false);
  const [failed, setFailed] = useState<string | null>(null);
  if (sent) {
    return (
      <div className="contact-form" role="status">
        <p className="flex items-center gap-2 text-[16px] text-ink">
          <CheckCircle2 className="size-5 text-approved" aria-hidden />
          {c.thanks}
        </p>
      </div>
    );
  }
  return (
    <form
      className="contact-form"
      onSubmit={async (e) => {
        e.preventDefault();
        setSending(true);
        setFailed(null);
        const fields = Object.fromEntries(new FormData(e.currentTarget));
        const source = new URLSearchParams(window.location.search).get("source") ?? undefined;
        try {
          const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ...fields, source }) });
          if (res.ok) setSent(true);
          else {
            const data = (await res.json().catch(() => null)) as { error?: { code?: string; message?: string } } | null;
            setFailed(data?.error?.code === "invalid_request" && data.error.message ? data.error.message : c.notSent);
          }
        } catch {
          setFailed(c.notSent);
        }
        setSending(false);
      }}
    >
      <div className="grid grid-cols-2 gap-3.5 max-[599px]:grid-cols-1">
        <label>
          {c.fields.name}
          <input name="name" autoComplete="name" required />
        </label>
        <label>
          {c.fields.email}
          <input name="email" type="email" autoComplete="email" required />
        </label>
        <label>
          {c.fields.company}
          <input name="company" autoComplete="organization" />
        </label>
        <label>
          {c.fields.agents}
          <select name="agents" defaultValue={c.agentsOptions[0]}>
            {c.agentsOptions.map((o) => (
              <option key={o}>{o}</option>
            ))}
          </select>
        </label>
      </div>
      <label>
        {c.fields.message}
        <textarea name="message" rows={5} />
      </label>
      {/* Hidden from people. Only a bot fills this in. */}
      <input name="website" tabIndex={-1} autoComplete="off" aria-hidden className="hidden" />
      {failed && (
        <p role="alert" className="text-[15px] text-rejected">
          {failed}
        </p>
      )}
      <div>
        <button type="submit" disabled={sending} className="pill pill--filled pill--lg">
          {sending ? c.sending : c.submit}
        </button>
      </div>
    </form>
  );
}

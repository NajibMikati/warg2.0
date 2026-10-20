"use client";

import { CheckCircle2 } from "lucide-react";
import { useState } from "react";
import { contact as c } from "@/content/landing";

/**
 * The contact form. It is not connected to a CRM or inbox yet: submitting confirms on the page only.
 * Wire `onSubmit` to the sales inbox before real traffic arrives (DECISIONS.md section 31).
 */
export function ContactForm() {
  const [sent, setSent] = useState(false);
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
      onSubmit={(e) => {
        e.preventDefault();
        setSent(true);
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
      <div>
        <button type="submit" className="pill pill--filled pill--lg">
          {c.submit}
        </button>
      </div>
    </form>
  );
}

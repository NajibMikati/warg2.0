"use client";

import { CircleCheck, GitBranch, Plus } from "lucide-react";
import { useState } from "react";
import { Button, Textarea } from "@/components/ui";
import { cn } from "@/lib/cn";
import { conditionText, outcomeText } from "@/lib/policy-language";
import { parseRule, ruleNodes } from "@/lib/rule-parser";
import type { PolicyNode } from "@/lib/types";

const examples = ["Refunds over $1,000 from customers under a year go to the Controller", "Block refunds over $5,000", "New customers get store credit instead of cash"];

/**
 * Write one rule in plain words and see the steps it becomes before adding them. Nothing is guessed:
 * words the parser cannot use are shown, and a rule without an outcome cannot be added.
 */
export function RuleWriter({ onAdd, nextId }: { onAdd: (nodes: PolicyNode[]) => void; nextId: () => string }) {
  const [text, setText] = useState("");
  const parsed = text.trim() ? parseRule(text) : undefined;
  const steps = parsed ? ruleNodes(parsed, () => "preview") : [];
  return (
    <section aria-label="Write a rule">
      <h2 className="mb-2 text-label text-ink-secondary">Write a rule</h2>
      <div className="rounded-card border border-border p-4">
        <Textarea
          aria-label="Describe a rule in plain words"
          value={text}
          onChange={(e) => setText(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter" && !e.shiftKey && parsed?.outcome) {
              e.preventDefault();
              onAdd(ruleNodes(parsed, nextId));
              setText("");
            }
          }}
          placeholder="Refunds over $1,000 from customers under a year go to the Controller"
          className="min-h-16"
        />
        {!parsed && (
          <div className="mt-3 flex flex-wrap gap-1.5">
            {examples.map((x) => (
              <button key={x} type="button" onClick={() => setText(x)} className="focus-ring rounded-full border border-border px-2.5 py-1 text-label text-ink-secondary hover:border-border-strong hover:text-ink">
                {x}
              </button>
            ))}
          </div>
        )}
        {parsed && (
          <div aria-live="polite" className="mt-4 flex flex-col gap-1.5">
            {steps.length ? (
              steps.map((n, i) => (
                <div key={i} className="flex items-center gap-2.5 rounded-control border border-border px-3 py-2 text-small">
                  <span className={cn("flex size-5 items-center justify-center rounded-tiny bg-sunken text-ink-secondary [&_svg]:size-3")}>{n.kind === "condition" ? <GitBranch aria-hidden /> : <CircleCheck aria-hidden />}</span>
                  <span className="text-label text-ink-secondary">{n.kind === "condition" ? "If" : "Then"}</span>
                  <span className="text-ink">{n.kind === "condition" ? conditionText(n) : n.kind === "outcome" ? outcomeText(n) : ""}</span>
                </div>
              ))
            ) : (
              <p className="text-small text-ink-secondary">Say what should happen, such as &ldquo;go to the Controller&rdquo;, &ldquo;are blocked&rdquo;, or &ldquo;are approved automatically&rdquo;.</p>
            )}
            {parsed.outcome && !parsed.conditions.length && <p className="text-small text-waiting">No condition found, so this step applies to every action that reaches it.</p>}
            {parsed.unread.length > 0 && (
              <p className="text-small text-waiting">
                Not understood, so left out: {parsed.unread.map((w) => `"${w}"`).join(", ")}.
              </p>
            )}
            <div className="mt-2 flex items-center gap-3">
              <Button
                size="sm"
                variant="primary"
                icon={<Plus />}
                disabled={!parsed.outcome}
                onClick={() => {
                  onAdd(ruleNodes(parsed, nextId));
                  setText("");
                }}
              >
                Add {steps.length} {steps.length === 1 ? "step" : "steps"}
              </Button>
              <span className="text-label text-ink-secondary">Placed where it can run. Drag to reorder.</span>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}

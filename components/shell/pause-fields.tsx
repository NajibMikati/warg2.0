import { Field, Select, Textarea } from "@/components/ui";

/** What a pause asks for: its scope and its reason. */
export function PauseFields({ scope, onScope, options, reason, onReason, autoFocus }: { scope: string; onScope?: (v: string) => void; options: { value: string; label: string }[]; reason: string; onReason?: (v: string) => void; autoFocus?: boolean }) {
  return (
    <>
      <Field label="What to pause">{(f) => <Select id={f.id} value={scope} onValueChange={onScope} options={options} />}</Field>
      <Field label="Reason" help="Required. Shown on every screen and recorded.">
        {(f) => <Textarea id={f.id} autoFocus={autoFocus} aria-describedby={f.describedBy} value={reason} onChange={(e) => onReason?.(e.target.value)} placeholder="Stripe is reporting duplicate refunds. Pausing until it is fixed." />}
      </Field>
    </>
  );
}

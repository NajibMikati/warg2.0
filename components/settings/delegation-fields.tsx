import { Avatar, Combobox, DateRangePicker, Field, Textarea } from "@/components/ui";

/** What a delegation asks for: who, when, and a note for them. */
export function DelegationFields({ person, onPerson, people, range, min, onRange, note, onNote }: { person: string; onPerson?: (v: string) => void; people: { id: string; name: string; title: string }[]; range: { start: string; end: string }; min: string; onRange?: (r: { start: string; end: string }) => void; note: string; onNote?: (v: string) => void }) {
  return (
    <>
      <Field label="Send my approvals to">
        {(f) => <Combobox id={f.id} value={person} onValueChange={(v) => onPerson?.(v)} searchPlaceholder="Search people" options={people.map((u) => ({ value: u.id, label: u.name, description: u.title, leading: <Avatar name={u.name} size={20} /> }))} />}
      </Field>
      <Field label="Dates" help="Approvals go to them from the first day through the last.">
        {(f) => <DateRangePicker id={f.id} describedBy={f.describedBy} value={range} min={min} onChange={(r) => onRange?.(r)} />}
      </Field>
      <Field label="Note" help="Optional. Shown to the person you delegate to.">
        {(f) => <Textarea id={f.id} aria-describedby={f.describedBy} value={note} onChange={(e) => onNote?.(e.target.value)} placeholder="Out for a conference. Refunds over $5,000.00 can wait for me." />}
      </Field>
    </>
  );
}

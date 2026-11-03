import { Checkbox } from "@/components/ui";

const notificationRows = [
  ["Approvals assigned to me", "When an action waits for your decision."],
  ["Approvals close to timing out", "30 minutes before an action you can decide times out."],
  ["Limit suggestions", "When Warg suggests raising an agent's limit."],
  ["Policy published", "When someone publishes a policy you follow."],
  ["Audit exceptions", "When a money exception or customer flag needs review."],
  ["Weekly summary", "Every Monday, what your agents did and what you approved."],
] as const;
const cols = ["Slack", "In app", "Email"];

/** Who hears what, and where. Keyed by row and column, so "0-1" is the first row's In app. */
export function NotificationTable({ slack, checked, onChange }: { slack: boolean; checked: Record<string, boolean>; onChange?: (key: string, on: boolean) => void }) {
  return (
    <table className="w-full border-separate border-spacing-0 overflow-hidden rounded-card border border-border text-body">
      <thead>
        <tr className="h-11 text-label text-ink-secondary">
          <th className="border-b border-border px-4 text-left font-normal">Notify me about</th>
          {cols.map((c) => (
            <th key={c} className="w-24 border-b border-l border-border text-center font-normal">
              {c}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {notificationRows.map(([label, desc], r) => (
          <tr key={label}>
            <td className="border-b border-border px-4 py-3 group-last:border-b-0">
              <p className="font-medium text-ink">{label}</p>
              <p className="text-small text-ink-secondary">{desc}</p>
            </td>
            {cols.map((c, ci) => (
              <td key={c} className="border-b border-l border-border text-center">
                <Checkbox aria-label={`${label} by ${c}`} disabled={ci === 0 && !slack} checked={!!checked[`${r}-${ci}`]} onCheckedChange={(v) => onChange?.(`${r}-${ci}`, v === true)} />
              </td>
            ))}
          </tr>
        ))}
      </tbody>
    </table>
  );
}

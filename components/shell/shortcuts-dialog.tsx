"use client";

import { Dialog, DialogBody, DialogContent, DialogHeader, Kbd } from "@/components/ui";

const groups: { title: string; items: [string, string[]][] }[] = [
  { title: "Everywhere", items: [["Search", ["⌘", "K"]], ["Keyboard shortcuts", ["?"]], ["Go to Workflows", ["G", "T"]], ["Go to Cases", ["G", "C"]], ["Go to Past cases", ["G", "P"]], ["Go to Report", ["G", "R"]], ["Go to Agents", ["G", "G"]]] },
  { title: "Workflows and cases", items: [["Next and previous", ["J", "K"]], ["Open", ["Enter"]], ["Find", ["/"]]] },
  { title: "A case", items: [["Older and newer case", ["J", "K"]], ["Back to its workflow", ["Esc"]]] },
];

export function ShortcutsDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent width={560}>
        <DialogHeader title="Keyboard shortcuts" />
        <DialogBody className="flex flex-col gap-6">
          {groups.map((g) => (
            <section key={g.title}>
              <h3 className="mb-2 text-label text-ink-secondary">{g.title}</h3>
              <ul className="divide-y divide-border rounded-card border border-border">
                {g.items.map(([label, keys]) => (
                  <li key={label} className="flex h-10 items-center justify-between px-4 text-body">
                    {label}
                    <span className="flex gap-1">
                      {keys.map((k) => (
                        <Kbd key={k}>{k}</Kbd>
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            </section>
          ))}
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}

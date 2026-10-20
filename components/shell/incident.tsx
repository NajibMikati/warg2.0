"use client";

import { OctagonPause } from "lucide-react";
import { useState } from "react";
import { Banner, Button, Dialog, DialogBody, DialogContent, DialogFooter, DialogHeader, Field, Select, Textarea, toast } from "@/components/ui";
import { getUser, listActionTypes } from "@/lib/data";
import { formatTime } from "@/lib/format";
import { useAppState } from "@/lib/store";

/** True when the incident holds this action type. */
export function isHeld(incident: { scope: string } | null, type: string) {
  return !!incident && (incident.scope === "all" || incident.scope === type);
}

/** One control pauses every agent or one action type. Pausing and resuming both need a reason and land on the record (ADDENDUM-02 B5.34). */
export function PauseDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { startIncident } = useAppState();
  const [scope, setScope] = useState("all");
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent width={504}>
        <DialogHeader title="Pause agents" />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) return;
            startIncident(scope, reason.trim());
            toast(scope === "all" ? "Every agent is paused." : "Paused.", { tone: "neutral", body: "New actions wait in Approvals. Nothing runs until you resume." });
            onOpenChange(false);
            setReason("");
          }}
        >
          <DialogBody className="flex flex-col gap-4">
            <p className="text-body text-ink-secondary">Agents keep proposing, but nothing runs. Every new action waits in Approvals, and waiting actions are held, until someone resumes.</p>
            <Field label="What to pause">
              {(f) => (
                <Select
                  id={f.id}
                  value={scope}
                  onValueChange={setScope}
                  options={[{ value: "all", label: "Every agent, every action" }, ...listActionTypes().map((t) => ({ value: t.id, label: `Every ${t.noun}, from any agent` }))]}
                />
              )}
            </Field>
            <Field label="Reason" help="Required. Shown on every screen and recorded.">
              {(f) => <Textarea id={f.id} autoFocus aria-describedby={f.describedBy} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Stripe is reporting duplicate refunds. Pausing until it is fixed." />}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button size="footer" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="footer" variant="danger" disabled={!reason.trim()}>
              Pause
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

function ResumeDialog({ open, onOpenChange }: { open: boolean; onOpenChange: (o: boolean) => void }) {
  const { endIncident } = useAppState();
  const [reason, setReason] = useState("");
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent width={504}>
        <DialogHeader title="Resume agents" />
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (!reason.trim()) return;
            endIncident(reason.trim());
            toast("Agents resumed.", { body: "Held actions can be decided again." });
            onOpenChange(false);
            setReason("");
          }}
        >
          <DialogBody>
            <Field label="Why is it safe to resume?" help="Required. Recorded with the resume.">
              {(f) => <Textarea id={f.id} autoFocus aria-describedby={f.describedBy} value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Stripe confirmed the fix at 3:10 PM." />}
            </Field>
          </DialogBody>
          <DialogFooter>
            <Button size="footer" onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" size="footer" variant="primary" disabled={!reason.trim()}>
              Resume
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}

/** Shown on every screen while agents are paused. */
export function IncidentBanner() {
  const { incident } = useAppState();
  const [resume, setResume] = useState(false);
  if (!incident) return null;
  const what = incident.scope === "all" ? "Every agent is paused" : `Every ${listActionTypes().find((t) => t.id === incident.scope)?.noun ?? incident.scope} is paused`;
  return (
    <>
      <Banner tone="rejected" bleed role="alert" icon={<OctagonPause aria-hidden />} actions={<Button size="sm" onClick={() => setResume(true)}>Resume</Button>}>
        <b className="font-medium">Incident mode.</b> {what} since {formatTime(incident.at)} by {getUser(incident.by)?.name}: {incident.reason} Waiting actions are held.
      </Banner>
      <ResumeDialog open={resume} onOpenChange={setResume} />
    </>
  );
}

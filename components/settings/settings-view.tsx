"use client";

import { Bell, BookOpen, Bot, Building2, Clock, Globe, MapPin, Plug, Search, Trash2, UserRound, UserRoundCheck, Users, Briefcase, ChevronRight, ShieldCheck, Activity, Scale, History } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  Avatar,
  Toggle,
  DateRangePicker,
  Banner,
  Button,
  Checkbox,
  Combobox,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  Field,
  FieldRow,
  FieldRows,
  IconButton,
  InlineState,
  Input,
  Select,
  Slider,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextButton,
  Textarea,
  TokenChip,
  toast,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { ControlsSection } from "./controls-section";
import { ValueReport } from "./value-report";
import { SlackPreview } from "@/components/approvals/slack-preview";
import { HealthSection } from "./health-section";
import { AuthoritySection } from "./authority-section";
import { ActivitySection } from "./activity-section";
import { TODAY } from "@/lib/clock";
import { BrandLogo } from "@/components/brand/brand-logo";
import { getCurrentUser, getUser, getWorkspace, listUsers, listWaitingActions } from "@/lib/data";
import { formatWeekday } from "@/lib/format";
import { useAppState, useIdentity } from "@/lib/store";
import type { Role } from "@/lib/types";

const nav = [
  { group: "Personal", items: [["profile", "Profile", UserRound], ["notifications", "Notifications", Bell], ["delegation", "Delegation", UserRoundCheck]] },
  { group: "Workspace", items: [["general", "General", Building2], ["team", "Team", Users], ["authority", "Approval authority", Scale], ["controls", "Controls", ShieldCheck], ["activity", "Activity", History]] },
  { group: "Connections", items: [["agents", "Agents", Bot], ["integrations", "Integrations", Plug], ["health", "Health", Activity]] },
] as const;

export function SettingsView({ section }: { section: string }) {
  const pathname = usePathname();
  const navRef = useRef<HTMLElement>(null);
  // On a phone, the row of sections starts with the current one in view.
  useEffect(() => {
    const nav = navRef.current;
    const on = nav?.querySelector<HTMLElement>('[aria-current="page"]');
    if (nav && on && nav.scrollWidth > nav.clientWidth) nav.scrollLeft = on.offsetLeft - (nav.clientWidth - on.offsetWidth) / 2;
  }, [pathname]);
  return (
    <div className="flex min-h-0 flex-1 max-md:flex-col">
      {/* On a phone the sections are one row that scrolls sideways, so the page keeps the screen. */}
      <nav ref={navRef} aria-label="Settings" className="w-50 shrink-0 overflow-y-auto border-r border-border px-3 py-5 max-md:flex max-md:w-full max-md:items-center max-md:gap-1 max-md:overflow-x-auto max-md:overflow-y-hidden max-md:border-b max-md:border-r-0 max-md:py-2">
        {nav.map((g) => (
          <div key={g.group} className="mb-5 max-md:mb-0 max-md:shrink-0">
            <p className="px-2 pb-1.5 text-label text-ink-secondary max-md:hidden">{g.group}</p>
            <ul className="flex flex-col gap-0.5 max-md:flex-row max-md:gap-1">
              {g.items.map(([id, label, Icon]) => {
                const href = id === "agents" ? "/agents" : `/settings/${id}`;
                const active = pathname === href;
                return (
                  <li key={id}>
                    <Link
                      href={href}
                      aria-current={active ? "page" : undefined}
                      className={cn("focus-ring flex h-8.5 items-center gap-2.5 whitespace-nowrap rounded-control px-2 text-body [&_svg]:size-4 max-md:[&_svg]:hidden", active ? "bg-selected text-ink" : "text-ink-secondary hover:bg-hover hover:text-ink")}
                    >
                      <Icon aria-hidden strokeWidth={1.5} />
                      {label}
                    </Link>
                  </li>
                );
              })}
            </ul>
          </div>
        ))}
      </nav>
      <div className="min-h-0 flex-1 overflow-y-auto">
        <div className="mx-auto max-w-160 px-6 py-16 max-md:py-8">
          {section === "profile" && <Profile />}
          {section === "notifications" && <Notifications />}
          {section === "delegation" && <Delegation />}
          {section === "general" && <General />}
          {section === "team" && <Team />}
          {section === "integrations" && <Integrations />}
          {section === "controls" && <ControlsSection />}
          {section === "health" && <HealthSection />}
          {section === "authority" && <AuthoritySection />}
          {section === "activity" && <ActivitySection />}
          {!["profile", "notifications", "delegation", "general", "team", "integrations", "controls", "health", "authority", "activity"].includes(section) && <InlineState title="This settings page does not exist." />}
        </div>
      </div>
    </div>
  );
}

function PageTitle({ title, description, action }: { title: string; description: string; action?: React.ReactNode }) {
  return (
    <div className="mb-8 flex items-start gap-4 border-b border-border pb-8">
      <div className="flex-1">
        <h1 className="text-title font-semibold text-ink">{title}</h1>
        <p className="mt-1 text-body text-ink-secondary">{description}</p>
      </div>
      {action}
    </div>
  );
}

function Section({ title, description, action, children }: { title: string; description?: string; action?: React.ReactNode; children: React.ReactNode }) {
  return (
    <section className="mb-10">
      <div className="mb-4 flex items-start gap-4">
        <div className="flex-1">
          <h2 className="text-heading font-semibold text-ink">{title}</h2>
          {description && <p className="text-small text-ink-secondary">{description}</p>}
        </div>
        {action}
      </div>
      {children}
    </section>
  );
}

/* ------------------------------------------------------------------ Profile */

function Profile() {
  const ident = useIdentity();
  const { updateAccount } = useAppState();
  const me = { ...getCurrentUser(), name: ident.name, email: ident.email, title: ident.title };
  const [editing, setEditing] = useState(false);
  const [photo, setPhoto] = useState<string | undefined>();
  const [cropSrc, setCropSrc] = useState<string | null>(null);
  const [form, setForm] = useState({ first: me.name.split(" ")[0]!, last: me.name.split(" ").slice(1).join(" "), title: me.title, team: me.team, location: me.location ?? "", tz: "Eastern Time" });
  const fileRef = useRef<HTMLInputElement>(null);

  return (
    <>
      <PageTitle title="Profile" description="How you appear to your team and in the decision record." />
      <Section
        title="General"
        description={editing ? "Update your profile information" : "Your details"}
        action={
          editing ? (
            <div className="flex gap-2">
              <Button
                variant="primary"
                onClick={() => {
                  updateAccount({ name: `${form.first} ${form.last}`.trim(), role: form.title });
                  setEditing(false);
                  toast("Saved.", { body: "Your profile is updated everywhere." });
                }}
              >
                Save
              </Button>
              <Button variant="ghost" onClick={() => setEditing(false)}>
                Cancel
              </Button>
            </div>
          ) : (
            <Button onClick={() => setEditing(true)}>Edit</Button>
          )
        }
      >
        <div className="mb-6 flex items-center gap-4">
          <Avatar name={me.name} src={photo} size={56} />
          {editing ? (
            <div>
              <TextButton onClick={() => fileRef.current?.click()}>Upload photo</TextButton>
              <p className="text-small text-ink-secondary">A square .jpg or .png works best, at least 400 by 400.</p>
              <input
                ref={fileRef}
                type="file"
                accept="image/png,image/jpeg"
                className="sr-only"
                aria-label="Upload photo"
                onChange={(e) => {
                  const f = e.target.files?.[0];
                  if (f) setCropSrc(URL.createObjectURL(f));
                  e.target.value = "";
                }}
              />
            </div>
          ) : (
            <div>
              <p className="text-body font-medium text-ink">{me.name}</p>
              <p className="text-body text-ink-secondary">{me.email}</p>
            </div>
          )}
        </div>
        {editing ? (
          <div className="grid grid-cols-2 gap-4">
            <Field label="First name">{(f) => <Input id={f.id} value={form.first} onChange={(e) => setForm({ ...form, first: e.target.value })} />}</Field>
            <Field label="Last name">{(f) => <Input id={f.id} value={form.last} onChange={(e) => setForm({ ...form, last: e.target.value })} />}</Field>
            <Field label="Email" className="col-span-2" help="Ask an admin to change your email.">
              {(f) => <Input id={f.id} value={me.email} readOnly aria-describedby={f.describedBy} />}
            </Field>
            <Field label="Title">{(f) => <Input id={f.id} value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} />}</Field>
            <Field label="Team">{(f) => <Select id={f.id} value={form.team} onValueChange={(v) => setForm({ ...form, team: v })} options={["Finance", "Support", "Sales", "IT", "Operations", "Compliance"].map((t) => ({ value: t, label: t }))} />}</Field>
            <Field label="Location" className="col-span-2">{(f) => <Input id={f.id} value={form.location} onChange={(e) => setForm({ ...form, location: e.target.value })} />}</Field>
          </div>
        ) : (
          <FieldRows bordered>
            <FieldRow icon={<Briefcase />} label="Title">{form.title}</FieldRow>
            <FieldRow icon={<Users />} label="Team">{form.team}</FieldRow>
            <FieldRow icon={<MapPin />} label="Location">{form.location || <TextButton onClick={() => setEditing(true)}>Add</TextButton>}</FieldRow>
            <FieldRow icon={<Clock />} label="Time zone">{form.tz}</FieldRow>
          </FieldRows>
        )}
      </Section>
      <CropDialog
        src={cropSrc}
        onClose={() => setCropSrc(null)}
        onApply={(url) => {
          setPhoto(url);
          setCropSrc(null);
          toast("Photo updated.", { body: "Save your profile to keep it." });
        }}
      />
    </>
  );
}

function CropDialog({ src, onClose, onApply }: { src: string | null; onClose: () => void; onApply: (url: string) => void }) {
  const [zoom, setZoom] = useState([1]);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const drag = useRef<{ x: number; y: number } | null>(null);
  const imgRef = useRef<HTMLImageElement>(null);
  const SIZE = 240;
  const apply = () => {
    const img = imgRef.current;
    if (!img) return;
    const c = document.createElement("canvas");
    c.width = c.height = 400;
    const ctx = c.getContext("2d")!;
    const base = Math.max(SIZE / img.naturalWidth, SIZE / img.naturalHeight) * zoom[0]!;
    const w = img.naturalWidth * base;
    const h = img.naturalHeight * base;
    const k = 400 / SIZE;
    ctx.drawImage(img, ((SIZE - w) / 2 + pos.x) * k, ((SIZE - h) / 2 + pos.y) * k, w * k, h * k);
    onApply(c.toDataURL("image/jpeg", 0.9));
  };
  return (
    <Dialog open={!!src} onOpenChange={(o) => !o && onClose()}>
      <DialogContent width={504}>
        <DialogHeader title="Adjust your profile photo" />
        <DialogBody className="flex flex-col items-center gap-6">
          <div
            className="relative size-60 cursor-grab touch-none overflow-hidden rounded-card bg-ink"
            onPointerDown={(e) => {
              (e.target as HTMLElement).setPointerCapture(e.pointerId);
              drag.current = { x: e.clientX - pos.x, y: e.clientY - pos.y };
            }}
            onPointerMove={(e) => drag.current && setPos({ x: e.clientX - drag.current.x, y: e.clientY - drag.current.y })}
            onPointerUp={() => (drag.current = null)}
          >
            {src && (
              // eslint-disable-next-line @next/next/no-img-element
              <img ref={imgRef} src={src} alt="Your new photo" draggable={false} className="absolute left-1/2 top-1/2 max-w-none select-none" style={{ transform: `translate(calc(-50% + ${pos.x}px), calc(-50% + ${pos.y}px)) scale(${zoom[0]})`, minWidth: SIZE, minHeight: SIZE, objectFit: "cover" }} />
            )}
            {/* Dim everything outside the circle the avatar will use. */}
            <svg aria-hidden viewBox="0 0 240 240" className="pointer-events-none absolute inset-0 size-full">
              <path fillRule="evenodd" fill="var(--scrim)" d="M0 0h240v240H0z M120 0a120 120 0 1 0 0.01 0z" />
              <circle cx="120" cy="120" r="119.5" fill="none" stroke="var(--on-solid)" strokeOpacity={0.6} />
            </svg>
          </div>
          <div className="w-60">
            <Slider label="Zoom" min={1} max={3} step={0.01} value={zoom} onValueChange={setZoom} />
          </div>
        </DialogBody>
        <DialogFooter>
          <Button size="footer" onClick={onClose}>
            Cancel
          </Button>
          <Button size="footer" variant="primary" onClick={apply}>
            Apply
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ Notifications */

const notificationRows = [
  ["Approvals assigned to me", "When an action waits for your decision."],
  ["Approvals close to timing out", "30 minutes before an action you can decide times out."],
  ["Limit suggestions", "When Warg suggests raising an agent's limit."],
  ["Policy published", "When someone publishes a policy you follow."],
  ["Audit exceptions", "When a money exception or customer flag needs review."],
  ["Weekly summary", "Every Monday, what your agents did and what you approved."],
] as const;

function Notifications() {
  const { slackConnected: slack, setSlackConnected, completeSetup } = useAppState();
  const ident = useIdentity();
  const handle = ident.email.split("@")[0];
  const setSlack = (v: boolean) => {
    setSlackConnected(v);
    if (v) completeSetup("slack");
  };
  const [m, setM] = useState<Record<string, boolean>>({ "0-1": true, "0-2": true, "1-1": true, "1-2": true, "2-2": true, "3-1": true, "4-1": true, "4-2": true, "5-2": true });
  const cols = ["Slack", "In app", "Email"];
  return (
    <>
      <PageTitle title="Notifications" description="Choose where Warg tells you about things that need you." />
      <div className="mb-6 flex items-center gap-4 rounded-card border border-border p-4">
        <BrandLogo name="Slack" size={32} />
        <div className="flex-1">
          <p className="text-body font-medium">Slack</p>
          <p className="text-small text-ink-secondary">{slack ? `Notifications go to @${handle} in the ${ident.company} workspace.` : "Connect Slack to get notifications and approve from Slack."}</p>
        </div>
        {slack ? (
          <span className="flex items-center gap-1.5 text-body text-approved">
            <span className="size-1.5 rounded-full bg-approved-solid" />
            Connected
          </span>
        ) : (
          <Button onClick={() => { setSlack(true); toast("Slack connected.", { body: "You can now turn on Slack notifications." }); }}>Connect</Button>
        )}
      </div>
      <section aria-label="Slack preview" className="mb-6">
        <h2 className="mb-2 text-label text-ink-secondary">What an approval looks like in Slack</h2>
        <SlackPreview action={listWaitingActions().find((a) => a.amount != null && a.type === "refund") ?? listWaitingActions()[0]!} channel={`@${handle}`} />
      </section>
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
                  <Checkbox
                    aria-label={`${label} by ${c}`}
                    disabled={ci === 0 && !slack}
                    checked={!!m[`${r}-${ci}`]}
                    onCheckedChange={(v) => setM({ ...m, [`${r}-${ci}`]: v === true })}
                  />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {!slack && <p className="mt-3 text-small text-ink-secondary">Connect Slack to turn on the Slack column.</p>}
    </>
  );
}

/* ------------------------------------------------------------------ Delegation */

function Delegation() {
  const { delegation, setDelegation } = useAppState();
  const me = getCurrentUser();
  const [person, setPerson] = useState(delegation?.userId ?? "usr_daniel");
  const [start, setStart] = useState("2026-10-19");
  const [end, setEnd] = useState(delegation?.until.slice(0, 10) ?? "2026-10-23");
  const [note, setNote] = useState(delegation?.note ?? "");
  const invalid = end < start;
  return (
    <>
      <PageTitle title="Delegation" description="Send your approvals to someone else while you are away. Every decision they make is recorded under their name." />
      {delegation && (
        <Banner tone="neutral" className="mb-6" actions={<TextButton onClick={() => { setDelegation(null); toast("Delegation ended.", { tone: "neutral", body: "Your approvals come back to you." }); }}>End now</TextButton>}>
          Your approvals go to {getUser(delegation.userId)?.name} until {formatWeekday(delegation.until)}.
        </Banner>
      )}
      <Section title="When you are away">
        <form
          className="flex flex-col gap-4"
          onSubmit={(e) => {
            e.preventDefault();
            if (invalid) return;
            setDelegation({ userId: person, until: `${end}T17:00:00-04:00`, note });
            toast("Delegation saved.", { body: `${getUser(person)?.name} gets your approvals until ${formatWeekday(`${end}T17:00:00-04:00`)}.` });
          }}
        >
          <Field label="Send my approvals to">
            {(f) => (
              <Combobox
                id={f.id}
                value={person}
                onValueChange={setPerson}
                searchPlaceholder="Search people"
                options={listUsers()
                  .filter((u) => u.id !== me.id && u.role !== "auditor")
                  .map((u) => ({ value: u.id, label: u.name, description: u.title, leading: <Avatar name={u.name} size={20} /> }))}
              />
            )}
          </Field>
          <Field label="Dates" help="Approvals go to them from the first day through the last.">
            {(f) => (
              <DateRangePicker
                id={f.id}
                describedBy={f.describedBy}
                value={{ start, end }}
                min={TODAY}
                onChange={(r) => {
                  setStart(r.start);
                  setEnd(r.end);
                }}
              />
            )}
          </Field>
          <Field label="Note" help="Optional. Shown to the person you delegate to.">
            {(f) => <Textarea id={f.id} aria-describedby={f.describedBy} value={note} onChange={(e) => setNote(e.target.value)} placeholder="Out for a conference. Refunds over $5,000.00 can wait for me." />}
          </Field>
          <div>
            <Button type="submit" variant="primary" disabled={invalid}>
              Save
            </Button>
          </div>
        </form>
      </Section>
    </>
  );
}

/* ------------------------------------------------------------------ General */

function General() {
  const ident = useIdentity();
  const { updateAccount, shadow, setShadow } = useAppState();
  const ws = { ...getWorkspace(), name: ident.company };
  const [name, setName] = useState(ws.name);
  return (
    <>
      <PageTitle title="General" description={`Settings for everyone in the ${ident.company} workspace.`} />
      <form
        className="flex flex-col gap-4"
        onSubmit={(e) => {
          e.preventDefault();
          updateAccount({ company: name.trim() || ws.name });
          toast("Saved.", { body: "Workspace settings are updated." });
        }}
      >
        <Field label="Workspace name">{(f) => <Input id={f.id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
        <Field label="Company website" help="Shown on audit reports.">
          {(f) => <Input id={f.id} defaultValue={ws.website} icon={<Globe />} aria-describedby={f.describedBy} />}
        </Field>
        <div className="grid grid-cols-2 gap-4">
          <Field label="Currency">{(f) => <Select id={f.id} defaultValue="USD" options={[{ value: "USD", label: "US dollar" }, { value: "EUR", label: "Euro" }, { value: "GBP", label: "British pound" }]} />}</Field>
          <Field label="Approval timeout" help="Actions nobody decides in time are rejected and the agent is told.">
            {(f) => <Select id={f.id} aria-describedby={f.describedBy} defaultValue="4" options={[["1", "1 hour"], ["4", "4 hours"], ["24", "24 hours"]].map(([v, l]) => ({ value: v!, label: l! }))} />}
          </Field>
        </div>
        <div>
          <Button type="submit" variant="primary">
            Save
          </Button>
        </div>
      </form>
      <section aria-label="Watch only" className="mt-12 flex items-start gap-4 border-t border-border pt-8">
        <div className="flex-1">
          <h2 className="text-heading font-semibold text-ink">Watch only</h2>
          <p className="mt-1 text-small text-ink-secondary">
            Warg records what it would decide for every action but lets everything through. New workspaces start here, and the{" "}
            <Link href="/shadow" className="text-ink underline decoration-1 underline-offset-3">
              shadow report
            </Link>{" "}
            shows what it would have done.
          </p>
        </div>
        <Toggle
          aria-label="Watch only for the whole workspace"
          checked={shadow.workspace}
          onCheckedChange={(v) => {
            setShadow({ ...shadow, workspace: v });
            toast(v ? "Watch only is on." : "Warg is deciding again.", { tone: "neutral", body: v ? "Every action runs. Warg records what it would have done." : "Policies decide and hold actions as before." });
          }}
        />
      </section>
      <ValueReport />
    </>
  );
}

/* ------------------------------------------------------------------ Team */

const roleOptions = [
  { value: "admin", label: "Admin" },
  { value: "approver", label: "Approver" },
  { value: "auditor", label: "Auditor" },
];

function Team() {
  const me = getCurrentUser();
  const [tab, setTab] = useState("members");
  const [q, setQ] = useState("");
  const [roleFilter, setRoleFilter] = useState("all");
  const [roles, setRoles] = useState<Record<string, Role>>(Object.fromEntries(listUsers().map((u) => [u.id, u.role])));
  const { invites: pending, addInvites, cancelInvite, completeSetup } = useAppState();
  const [inviteOpen, setInviteOpen] = useState(false);
  const members = listUsers().filter((u) => (roleFilter === "all" || roles[u.id] === roleFilter) && `${u.name} ${u.email}`.toLowerCase().includes(q.toLowerCase()));

  return (
    <>
      <PageTitle title="Team" description={`${listUsers().length} members`} action={<Button variant="primary" onClick={() => setInviteOpen(true)}>Invite</Button>} />
      <Tabs value={tab} onValueChange={setTab}>
        <TabsList className="mb-5">
          <TabsTrigger value="members" count={listUsers().length}>
            Members
          </TabsTrigger>
          <TabsTrigger value="pending" count={pending.length || undefined}>
            Pending
          </TabsTrigger>
        </TabsList>
      <TabsContent value={tab} forceMount className="outline-none">
      <div className="mb-4 flex gap-2">
        <Input size="sm" icon={<Search />} aria-label="Search members" placeholder="Search" className="w-60" value={q} onChange={(e) => setQ(e.target.value)} />
        <Select aria-label="Role" size="sm" className="w-36" value={roleFilter} onValueChange={setRoleFilter} options={[{ value: "all", label: "All roles" }, ...roleOptions]} />
      </div>
      <div className="overflow-hidden rounded-card border border-border">
        <table className="w-full border-separate border-spacing-0 text-body">
          <thead>
            <tr className="h-10 text-label text-ink-secondary">
              <th className="border-b border-border pl-4 text-left font-normal">Name</th>
              <th className="border-b border-border px-4 text-left font-normal">Email</th>
              <th className="w-40 border-b border-border px-4 text-left font-normal">Role</th>
              <th className="w-12 border-b border-border" />
            </tr>
          </thead>
          <tbody>
            {tab === "members"
              ? members.map((u) => (
                  <tr key={u.id} className="h-15">
                    <td className="border-b border-border pl-4">
                      <span className="flex items-center gap-3">
                        <Avatar name={u.name} size={28} />
                        <span>
                          <span className="block text-ink">{u.name}</span>
                          <span className="block text-small text-ink-secondary">{u.title}</span>
                        </span>
                      </span>
                    </td>
                    <td className="max-w-0 truncate border-b border-border px-4 text-ink-secondary">{u.email}</td>
                    <td className="border-b border-border px-4">
                      <Select
                        aria-label={`Role for ${u.name}`}
                        size="sm"
                        disabled={u.id === me.id}
                        value={roles[u.id]}
                        onValueChange={(v) => {
                          setRoles({ ...roles, [u.id]: v as Role });
                          toast("Role changed.", { body: `${u.name} is now ${v === "admin" ? "an admin" : `an ${v}`}.` });
                        }}
                        options={roleOptions}
                      />
                    </td>
                    <td className="border-b border-border" />
                  </tr>
                ))
              : pending.map((p) => (
                  <tr key={p.email} className="h-15">
                    <td className="border-b border-border pl-4">
                      <span className="flex items-center gap-3">
                        <Avatar name={p.email} size={28} pending />
                        <span className="text-ink-secondary">Pending invitation</span>
                      </span>
                    </td>
                    <td className="border-b border-border px-4 text-ink-secondary">{p.email}</td>
                    <td className="border-b border-border px-4 text-ink-secondary">{roleOptions.find((r) => r.value === p.role)?.label}</td>
                    <td className="border-b border-border pr-2">
                      <IconButton label={`Cancel invitation for ${p.email}`} onClick={() => { cancelInvite(p.email); toast("Invitation canceled.", { tone: "neutral" }); }}>
                        <Trash2 />
                      </IconButton>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
        {tab === "pending" && pending.length === 0 && <InlineState title="No pending invitations." />}
      </div>
      </TabsContent>
      </Tabs>
      <InviteDialog
        open={inviteOpen}
        onOpenChange={setInviteOpen}
        onSend={(emails, role) => {
          addInvites(emails.map((email) => ({ email, role })));
          completeSetup("team");
          setTab("pending");
          toast("Invites sent.", { body: `${emails.length} ${emails.length === 1 ? "person was" : "people were"} invited as ${role}.` });
        }}
      />
    </>
  );
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

function InviteDialog({ open, onOpenChange, onSend }: { open: boolean; onOpenChange: (o: boolean) => void; onSend: (emails: string[], role: Role) => void }) {
  const [tokens, setTokens] = useState<string[]>([]);
  const [draft, setDraft] = useState("");
  const [role, setRole] = useState<Role>("approver");
  const commit = (raw: string) => {
    const parts = raw.split(/[\s,;]+/).filter(Boolean);
    if (parts.length) setTokens((t) => [...t, ...parts.filter((p) => !t.includes(p))]);
    setDraft("");
  };
  const valid = tokens.length > 0 && tokens.every((t) => EMAIL.test(t));
  return (
    <Dialog
      open={open}
      onOpenChange={(o) => {
        onOpenChange(o);
        if (!o) {
          setTokens([]);
          setDraft("");
        }
      }}
    >
      <DialogContent width={476}>
        <DialogHeader title="Invite team members" />
        <DialogBody className="flex flex-col gap-5">
          <Field label="Emails" help="Press Enter or comma after each address." error={tokens.some((t) => !EMAIL.test(t)) ? "Fix the highlighted addresses." : undefined}>
            {(f) => (
              <div className="flex min-h-11 flex-wrap items-center gap-1.5 rounded-control border border-border-strong bg-panel p-1.5 focus-within:border-accent">
                {tokens.map((t) => (
                  <TokenChip key={t} invalid={!EMAIL.test(t)} onRemove={() => setTokens(tokens.filter((x) => x !== t))}>
                    {t}
                  </TokenChip>
                ))}
                <input
                  id={f.id}
                  aria-describedby={f.describedBy}
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === ",") {
                      e.preventDefault();
                      commit(draft);
                    } else if (e.key === "Backspace" && !draft && tokens.length) setTokens(tokens.slice(0, -1));
                  }}
                  onPaste={(e) => {
                    e.preventDefault();
                    commit(e.clipboardData.getData("text"));
                  }}
                  onBlur={() => draft && commit(draft)}
                  placeholder={tokens.length ? "" : "name@fieldstone.com"}
                  className="h-7 min-w-40 flex-1 bg-transparent px-1.5 text-body outline-none placeholder:text-ink-tertiary"
                />
              </div>
            )}
          </Field>
          <Field label="Role">
            {(f) => <Select id={f.id} value={role} onValueChange={(v) => setRole(v as Role)} options={roleOptions} />}
          </Field>
          <p className="text-small text-ink-secondary">Approvers decide actions. Auditors can read and export the record but cannot decide. Admins manage agents, policies, and the team.</p>
        </DialogBody>
        <DialogFooter>
          <Button size="footer" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            size="footer"
            variant="primary"
            disabled={!valid}
            onClick={() => {
              onSend(tokens, role);
              onOpenChange(false);
              setTokens([]);
            }}
          >
            Send invites
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

/* ------------------------------------------------------------------ Integrations */

const integrations = [
  {
    group: "Agent sources",
    items: [
      ["Decagon", "Route Decagon support agents through Warg.", true],
      ["Sierra", "Route Sierra voice and chat agents through Warg.", true],
      ["Intercom", "Route Intercom Fin agents through Warg.", false],
      ["Ada", "Route Ada help center agents through Warg.", false],
      ["Zendesk", "Route Zendesk AI agents and read tickets for customer audits.", true],
      ["Salesforce", "Route Agentforce agents and read accounts and opportunities.", false],
      ["Kustomer", "Route Kustomer AI agents through Warg.", false],
      ["Gorgias", "Route Gorgias automations for commerce support.", false],
      ["Freshdesk", "Route Freddy AI agents and read tickets.", false],
      ["Custom API", "Connect any in-house agent with the Warg API.", true],
    ],
  },
  {
    group: "Notifications",
    items: [
      ["Slack", "Get approvals and alerts in Slack, and decide from there.", false],
      ["Microsoft Teams", "Get approvals and alerts in Teams channels.", false],
      ["Gmail", "Email digests and approval links.", true],
      ["PagerDuty", "Page the on-call approver when something is about to time out.", false],
    ],
  },
  {
    group: "Payments and money",
    items: [
      ["Stripe", "Match refunds and payments for money audits.", true],
      ["Adyen", "Match refunds and payouts across regions.", false],
      ["PayPal", "Match PayPal refunds and disputes.", false],
      ["Square", "Match in-store refunds and credits.", false],
      ["Klarna", "Match buy-now-pay-later refunds.", false],
      ["Afterpay", "Match buy-now-pay-later refunds.", false],
      ["Bank, through Plaid", "Match payouts against your bank feed.", false],
      ["Brex", "Match card spend for purchase orders.", false],
      ["Ramp", "Match card spend for purchase orders.", false],
    ],
  },
  {
    group: "Commerce, finance, and ERP",
    items: [
      ["Shopify", "Match orders, credits, and discounts.", true],
      ["NetSuite", "Match purchase orders and payouts.", true],
      ["QuickBooks", "Post approved refunds and credits to the ledger.", false],
      ["Xero", "Post approved refunds and credits to the ledger.", false],
    ],
  },
  {
    group: "CRM and marketing",
    items: [
      ["HubSpot", "Read contacts and deals for sales agents.", false],
      ["Klaviyo", "Check email campaigns before they send.", false],
      ["Braze", "Check campaigns and journeys before they send.", false],
      ["Mailchimp", "Check campaigns before they send.", false],
      ["Twilio", "Check texts and calls agents send to customers.", false],
      ["Aircall", "Read call records for customer audits.", false],
    ],
  },
  {
    group: "People and IT",
    items: [
      ["Okta", "Grant and remove access the IT agent proposes.", true],
      ["Rippling", "Read roles and managers for access requests.", false],
      ["Gusto", "Check payroll access and changes.", false],
      ["Jira", "Link access requests and incidents.", true],
    ],
  },
  {
    group: "Data",
    items: [
      ["Snowflake", "Send the full decision record to your warehouse.", false],
      ["Segment", "Stream decisions as events.", false],
      ["Datadog", "Send Warg health and latency metrics.", false],
    ],
  },
] as const;

function Integrations() {
  const [q, setQ] = useState("");
  const [connected, setConnected] = useState<Record<string, boolean>>(Object.fromEntries(integrations.flatMap((g) => g.items.map(([n, , c]) => [n, c]))));
  const router = useRouter();
  return (
    <>
      <PageTitle title="Integrations" description="Connect where your agents run, where money moves, and where you want to hear from Warg." />
      <Input icon={<Search />} aria-label="Search integrations" placeholder="Search" className="mb-8 w-96 max-w-full" value={q} onChange={(e) => setQ(e.target.value)} />
      {integrations.map((g) => {
        const items = g.items.filter(([n]) => n.toLowerCase().includes(q.toLowerCase()));
        if (!items.length) return null;
        return (
          <section key={g.group} className="mb-8">
            <h2 className="mb-3 text-label text-ink-secondary">{g.group}</h2>
            <ul className="flex flex-col gap-2">
              {items.map(([name, desc]) => (
                <li key={name} className="flex min-h-17 items-center gap-4 rounded-card border border-border px-4 py-3">
                  <BrandLogo name={name} size={40} />
                  <div className="min-w-0 flex-1">
                    <p className="text-body font-medium text-ink">{name}</p>
                    <p className="text-small text-ink-secondary">{desc}</p>
                  </div>
                  {connected[name] ? (
                    <button type="button" onClick={() => g.group === "Agent sources" && router.push("/agents")} className="focus-ring flex items-center gap-1.5 rounded-control px-2 py-1 text-body text-approved hover:bg-hover">
                      <span className="size-1.5 rounded-full bg-approved-solid" />
                      Connected
                      <ChevronRight className="size-4 text-ink-secondary" aria-hidden />
                    </button>
                  ) : (
                    <Button
                      onClick={() => {
                        setConnected({ ...connected, [name]: true });
                        toast(`${name} connected.`, { body: g.group === "Agent sources" ? `Connect a ${name} agent from Agents.` : "Warg starts checking against it now." });
                      }}
                    >
                      Connect
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
      <p className="flex items-center gap-2 text-small text-ink-secondary">
        <BookOpen className="size-4" aria-hidden /> Need something else? The Warg API connects any system.
      </p>
    </>
  );
}

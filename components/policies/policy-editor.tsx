"use client";

import { DndContext, KeyboardSensor, PointerSensor, closestCenter, useSensor, useSensors, type DragEndEvent } from "@dnd-kit/core";
import { SortableContext, arrayMove, sortableKeyboardCoordinates, useSortable, verticalListSortingStrategy } from "@dnd-kit/sortable";
import { CSS } from "@dnd-kit/utilities";
import {
  Ban,
  Check,
  ChevronLeft,
  CircleCheck,
  Flag,
  GitBranch,
  GripVertical,
  MailX,
  Pencil,
  Plus,
  ShieldCheck,
  Trash2,
  UserRound,
  X,
  Zap,
} from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useMemo, useRef, useState } from "react";
import { placeRule, rulesOf } from "@/lib/policy-eval";
import {
  AgentAvatar,
  Avatar,
  Badge,
  Banner,
  Button,
  Checkbox,
  ConfirmDialog,
  Field,
  IconButton,
  InlineState,
  Input,
  Select,
  Spinner,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  TextButton,
  toast,
} from "@/components/ui";
import { cn } from "@/lib/cn";
import { useMounted } from "@/lib/use-mounted";
import { getActionType, getPolicy, getUser, listActionTypes, listAgents } from "@/lib/data";
import { formatLongDate, formatPercent } from "@/lib/format";
import { conditionFields, conditionText, diffWords, operatorLabels, outcomeLabels, outcomeText, policySentence } from "@/lib/policy-language";
import { useLive } from "@/components/live/live-provider";
import { useAppState } from "@/lib/store";
import type { Policy, PolicyNode } from "@/lib/types";
import { ImpactPreview, PolicyTester, RuleWarnings } from "./policy-insights";
import { RuleWriter } from "./rule-writer";

type Node = PolicyNode;
type Rule = { id: string; nodes: Node[] };

const teams = ["Support leads", "Sales managers", "Controller", "IT admins", "Compliance"];

function toRules(nodes: Node[]): { trigger: Node; rules: Rule[] } {
  const [trigger, ...rest] = nodes;
  const rules: Rule[] = [];
  let cur: Node[] = [];
  for (const n of rest) {
    cur.push(n);
    if (n.kind === "outcome") {
      rules.push({ id: n.id, nodes: cur });
      cur = [];
    }
  }
  if (cur.length) rules.push({ id: cur[cur.length - 1]!.id, nodes: cur });
  return { trigger: trigger!, rules };
}

function fromRules(trigger: Node, rules: Rule[]) {
  return [trigger, ...rules.flatMap((r) => r.nodes)];
}

function blankPolicy(id: string): Policy {
  const check = id === "pol_new_check";
  return {
    id,
    name: check ? "New customer check" : "New policy",
    type: check ? "customer_check" : "action",
    actionTypeIds: [check ? "customer_promise" : "refund"],
    appliesTo: ["agt_support"],
    nodes: [{ id: "t", kind: "trigger", text: check ? "An agent sends a message to a customer" : "An agent proposes a refund" }],
    sentence: "",
    publishedVersion: 0,
    hasDraft: true,
    waitingAffected: 0,
    versions: [],
    stats: { decidedAutomatically: 0, sentToPeople: 0, blocked: 0 },
  };
}

const nodeIcon = (n: Node) => {
  if (n.kind === "trigger") return <Zap />;
  if (n.kind === "condition") return <GitBranch />;
  return { route: <UserRound />, block: <Ban />, approve: <CircleCheck />, safer: <ShieldCheck />, flag: <Flag />, block_message: <MailX /> }[n.outcome];
};

export function PolicyEditor({ id }: { id: string }) {
  const router = useRouter();
  const { policyVersions, bumpPolicyVersion, completeSetup, customPolicies, savePolicy } = useAppState();
  const custom = customPolicies.find((p) => p.id === id);
  const live = useLive();
  // A signed-in person's policy changes when someone publishes, so it is read again with each load of their workspace.
  const source = useMemo(() => getPolicy(id) ?? custom ?? (id.startsWith("pol_new") ? blankPolicy(id) : undefined), [id, custom, live]); // eslint-disable-line react-hooks/exhaustive-deps
  const [name, setName] = useState(source?.name ?? "");
  const [renaming, setRenaming] = useState(false);
  const [nodes, setNodes] = useState<Node[]>(source?.draftNodes ?? source?.nodes ?? []);
  const [hasDraft, setHasDraft] = useState(source?.hasDraft ?? false);
  const [appliesTo, setAppliesTo] = useState<string[]>(source?.appliesTo ?? []);
  const [selected, setSelected] = useState<string | null>(null);
  const [palette, setPalette] = useState<number | null>(null);
  const [saving, setSaving] = useState<"idle" | "saving" | "saved">("idle");
  const [publishOpen, setPublishOpen] = useState(false);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [tab, setTab] = useState("editor");
  const [diffVersion, setDiffVersion] = useState<number | "draft" | null>(null);
  const saveTimer = useRef<number | undefined>(undefined);
  const nextId = useRef(1);

  const mounted = useMounted();
  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }), useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }));

  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  // Policies made in this demo exist only in the browser, so wait for it before saying "not found".
  if (!source) return !mounted ? null : <InlineState title="This policy does not exist." action={<Button onClick={() => router.push("/policies")}>Back to policies</Button>} className="h-full" />;

  const published = live ? source.publishedVersion : (policyVersions[source.id] ?? source.publishedVersion);
  // A policy over one kind of action names it ("Refunds over..."); one over several says "actions", so a step about
  // purchase orders is never described as being about discounts.
  const noun = source.actionTypeIds.length === 1 ? getActionType(source.actionTypeIds[0]!)?.noun ?? "action" : "action";
  const sentence = policySentence(nodes, noun, source.type);
  const publishedSentence = policySentence(source.nodes, noun, source.type);
  const { trigger, rules } = toRules(nodes);
  const conditions = nodes.filter((n) => n.kind === "condition").length;
  const scope = { actionTypeIds: source.actionTypeIds, appliesTo };
  const sel = nodes.find((n) => n.id === selected);

  const change = (next: Node[]) => {
    setNodes(next);
    setHasDraft(true);
    setSaving("saving");
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => setSaving("saved"), 600);
  };

  const updateNode = (nid: string, patch: Partial<Node>) => change(nodes.map((n) => (n.id === nid ? ({ ...n, ...patch } as Node) : n)));
  const removeNode = (nid: string) => {
    change(nodes.filter((n) => n.id !== nid));
    setSelected(null);
  };

  /** Insert a step after the node at the palette index in the flat list. */
  const insert = (kind: "condition" | "route" | "safer" | "block" | "approve" | "flag" | "block_message") => {
    if (palette == null) return;
    const nid = `new_${nextId.current++}`;
    const node: Node =
      kind === "condition"
        ? { id: nid, kind: "condition", field: source.type === "customer_check" ? "message" : "amount", operator: source.type === "customer_check" ? "not_contains" : "gt", value: source.type === "customer_check" ? "required terms" : "1000" }
        : { id: nid, kind: "outcome", outcome: kind, target: kind === "route" ? "Support leads" : kind === "safer" ? "Store credit instead of cash" : undefined };
    const next = [...nodes];
    next.splice(palette + 1, 0, node);
    change(next);
    setPalette(null);
    setSelected(nid);
  };

  const onDragEnd = (e: DragEndEvent) => {
    if (!e.over || e.active.id === e.over.id) return;
    const from = rules.findIndex((r) => r.id === e.active.id);
    const to = rules.findIndex((r) => r.id === e.over!.id);
    change(fromRules(trigger, arrayMove(rules, from, to)));
  };

  const versions = source.versions;
  const lastPublishedBy = versions[0] ? getUser(versions[0].publishedBy) : undefined;

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      {/* Top bar */}
      <header className="flex h-13 shrink-0 items-center gap-2 border-b border-border pl-4 pr-6">
        <Link href="/policies" aria-label="Back to policies" className="focus-ring flex size-8 items-center justify-center rounded-control text-ink-secondary hover:bg-hover hover:text-ink">
          <ChevronLeft className="size-4" aria-hidden />
        </Link>
        {renaming ? (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setRenaming(false);
              change(nodes);
            }}
          >
            <Input size="sm" autoFocus aria-label="Policy name" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setRenaming(false)} className="w-72" />
          </form>
        ) : (
          <>
            <h1 className="text-body font-medium text-ink">{name}</h1>
            <IconButton size="sm" label="Rename policy" onClick={() => setRenaming(true)}>
              <Pencil />
            </IconButton>
          </>
        )}
        {source.type === "customer_check" && <Badge tone="accent">Customer check</Badge>}
        <Badge tone={hasDraft ? "neutral" : "approved"}>{hasDraft ? "Draft" : "Published"}</Badge>
        <div className="flex-1" />
        <span className="flex items-center gap-2 text-body text-ink-secondary" aria-live="polite">
          {!live && saving === "saving" && (
            <>
              <Spinner /> Saving
            </>
          )}
          {!live && saving === "saved" && (
            <>
              <Check className="size-4" aria-hidden /> Saved
            </>
          )}
        </span>
        <Button variant="primary" size="top" disabled={!hasDraft} onClick={() => setPublishOpen(true)}>
          Publish
        </Button>
      </header>

      <Tabs value={tab} onValueChange={setTab} className="flex min-h-0 flex-1 flex-col">
        <div className="relative flex h-12 shrink-0 items-center border-b border-border px-6">
          <TabsList bordered={false} className="h-12">
            <TabsTrigger value="editor">Editor</TabsTrigger>
            <TabsTrigger value="versions">Versions</TabsTrigger>
            <TabsTrigger value="settings">Settings</TabsTrigger>
          </TabsList>
          <dl className="pointer-events-none absolute inset-x-0 flex justify-center gap-6 text-body max-lg:hidden">
            <div className="flex gap-2">
              <dt className="text-ink-secondary">Conditions</dt>
              <dd className="tabular">{conditions}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-ink-secondary">Agents</dt>
              <dd className="tabular">{appliesTo.length}</dd>
            </div>
            <div className="flex gap-2">
              <dt className="text-ink-secondary">{source.type === "customer_check" ? "Passed" : "Decided automatically"}</dt>
              <dd className="tabular">{formatPercent(source.stats.decidedAutomatically)}</dd>
            </div>
          </dl>
        </div>

        <TabsContent value="editor" className="flex min-h-0 flex-1 outline-none max-md:flex-col">
          {/* Left pane */}
          <section aria-label="Details" className="flex min-h-0 w-1/2 flex-col overflow-y-auto border-r border-border bg-panel max-md:w-full">
            {palette != null ? (
              <>
                <PaneHeader title="Add a step" onClose={() => setPalette(null)} />
                <div className="flex flex-col gap-3 p-8">
                  {(source.type === "customer_check"
                    ? ([
                        ["condition", "Condition", "Only continue when a message or action matches."],
                        ["flag", "Flag for review", "Record it as an audit flag for a person to look at."],
                        ["block_message", "Block the message", "Stop the message before the customer sees it."],
                        ["route", "Send to a person or team", "Hold it until someone approves."],
                      ] as const)
                    : ([
                        ["condition", "Condition", "Only continue when the action matches, such as an amount over a limit."],
                        ["route", "Send to a person or team", "Wait in Approvals until someone decides."],
                        ["safer", "Approve a safer version", "Run a smaller or reversible version instead."],
                        ["block", "Block", "Stop the action and tell the agent why."],
                        ["approve", "Approve automatically", "Run it without a person."],
                      ] as const)
                  ).map(([k, t, d]) => (
                    <button
                      key={k}
                      type="button"
                      onClick={() => insert(k)}
                      className="focus-ring flex items-center gap-4 rounded-card border border-border p-4 text-left hover:border-border-strong hover:bg-hover"
                    >
                      <span className="flex size-10 shrink-0 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-4">
                        {nodeIcon(k === "condition" ? { id: "", kind: "condition", field: "", operator: "gt", value: "" } : { id: "", kind: "outcome", outcome: k })}
                      </span>
                      <span>
                        <span className="block text-body font-medium text-ink">{t}</span>
                        <span className="block text-small text-ink-secondary">{d}</span>
                      </span>
                    </button>
                  ))}
                </div>
              </>
            ) : sel ? (
              <NodeForm
                node={sel}
                index={nodes.filter((n) => n.kind === sel.kind).findIndex((n) => n.id === sel.id) + 1}
                type={source.type}
                appliesTo={appliesTo}
                onAppliesTo={(a) => {
                  setAppliesTo(a);
                  change(nodes);
                }}
                onChange={(p) => updateNode(sel.id, p)}
                onRemove={() => removeNode(sel.id)}
                onClose={() => setSelected(null)}
              />
            ) : (
              <div className="flex flex-col gap-6 p-8">
                {source.type === "action" && <RuleWarnings nodes={nodes} noun={noun} />}
                {source.type === "action" && (
                  <RuleWriter
                    nextId={() => `new_${nextId.current++}`}
                    onAdd={(added) => {
                      const placed = placeRule(nodes, added);
                      change(placed.nodes);
                      const where = placed.step > rulesOf(nodes).length ? "at the end of the policy" : `as step ${placed.step}, above the step that would have caught it first`;
                      toast("Rule added.", { body: `${where.charAt(0).toUpperCase() + where.slice(1)}. The sentence and the impact preview are updated.` });
                    }}
                  />
                )}
                <div>
                  <h2 className="mb-2 text-label text-ink-secondary">The policy in one sentence</h2>
                  <p aria-live="polite" className="rounded-card border border-border bg-section px-4 py-3 text-body text-ink">
                    {sentence}
                  </p>
                  <p className="mt-2 text-label text-ink-secondary">Written from the steps on the right. Change a step and this updates.</p>
                </div>
                {source.type === "action" && (
                  <>
                    <ImpactPreview policy={scope} nodes={nodes} />
                    <PolicyTester policy={scope} nodes={nodes} />
                  </>
                )}
                <div>
                  <h2 className="mb-2 text-label text-ink-secondary">Applies to</h2>
                  <ul className="flex flex-wrap gap-2">
                    {appliesTo.map((a) => {
                      const ag = listAgents().find((x) => x.id === a);
                      return (
                        <li key={a} className="flex h-8 items-center gap-2 rounded-full border border-border pl-1.5 pr-3 text-body">
                          <AgentAvatar id={a} name={ag?.name ?? "Agent"} size={20} />
                          {ag?.name}
                        </li>
                      );
                    })}
                  </ul>
                </div>
                {source.type === "action" && (
                  <p className="text-small text-ink-secondary">Rules are checked from top to bottom. The first rule that matches decides. Drag a rule by its handle to change the order.</p>
                )}
              </div>
            )}
          </section>

          {/* Canvas */}
          <section aria-label="Steps" className="dot-grid relative flex min-h-0 w-1/2 flex-col overflow-y-auto bg-section max-md:w-full">
            <div className="flex flex-col gap-3 p-4">
              {hasDraft && source.publishedVersion > 0 && (
                <Banner
                  tone="info"
                  actions={
                    <>
                      <TextButton onClick={() => setDiscardOpen(true)}>Discard draft</TextButton>
                      <Button
                        shape="pill"
                        onClick={() => {
                          setDiffVersion("draft");
                          setTab("versions");
                        }}
                      >
                        See published version
                      </Button>
                    </>
                  }
                >
                  Unpublished changes.{source.waitingAffected > 0 && ` Publishing re-checks ${source.waitingAffected} actions waiting in Approvals.`}
                </Banner>
              )}
            </div>
            <div className="flex flex-col items-center px-6 pb-16 pt-4">
              <StepCard node={trigger} selected={selected === trigger.id} onSelect={() => setSelected(trigger.id)} />
              <AddButton onClick={() => setPalette(0)} />
              <DndContext id="policy-rules" sensors={sensors} collisionDetection={closestCenter} onDragEnd={onDragEnd}>
                <SortableContext items={rules.map((r) => r.id)} strategy={verticalListSortingStrategy}>
                  {rules.map((r) => (
                    <SortableRule key={r.id} rule={r} draggable={rules.length > 1}>
                      {r.nodes.map((n) => {
                        const idx = nodes.findIndex((x) => x.id === n.id);
                        return (
                          <div key={n.id} className="flex flex-col items-center">
                            <StepCard node={n} selected={selected === n.id} onSelect={() => setSelected(n.id)} />
                            <AddButton onClick={() => setPalette(idx)} />
                          </div>
                        );
                      })}
                    </SortableRule>
                  ))}
                </SortableContext>
              </DndContext>
              {rules.length === 0 && <p className="mt-2 text-small text-ink-secondary">Add a condition and an outcome to start.</p>}
            </div>
          </section>
        </TabsContent>

        <TabsContent value="versions" className="min-h-0 flex-1 overflow-y-auto outline-none">
          <table className="w-full border-separate border-spacing-0 text-body">
            <thead>
              <tr className="h-8 text-label text-ink-secondary">
                <th className="border-b border-border pl-8 text-left font-normal">Version</th>
                <th className="border-b border-border px-4 text-left font-normal">Published by</th>
                <th className="border-b border-border px-4 text-left font-normal">Date</th>
                <th className="border-b border-border pr-8 text-left font-normal">Summary</th>
              </tr>
            </thead>
            <tbody>
              {hasDraft && (
                <VersionRow active={diffVersion === "draft"} onClick={() => setDiffVersion("draft")} cells={["Draft", "You", "Not published", "Unpublished changes"]} />
              )}
              {versions.map((v) => {
                const u = getUser(v.publishedBy);
                return (
                  <VersionRow
                    key={v.version}
                    active={diffVersion === v.version}
                    onClick={() => setDiffVersion(v.version)}
                    cells={[
                      `Version ${v.version}`,
                      <span key="u" className="flex items-center gap-2">
                        <Avatar name={u?.name ?? ""} size={20} />
                        {u?.name}
                      </span>,
                      formatLongDate(v.publishedAt),
                      v.summary,
                    ]}
                  />
                );
              })}
            </tbody>
          </table>
          {diffVersion != null && (
            <DiffView
              title={diffVersion === "draft" ? `Draft compared with version ${published}` : `Version ${diffVersion} compared with version ${diffVersion - 1 || 1}`}
              before={diffVersion === "draft" ? publishedSentence : versions.find((v) => v.version === diffVersion - 1)?.sentence ?? ""}
              after={diffVersion === "draft" ? sentence : versions.find((v) => v.version === diffVersion)?.sentence ?? ""}
            />
          )}
          {versions.length === 0 && !hasDraft && <InlineState title="No versions yet." description="Publish this policy to create version 1." />}
        </TabsContent>

        <TabsContent value="settings" className="max-w-160 overflow-y-auto px-8 py-6 outline-none">
          <div className="flex flex-col gap-5">
            <Field label="Name">{(f) => <Input id={f.id} value={name} onChange={(e) => setName(e.target.value)} />}</Field>
            <fieldset>
              <legend className="mb-2 text-small font-medium">Action types</legend>
              <div className="grid grid-cols-2 gap-2">
                {listActionTypes().map((t) => (
                  <label key={t.id} className="flex h-9 items-center gap-2.5 text-body">
                    <Checkbox defaultChecked={source.actionTypeIds.includes(t.id)} />
                    {t.label}
                  </label>
                ))}
              </div>
            </fieldset>
            <p className="text-small text-ink-secondary">
              Last published by {lastPublishedBy?.name ?? "nobody yet"}. Changes here are saved to the draft.
            </p>
          </div>
        </TabsContent>
      </Tabs>

      <ConfirmDialog
        open={publishOpen}
        onOpenChange={setPublishOpen}
        title="Publish changes"
        question={`Publish version ${published + 1} of ${name}?`}
        body={`New actions will use it immediately.${!live && source.waitingAffected ? ` ${source.waitingAffected} waiting actions will be checked again.` : ""}`}
        confirmLabel="Publish"
        onConfirm={() => {
          if (live) {
            if (source.type === "customer_check") {
              toast("Not published.", { tone: "neutral", body: "Customer checks are not connected to your workspace yet." });
              return;
            }
            const isNew = source.id.startsWith("pol_new");
            live
              .publishPolicy({ id: isNew ? undefined : source.id, name, nodes, sentence, agentIds: appliesTo, actionTypes: source.actionTypeIds })
              .then((r) => {
                setHasDraft(false);
                setSaving("idle");
                toast("Published.", { body: `${name} is now version ${r.version}. New actions use it right away.` });
                if (isNew) router.replace(`/policies/${r.id}`);
              })
              .catch((e: Error) => toast("Not published.", { tone: "neutral", body: e.message }));
            return;
          }
          completeSetup("policy");
          // A new or custom policy is saved with its steps, so it shows in the list and opens again.
          if (source.id.startsWith("pol_new") || custom) {
            const newId = custom ? source.id : `pol_custom_${Date.now().toString(36)}`;
            savePolicy({ ...source, id: newId, name, nodes, draftNodes: undefined, appliesTo, hasDraft: false, publishedVersion: published + 1, sentence, versions: [{ version: published + 1, publishedBy: "usr_priya", publishedAt: new Date().toISOString(), summary: published ? "Updated" : "First version", sentence }, ...source.versions] });
            bumpPolicyVersion(newId, published + 1, name);
            setHasDraft(false);
            setSaving("idle");
            toast("Published.", { body: `${name} is now version ${published + 1}.` });
            if (!custom) router.replace(`/policies/${newId}`);
            return;
          }
          bumpPolicyVersion(source.id, published + 1, name);
          setHasDraft(false);
          setSaving("idle");
          toast("Published.", { body: `${name} is now version ${published + 1}.` });
        }}
      />
      <ConfirmDialog
        open={discardOpen}
        onOpenChange={setDiscardOpen}
        title="Discard draft"
        tone="danger"
        question="Discard your unpublished changes?"
        body={`${name} goes back to version ${published}. This cannot be undone.`}
        confirmLabel="Discard draft"
        onConfirm={() => {
          setNodes(source.nodes);
          setHasDraft(false);
          setSelected(null);
          setSaving("idle");
          toast("Draft discarded.", { tone: "neutral", body: `${name} is back to version ${published}.` });
        }}
      />
    </div>
  );
}

function PaneHeader({ title, sub, onClose }: { title: string; sub?: string; onClose: () => void }) {
  return (
    <div className="flex h-11 shrink-0 items-center gap-2 border-b border-border px-8">
      <span className="text-body font-medium text-ink">{title}</span>
      {sub && <span className="text-body text-ink-secondary">{sub}</span>}
      <IconButton label="Close" className="ml-auto -mr-2" onClick={onClose}>
        <X />
      </IconButton>
    </div>
  );
}

function NodeForm({
  node,
  index,
  type,
  appliesTo,
  onAppliesTo,
  onChange,
  onRemove,
  onClose,
}: {
  node: Node;
  index: number;
  type: "action" | "customer_check";
  appliesTo: string[];
  onAppliesTo: (a: string[]) => void;
  onChange: (p: Partial<Node>) => void;
  onRemove: () => void;
  onClose: () => void;
}) {
  const title = node.kind === "trigger" ? "Trigger" : node.kind === "condition" ? `Condition ${index}` : `Outcome ${index}`;
  const sub = node.kind === "condition" ? conditionFields[node.field]?.label : node.kind === "outcome" ? outcomeLabels[node.outcome] : undefined;
  return (
    <>
      <PaneHeader title={title} sub={sub} onClose={onClose} />
      <div className="flex flex-col gap-6 p-8">
        <div className="flex items-center gap-4">
          <span className="flex size-10 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-4">{nodeIcon(node)}</span>
          <div>
            <p className="text-title font-semibold text-ink">
              {node.kind === "trigger" ? node.text : node.kind === "condition" ? conditionText(node) : outcomeText(node)}
            </p>
            <p className="text-body text-ink-secondary">
              {node.kind === "trigger" ? "When this happens, Warg checks the rules below." : node.kind === "condition" ? "The rule only applies when this is true." : "What Warg does when the conditions above match."}
            </p>
          </div>
        </div>
        {node.kind === "trigger" && (
          <fieldset>
            <legend className="mb-2 text-small font-medium">Applies to</legend>
            <div className="flex flex-col gap-1">
              {listAgents().map((a) => (
                <label key={a.id} className="flex h-9 items-center gap-3 text-body">
                  <Checkbox checked={appliesTo.includes(a.id)} onCheckedChange={(v) => onAppliesTo(v ? [...appliesTo, a.id] : appliesTo.filter((x) => x !== a.id))} />
                  <AgentAvatar id={a.id} name={a.name} size={20} />
                  {a.name}
                </label>
              ))}
            </div>
          </fieldset>
        )}
        {node.kind === "condition" && (
          <div className="grid grid-cols-2 gap-4">
            <Field label="Field" className="col-span-2">
              {(f) => (
                <Select
                  id={f.id}
                  value={node.field}
                  onValueChange={(v) => onChange({ field: v } as Partial<Node>)}
                  options={Object.entries(conditionFields)
                    .filter(([k]) => (type === "customer_check" ? ["message", "date_confirmed", "repeat_contacts"].includes(k) : !["message", "date_confirmed"].includes(k)))
                    .map(([value, d]) => ({ value, label: d.label }))}
                />
              )}
            </Field>
            <Field label="Operator">
              {(f) => <Select id={f.id} value={node.operator} onValueChange={(v) => onChange({ operator: v } as Partial<Node>)} options={Object.entries(operatorLabels).map(([value, label]) => ({ value, label }))} />}
            </Field>
            <Field label="Value">{(f) => <Input id={f.id} value={node.value} onChange={(e) => onChange({ value: e.target.value } as Partial<Node>)} />}</Field>
          </div>
        )}
        {node.kind === "outcome" && (
          <div className="flex flex-col gap-4">
            <Field label="Outcome">
              {(f) => (
                <Select
                  id={f.id}
                  value={node.outcome}
                  onValueChange={(v) => onChange({ outcome: v } as Partial<Node>)}
                  options={Object.entries(outcomeLabels)
                    .filter(([k]) => (type === "customer_check" ? ["flag", "block_message", "route"].includes(k) : !["flag", "block_message"].includes(k)))
                    .map(([value, label]) => ({ value, label }))}
                />
              )}
            </Field>
            {node.outcome === "route" && (
              <Field label="Send to">{(f) => <Select id={f.id} value={node.target ?? teams[0]} onValueChange={(v) => onChange({ target: v } as Partial<Node>)} options={teams.map((t) => ({ value: t, label: t }))} />}</Field>
            )}
            {node.outcome === "safer" && <Field label="Safer version">{(f) => <Input id={f.id} value={node.target ?? ""} onChange={(e) => onChange({ target: e.target.value } as Partial<Node>)} />}</Field>}
          </div>
        )}
        {node.kind !== "trigger" && (
          <div>
            <Button variant="ghost" icon={<Trash2 />} onClick={onRemove}>
              Delete step
            </Button>
          </div>
        )}
      </div>
    </>
  );
}

function StepCard({ node, selected, onSelect }: { node: Node; selected: boolean; onSelect: () => void }) {
  if (node.kind === "outcome") {
    return (
      <button
        type="button"
        onClick={onSelect}
        aria-pressed={selected}
        className={cn(
          "focus-ring flex h-12 items-center gap-2.5 rounded-full border bg-panel px-5 text-body font-medium text-ink [&_svg]:size-4",
          selected ? "border-ink" : "border-border hover:border-border-strong",
          node.outcome === "block" || node.outcome === "block_message" ? "[&_svg]:text-rejected" : "[&_svg]:text-ink-secondary",
        )}
      >
        {nodeIcon(node)}
        {outcomeText(node)}
      </button>
    );
  }
  return (
    <button
      type="button"
      onClick={onSelect}
      aria-pressed={selected}
      className={cn("focus-ring flex w-95 max-w-full items-center gap-3 rounded-card border bg-panel p-4 text-left", selected ? "border-ink" : "border-border hover:border-border-strong")}
    >
      <span className="flex size-8 shrink-0 items-center justify-center rounded-full border border-border text-ink-secondary [&_svg]:size-4">{nodeIcon(node)}</span>
      <span className="min-w-0">
        <span className="block text-label text-ink-secondary">{node.kind === "trigger" ? "When" : "If"}</span>
        <span className="block text-body text-ink">{node.kind === "trigger" ? node.text : conditionText(node)}</span>
      </span>
    </button>
  );
}

function AddButton({ onClick }: { onClick: () => void }) {
  return (
    <div className="flex flex-col items-center">
      <span aria-hidden className="h-4 w-px bg-border-strong" />
      <button
        type="button"
        onClick={onClick}
        aria-label="Add a step here"
        className="focus-ring flex size-6 items-center justify-center rounded-full border border-border-strong bg-panel text-ink-secondary hover:border-ink-secondary hover:text-ink [&_svg]:size-3.5"
      >
        <Plus aria-hidden />
      </button>
      <span aria-hidden className="h-4 w-px bg-border-strong" />
    </div>
  );
}

function SortableRule({ rule, draggable, children }: { rule: Rule; draggable: boolean; children: React.ReactNode }) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({ id: rule.id });
  return (
    <div ref={setNodeRef} style={{ transform: CSS.Transform.toString(transform), transition }} className={cn("relative flex flex-col items-center", isDragging && "z-10 opacity-80")}>
      {draggable && (
        <button
          type="button"
          {...attributes}
          {...listeners}
          aria-label="Drag to reorder this rule"
          className="focus-ring absolute -left-10 top-3 flex size-7 cursor-grab items-center justify-center rounded-control border border-border bg-panel text-ink-secondary hover:text-ink [&_svg]:size-4"
        >
          <GripVertical aria-hidden />
        </button>
      )}
      {children}
    </div>
  );
}

function VersionRow({ cells, active, onClick }: { cells: React.ReactNode[]; active: boolean; onClick: () => void }) {
  return (
    <tr
      tabIndex={0}
      onClick={onClick}
      onKeyDown={(e) => (e.key === "Enter" || e.key === " ") && (e.preventDefault(), onClick())}
      data-selected={active || undefined}
      className="h-11 cursor-pointer outline-none hover:bg-hover focus-visible:bg-selected data-[selected]:bg-selected"
    >
      {cells.map((c, i) => (
        <td key={i} className={cn("border-b border-border", i === 0 ? "pl-8" : i === cells.length - 1 ? "pr-8 text-ink-secondary" : "px-4")}>
          {c}
        </td>
      ))}
    </tr>
  );
}

function DiffView({ title, before, after }: { title: string; before: string; after: string }) {
  const parts = diffWords(before, after);
  return (
    <section className="px-8 py-6">
      <h2 className="mb-3 text-body font-medium">{title}</h2>
      <div className="grid grid-cols-2 gap-4 max-md:grid-cols-1">
        <div className="rounded-card border border-border p-4">
          <p className="mb-2 text-label text-ink-secondary">Before</p>
          <p className="text-body">
            {parts
              .filter((p) => p.t !== "add")
              .map((p, i) =>
                p.t === "del" ? (
                  <del key={i} className="rounded-tiny bg-rejected-tint text-rejected">
                    {p.s}
                  </del>
                ) : (
                  <span key={i}>{p.s}</span>
                ),
              )}
          </p>
        </div>
        <div className="rounded-card border border-border p-4">
          <p className="mb-2 text-label text-ink-secondary">After</p>
          <p className="text-body">
            {parts
              .filter((p) => p.t !== "del")
              .map((p, i) =>
                p.t === "add" ? (
                  <ins key={i} className="rounded-tiny bg-approved-tint text-approved no-underline">
                    {p.s}
                  </ins>
                ) : (
                  <span key={i}>{p.s}</span>
                ),
              )}
          </p>
        </div>
      </div>
    </section>
  );
}

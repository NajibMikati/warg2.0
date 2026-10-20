"use client";

import {
  ArrowDownToLine,
  Bell,
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  CircleDollarSign,
  Copy,
  Filter,
  Gauge,
  KeyRound,
  ListFilter,
  MessageSquare,
  MoreHorizontal,
  PackageCheck,
  Pencil,
  RotateCcw,
  Search,
  ShieldCheck,
  SkipForward,
  Star,
  Trash2,
  User,
  Users,
} from "lucide-react";
import { useState } from "react";
import {
  AgentAvatar,
  Avatar,
  AvatarStack,
  Badge,
  Banner,
  Button,
  Checkbox,
  ChoiceCard,
  Combobox,
  ConfirmDialog,
  CountChip,
  DateSeparator,
  Dialog,
  DialogBody,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTrigger,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  EmptyState,
  Field,
  FieldCompare,
  FieldRow,
  FieldRows,
  FilterPill,
  GroupRow,
  Highlight,
  IconButton,
  IconTile,
  InlineMetric,
  InlineState,
  Input,
  Kbd,
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuItem,
  MenuLabel,
  MenuSearch,
  MenuSeparator,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  MetricCard,
  PendingChip,
  PortalContainerProvider,
  PreviewRows,
  PropertyChip,
  Radio,
  RadioGroup,
  RemovableChip,
  SegmentedControl,
  Select,
  Sheet,
  SheetBody,
  SheetContent,
  SheetFooter,
  SheetHeader,
  SheetTrigger,
  Slider,
  Spinner,
  StatusChip,
  TBody,
  THead,
  Table,
  Tabs,
  TabsContent,
  TabsList,
  TabsTrigger,
  Td,
  TextButton,
  Textarea,
  Th,
  TimelineItem,
  TokenChip,
  Toggle,
  Tooltip,
  Tr,
  VDivider,
  toast,
} from "@/components/ui";
import { cn } from "@/lib/cn";

const people = [
  { value: "maya", label: "Maya Chen", description: "Support lead" },
  { value: "daniel", label: "Daniel Okafor", description: "Sales manager" },
  { value: "tom", label: "Tom Becker", description: "IT admin" },
  { value: "leah", label: "Leah Novak", description: "Compliance" },
];

const agents = [
  { id: "agt_support", name: "Support agent" },
  { id: "agt_phone", name: "Phone agent" },
  { id: "agt_sales", name: "Sales agent" },
  { id: "agt_procure", name: "Procurement agent" },
  { id: "agt_it", name: "IT agent" },
];

function Section({ title, note, children }: { title: string; note?: string; children: React.ReactNode }) {
  return (
    <section className="border-b border-border px-8 py-8">
      <h2 className="text-heading font-semibold text-ink">{title}</h2>
      {note && <p className="mt-1 text-small text-ink-secondary">{note}</p>}
      <div className="mt-5 flex flex-col gap-5">{children}</div>
    </section>
  );
}

function Row({ label, children, className }: { label?: string; children: React.ReactNode; className?: string }) {
  return (
    <div className="flex flex-col gap-2">
      {label && <span className="text-label text-ink-secondary">{label}</span>}
      <div className={cn("flex flex-wrap items-center gap-3", className)}>{children}</div>
    </div>
  );
}

function ThemeColumn({ theme }: { theme: "light" | "dark" }) {
  const [portal, setPortal] = useState<HTMLDivElement | null>(null);
  const [segment, setSegment] = useState<"mine" | "everyone">("mine");
  const [starred, setStarred] = useState(true);
  const [active, setActive] = useState(true);
  const [checked, setChecked] = useState(true);
  const [person, setPerson] = useState<string | undefined>("maya");
  const [zoom, setZoom] = useState([1.4]);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [dangerOpen, setDangerOpen] = useState(false);
  const [props, setProps] = useState({ amount: true, status: true, reason: false });
  const [filterSearch, setFilterSearch] = useState("");
  const [choice, setChoice] = useState("1");
  const [showPassword, setShowPassword] = useState(false);
  const [metric, setMetric] = useState(205);

  return (
    <div data-theme={theme} className="min-w-0 flex-1 bg-app text-ink">
      <PortalContainerProvider value={portal}>
        <div ref={setPortal} className="pointer-events-none fixed inset-0 z-40 text-ink" />
        <div className="m-1.5 overflow-hidden rounded-panel border border-border bg-panel">
          <div className="flex h-13 items-center gap-3 border-b border-border px-8">
            <span className="text-body font-medium text-ink">Primitives</span>
            <VDivider className="h-4.5" />
            <span className="text-body text-ink-secondary">{theme === "light" ? "Light" : "Dark"}</span>
          </div>

          <Section title="Button" note="One black button per area. Pills filter, rectangles act.">
            <Row label="Variants">
              <Button variant="primary">Approve</Button>
              <Button variant="outline">Reject</Button>
              <Button variant="soft">Sort</Button>
              <Button variant="ghost">Cancel</Button>
              <Button variant="danger">Remove agent</Button>
            </Row>
            <Row label="With icon and key cap">
              <Button variant="primary" shortcut="A">
                Approve
              </Button>
              <Button variant="outline" shortcut="R">
                Reject
              </Button>
              <Button variant="soft" icon={<ArrowDownToLine />}>
                Export
              </Button>
              <Button variant="outline" icon={<Search />} shortcut={["⌘", "K"]}>
                Search
              </Button>
            </Row>
            <Row label="Sizes: sm 28, md 32, field 36, top 36, footer 40, lg 48">
              <Button size="sm">Small</Button>
              <Button>Default</Button>
              <Button size="field">Field</Button>
              <Button size="top" variant="primary">
                Publish
              </Button>
              <Button size="footer">Footer</Button>
              <Button size="lg" variant="primary">
                Continue
              </Button>
            </Row>
            <Row label="Disabled, loading">
              <Button variant="primary" disabled>
                Publish
              </Button>
              <Button variant="outline" disabled>
                Connect
              </Button>
              <Button variant="soft" disabled>
                Approve selected (0)
              </Button>
              <Button variant="primary" loading>
                Saving
              </Button>
            </Row>
            <Row label="Pill shape, used in the decision bar">
              <IconButton label="Skip for now" variant="outline" shape="pill">
                <SkipForward />
              </IconButton>
              <Button variant="outline" shape="pill" shortcut="E">
                Change
              </Button>
              <Button variant="primary" shape="pill" shortcut="A">
                Approve
              </Button>
            </Row>
            <Row label="Text button">
              <TextButton>Discard draft</TextButton>
              <TextButton tone="secondary">End now</TextButton>
              <TextButton disabled>Resend in 24s</TextButton>
            </Row>
          </Section>

          <Section title="IconButton" note="Every icon button has a specific accessible name.">
            <Row>
              <IconButton label="Previous record">
                <ChevronUp />
              </IconButton>
              <IconButton label="Next record">
                <ChevronDown />
              </IconButton>
              <IconButton label="More actions for Support agent" variant="outline">
                <MoreHorizontal />
              </IconButton>
              <IconButton label="Copy record ID" size="sm">
                <Copy />
              </IconButton>
              <IconButton label="Delete condition" disabled>
                <Trash2 />
              </IconButton>
              <Tooltip content="Add to Watching">
                <IconButton label={starred ? "Remove Support agent from Watching" : "Add Support agent to Watching"} onClick={() => setStarred(!starred)}>
                  <Star fill={starred ? "currentColor" : "none"} className={starred ? "text-ink" : undefined} />
                </IconButton>
              </Tooltip>
            </Row>
          </Section>

          <Section title="Kbd">
            <Row>
              <Kbd>⌘K</Kbd>
              <Kbd>J</Kbd>
              <Kbd>K</Kbd>
              <Kbd tone="on-outline">E</Kbd>
              <span className="rounded-control bg-primary p-1">
                <Kbd tone="on-primary">A</Kbd>
              </span>
            </Row>
          </Section>

          <Section title="Input and Textarea">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Workspace name">{(f) => <Input id={f.id} defaultValue="Fieldstone" />}</Field>
              <Field label="Company website" help="Used on audit reports.">
                {(f) => <Input id={f.id} placeholder="fieldstone.com" aria-describedby={f.describedBy} />}
              </Field>
              <Field label="Email" error="Enter a work email, like priya@fieldstone.com.">
                {(f) => <Input id={f.id} defaultValue="priya@" invalid={f.invalid} aria-describedby={f.describedBy} />}
              </Field>
              <Field label="Customer ID">{(f) => <Input id={f.id} value="cus_7HX2Q" readOnly className="font-mono text-label" />}</Field>
              <Field label="Disabled">{(f) => <Input id={f.id} disabled defaultValue="priya@fieldstone.com" />}</Field>
              <Field label="Search" hideLabel>
                {(f) => <Input id={f.id} size="sm" icon={<Search />} placeholder="Search by ID, customer, or agent" />}
              </Field>
            </div>
            <Field label="Email address" hideLabel>
              {(f) => <Input id={f.id} size="lg" placeholder="Email address" />}
            </Field>
            <Field label="Password" hideLabel error="That password is incorrect. Try again or reset it.">
              {(f) => (
                <Input
                  id={f.id}
                  size="lg"
                  type={showPassword ? "text" : "password"}
                  defaultValue="fieldst"
                  invalid={f.invalid}
                  aria-describedby={f.describedBy}
                  end={
                    <TextButton tone="secondary" className="px-2 no-underline" onClick={() => setShowPassword(!showPassword)}>
                      {showPassword ? "Hide" : "Show"}
                    </TextButton>
                  }
                />
              )}
            </Field>
            <Field label="Note">{(f) => <Textarea id={f.id} placeholder="Why are you marking this as explained?" />}</Field>
          </Section>

          <Section title="Select and Combobox">
            <div className="grid grid-cols-2 gap-4">
              <Field label="Role">
                {(f) => (
                  <Select
                    id={f.id}
                    defaultValue="approver"
                    options={[
                      { value: "admin", label: "Admin" },
                      { value: "approver", label: "Approver" },
                      { value: "auditor", label: "Auditor" },
                    ]}
                  />
                )}
              </Field>
              <Field label="Agents you run today">
                {(f) => (
                  <Select
                    id={f.id}
                    placeholder="Select a range"
                    options={[
                      { value: "1", label: "1 to 2" },
                      { value: "3", label: "3 to 10" },
                      { value: "11", label: "More than 10" },
                    ]}
                  />
                )}
              </Field>
              <Field label="Send to">{(f) => <Combobox id={f.id} value={person} onValueChange={setPerson} options={people} searchPlaceholder="Search people" />}</Field>
              <Field label="Disabled select">{(f) => <Select id={f.id} disabled defaultValue="usd" options={[{ value: "usd", label: "USD" }]} />}</Field>
            </div>
            <Row label="Pill select, toolbar size">
              <Select
                aria-label="Period"
                size="sm"
                shape="pill"
                defaultValue="30"
                className="w-40"
                options={[
                  { value: "7", label: "Last 7 days" },
                  { value: "30", label: "Last 30 days" },
                  { value: "90", label: "Last 90 days" },
                ]}
              />
            </Row>
          </Section>

          <Section title="Menu" note="34px items, 4px padding, submenus with search and checks (Unify 159).">
            <Row>
              <Menu>
                <MenuTrigger asChild>
                  <Button variant="soft" icon={<ListFilter />}>
                    Filter
                  </Button>
                </MenuTrigger>
                <MenuContent align="start" width={220}>
                  <MenuSub>
                    <MenuSubTrigger icon={<CheckCircle2 />}>Status</MenuSubTrigger>
                    <MenuSubContent width={240}>
                      <MenuSearch label="Search statuses" placeholder="Search statuses" value={filterSearch} onChange={setFilterSearch} />
                      {["Waiting", "Approved", "Approved with changes", "Rejected", "Reversed"]
                        .filter((s) => s.toLowerCase().includes(filterSearch.toLowerCase()))
                        .map((s) => (
                          <MenuCheckboxItem key={s} defaultChecked={s === "Approved"}>
                            {s}
                          </MenuCheckboxItem>
                        ))}
                    </MenuSubContent>
                  </MenuSub>
                  <MenuSub>
                    <MenuSubTrigger icon={<User />}>Decided by</MenuSubTrigger>
                    <MenuSubContent width={240}>
                      {people.map((p) => (
                        <MenuCheckboxItem key={p.value} icon={<Avatar name={p.label} size={20} />}>
                          {p.label}
                        </MenuCheckboxItem>
                      ))}
                    </MenuSubContent>
                  </MenuSub>
                  <MenuItem icon={<CircleDollarSign />}>Amount</MenuItem>
                  <MenuItem icon={<Gauge />} disabled>
                    Date
                  </MenuItem>
                </MenuContent>
              </Menu>
              <Menu>
                <MenuTrigger asChild>
                  <IconButton label="More actions for Support agent" variant="outline">
                    <MoreHorizontal />
                  </IconButton>
                </MenuTrigger>
                <MenuContent align="end">
                  <MenuLabel>Support agent</MenuLabel>
                  <MenuItem icon={<Pencil />} shortcut="E">
                    Edit
                  </MenuItem>
                  <MenuItem icon={<Gauge />}>Pause</MenuItem>
                  <MenuSeparator />
                  <MenuItem icon={<Trash2 />} tone="danger">
                    Remove
                  </MenuItem>
                </MenuContent>
              </Menu>
            </Row>
          </Section>

          <Section title="Dialog, confirm, sheet, drawer" note="Inside the app these portal into the panel, so the sidebar never dims.">
            <Row>
              <Dialog>
                <DialogTrigger asChild>
                  <Button>Save view</Button>
                </DialogTrigger>
                <DialogContent width={504}>
                  <DialogHeader title="Save view" />
                  <DialogBody className="flex flex-col gap-2">
                    <Field label="View name" help="2 filters applied">
                      {(f) => <Input id={f.id} defaultValue="Refunds over $1,000" aria-describedby={f.describedBy} />}
                    </Field>
                  </DialogBody>
                  <DialogFooter>
                    <Button size="footer" block>
                      Cancel
                    </Button>
                    <Button size="footer" variant="primary" block>
                      Save view
                    </Button>
                  </DialogFooter>
                </DialogContent>
              </Dialog>
              <Button onClick={() => setConfirmOpen(true)}>Publish</Button>
              <Button onClick={() => setDangerOpen(true)}>Remove agent</Button>
              <Sheet>
                <SheetTrigger asChild>
                  <Button>Change</Button>
                </SheetTrigger>
                <SheetContent>
                  <SheetHeader title="Change refund" />
                  <Banner tone="waiting" bleed>
                    Above this agent&apos;s $500.00 refund limit.
                  </Banner>
                  <SheetBody>
                    <RadioGroup value={choice} onValueChange={setChoice} className="flex flex-col gap-2" aria-label="Safer options">
                      <ChoiceCard value="1" indicator="key" keyHint="1" title="Refund $500.00 now and $1,500.00 as store credit" description="Within the automatic limit." />
                      <ChoiceCard value="2" indicator="key" keyHint="2" title="Refund $1,000.00" description="Needs your approval." />
                      <ChoiceCard value="3" indicator="key" keyHint="3" title="Other amount" />
                    </RadioGroup>
                  </SheetBody>
                  <SheetFooter>
                    <Button>Cancel</Button>
                    <Button variant="primary">Approve change</Button>
                  </SheetFooter>
                </SheetContent>
              </Sheet>
              <Drawer>
                <SheetTrigger asChild>
                  <Button>Open record</Button>
                </SheetTrigger>
                <DrawerContent>
                  <DrawerHeader
                    title="Decision"
                    actions={
                      <>
                        <IconButton label="Previous record">
                          <ChevronUp />
                        </IconButton>
                        <IconButton label="Next record">
                          <ChevronDown />
                        </IconButton>
                      </>
                    }
                  />
                  <DrawerBody>
                    <FieldRows bordered>
                      <FieldRow label="Amount">$2,000.00</FieldRow>
                      <FieldRow label="Customer">Dana Whitfield</FieldRow>
                    </FieldRows>
                  </DrawerBody>
                </DrawerContent>
              </Drawer>
            </Row>
            <ConfirmDialog
              open={confirmOpen}
              onOpenChange={setConfirmOpen}
              title="Publish changes"
              question="Publish version 5 of Refunds over limit?"
              body="New actions will use it immediately. 3 waiting actions will be checked again."
              confirmLabel="Publish"
              onConfirm={() => {
                toast("Published.", { body: "Refunds over limit is now version 5." });
              }}
            />
            <ConfirmDialog
              open={dangerOpen}
              onOpenChange={setDangerOpen}
              title="Remove agent"
              tone="danger"
              question="Remove Marketing agent?"
              body="It will stop routing through Warg. Its decisions stay on record."
              confirmLabel="Remove agent"
              onConfirm={() => {
                toast("Marketing agent removed.", { tone: "neutral" });
              }}
            />
          </Section>

          <Section title="Toast" note="Bottom right, 5 seconds, paused on hover. Undo is an underlined text button.">
            <Row>
              <Button onClick={() => toast("Approved.", { body: "Refund sent to Dana Whitfield.", action: { label: "Undo", onClick: () => toast("Decision undone.", { tone: "neutral" }) } })}>
                Approved toast
              </Button>
              <Button onClick={() => toast("Export ready.", { body: "Your CSV is in Downloads." })}>Export toast</Button>
              <Button onClick={() => toast("Could not publish.", { tone: "rejected", body: "Check your connection and try again." })}>Error toast</Button>
              <Button onClick={() => toast("Limit suggestion dismissed.", { tone: "info", action: { label: "Undo", onClick: () => {} } })}>Info toast</Button>
            </Row>
          </Section>

          <Section title="Badge and chips">
            <Row label="Status">
              <StatusChip status="waiting" />
              <StatusChip status="approved" />
              <StatusChip status="approved_with_changes" />
              <StatusChip status="rejected" />
              <StatusChip status="blocked" />
              <StatusChip status="reversed" />
              <PendingChip />
            </Row>
            <Row label="Neutral, vendor, dot">
              <Badge>Draft changes</Badge>
              <Badge>Decagon</Badge>
              <Badge>Limit suggestion</Badge>
              <Badge tone="approved" dot>
                Active
              </Badge>
              <Badge>Paused</Badge>
              <Badge tone="accent">Customer check</Badge>
            </Row>
            <Row label="Counts">
              <CountChip>9</CountChip>
              <CountChip tone="waiting">9</CountChip>
              <CountChip tone="rejected">7</CountChip>
            </Row>
            <Row label="Filter pills">
              <FilterPill icon={<Star />} pressed={starred} onClick={() => setStarred(!starred)}>
                Watching
              </FilterPill>
              <FilterPill icon={<span className="size-1.5 rounded-full bg-approved-solid" />} pressed={active} onClick={() => setActive(!active)}>
                Active
              </FilterPill>
              <FilterPill icon={<Users />} dropdown>
                Owner
              </FilterPill>
              <FilterPill icon={<span className="size-1.5 rounded-full bg-waiting-solid" />}>Close to timing out</FilterPill>
              <FilterPill dropdown count={2}>
                Agent
              </FilterPill>
            </Row>
            <Row label="Removable, property, token">
              <RemovableChip label="Status: Approved" onRemove={() => {}} />
              <PropertyChip active={props.amount} onToggle={() => setProps({ ...props, amount: !props.amount })}>
                Amount
              </PropertyChip>
              <PropertyChip active={props.status} onToggle={() => setProps({ ...props, status: !props.status })}>
                Status
              </PropertyChip>
              <PropertyChip active={props.reason} onToggle={() => setProps({ ...props, reason: !props.reason })}>
                Reason
              </PropertyChip>
              <TokenChip onRemove={() => {}}>sam@fieldstone.com</TokenChip>
              <TokenChip invalid onRemove={() => {}}>
                sam@fieldstone
              </TokenChip>
            </Row>
          </Section>

          <Section title="Avatar and AgentAvatar" note="People are circles. Agents are rounded squares.">
            <Row>
              <Avatar name="Priya Raman" size={56} />
              <Avatar name="Maya Chen" size={40} />
              <Avatar name="Daniel Okafor" size={32} />
              <Avatar name="Tom Becker" size={28} />
              <Avatar name="Leah Novak" size={20} />
              <Avatar name="Pending invite" size={28} pending />
            </Row>
            <Row>
              {agents.map((a, i) => (
                <AgentAvatar key={a.id} id={a.id} name={a.name} size={([40, 32, 28, 20, 16] as const)[i]} />
              ))}
              <AvatarStack agents={agents} />
            </Row>
          </Section>

          <Section title="Tabs and SegmentedControl">
            <Tabs defaultValue="all">
              <TabsList>
                <TabsTrigger value="all">All</TabsTrigger>
                <TabsTrigger value="waiting" count={9}>
                  Waiting
                </TabsTrigger>
                <TabsTrigger value="approved">Approved</TabsTrigger>
                <TabsTrigger value="rejected">Rejected</TabsTrigger>
                <TabsTrigger value="reversed" disabled>
                  Reversed
                </TabsTrigger>
              </TabsList>
              <TabsContent value="all" className="pt-3 text-small text-ink-secondary">
                Switching tabs never animates.
              </TabsContent>
            </Tabs>
            <SegmentedControl
              label="Whose approvals"
              value={segment}
              onValueChange={setSegment}
              options={[
                { value: "mine", label: "Assigned to me" },
                { value: "everyone", label: "Everyone" },
              ]}
            />
          </Section>

          <Section title="Toggle, Checkbox, Radio, Slider">
            <Row>
              <label className="flex items-center gap-2 text-body">
                <Toggle checked={active} onCheckedChange={setActive} aria-label="Support agent is active" />
                {active ? "Active" : "Paused"}
              </label>
              <Toggle disabled aria-label="Disabled toggle" />
              <label className="flex items-center gap-2 text-body">
                <Checkbox checked={checked} onCheckedChange={(v) => setChecked(v === true)} />
                In app
              </label>
              <Checkbox checked="indeterminate" aria-label="Some selected" />
              <Checkbox disabled aria-label="Slack, connect Slack first" />
              <RadioGroup defaultValue="pdf" className="flex gap-4" aria-label="Format">
                <label className="flex items-center gap-2 text-body">
                  <Radio value="pdf" /> PDF
                </label>
                <label className="flex items-center gap-2 text-body">
                  <Radio value="json" /> JSON
                </label>
              </RadioGroup>
            </Row>
            <div className="w-60">
              <Slider label="Zoom" min={1} max={3} step={0.01} value={zoom} onValueChange={setZoom} />
            </div>
            <RadioGroup defaultValue="decagon" className="grid grid-cols-2 gap-4" aria-label="Agent source">
              <ChoiceCard value="decagon" icon={<MessageSquare />} title="Decagon" description="Support agents built on Decagon." />
              <ChoiceCard value="custom" icon={<KeyRound />} title="Custom API" description="Any in-house agent, through the Warg API." />
            </RadioGroup>
          </Section>

          <Section title="Tooltip" note="400ms before the first one, then neighbors open instantly.">
            <Row>
              <Tooltip content="Skip for now" shortcut="S">
                <IconButton label="Skip for now" variant="outline" shape="pill">
                  <SkipForward />
                </IconButton>
              </Tooltip>
              <Tooltip content="Notifications">
                <IconButton label="Notifications">
                  <Bell />
                </IconButton>
              </Tooltip>
              <Tooltip content="Filter">
                <IconButton label="Filter">
                  <Filter />
                </IconButton>
              </Tooltip>
            </Row>
          </Section>

          <Section title="Banner">
            <Banner tone="info" actions={<><TextButton>Discard draft</TextButton><Button shape="pill">See published version</Button></>}>
              This policy has unpublished changes.
            </Banner>
            <Banner tone="info" icon={<Gauge />} actions={<><TextButton>Review evidence</TextButton><Button>Dismiss</Button><Button variant="primary">Raise limit</Button></>}>
              Raise the refund limit from $500.00 to $1,000.00?
            </Banner>
            <Banner tone="waiting" actions={<TextButton>View commitment</TextButton>}>
              1 promise to this customer is overdue: replacement was due Fri, Oct 16.
            </Banner>
            <Banner tone="rejected" actions={<TextButton>Review</TextButton>}>
              7 items need review before October 2026 can be signed off: 4 money exceptions, 2 customer flags, 1 overdue commitment.
            </Banner>
            <Banner tone="neutral" actions={<TextButton>End now</TextButton>}>
              Your approvals go to Daniel Okafor until Fri, Oct 23.
            </Banner>
          </Section>

          <Section title="MetricCard" note="Values animate only when a filter changes, never on first paint.">
            <div className="flex flex-wrap gap-4 bg-sunken p-4">
              <MetricCard label="Autonomy" icon={<Gauge />} help="Share of actions decided by policy without a person." value={0.71} format={{ style: "percent" }} detail={<><b>71%</b> decided by policy</>}>
                <MetricCard nested dotClassName="bg-approved-solid" label="By policy" value={metric} detail="of 290 actions" />
                <MetricCard nested dotClassName="bg-changed-solid" label="By people" value={85} detail="of 290 actions" />
              </MetricCard>
              <MetricCard label="Approved unchanged" icon={<CheckCircle2 />} value={metric} selected detail={<><b>{metric}</b> of 212 approved</>} />
              <MetricCard label="Bad outcomes" icon={<ShieldCheck />} value={null} detail="Nothing to report" />
            </div>
            <Row>
              <Button size="sm" onClick={() => setMetric(metric === 205 ? 188 : 205)}>
                Change period
              </Button>
              <InlineMetric value="1,284" label="Actions (30 days)" />
              <VDivider className="h-11" />
              <InlineMetric value="71%" label="Autonomy" />
            </Row>
          </Section>

          <Section title="Table" note="32px header, 44px and 60px rows, sticky first column, grouped rows.">
            <div className="-mx-8 overflow-x-auto" tabIndex={0} role="region" aria-label="Decisions table example">
              <Table className="min-w-190">
                <THead>
                  <tr>
                    <Th sticky>Action</Th>
                    <Th>Record</Th>
                    <Th align="right">Amount</Th>
                    <Th>Status</Th>
                    <Th>Decided by</Th>
                  </tr>
                </THead>
                <TBody>
                  <GroupRow colSpan={5} tone="approved" label="Approved" count={2} />
                  <Tr interactive size="two">
                    <Td sticky>
                      <span className="flex items-center gap-3">
                        <AgentAvatar id="agt_support" name="Support agent" />
                        <span className="flex min-w-0 flex-col">
                          <span className="truncate text-ink">Refund $2,000.00 to Dana Whitfield</span>
                          <span className="truncate text-small text-ink-secondary">Support agent, Decagon</span>
                        </span>
                      </span>
                    </Td>
                    <Td className="font-mono text-label text-ink-secondary">dec_4Q8M2</Td>
                    <Td align="right">$2,000.00</Td>
                    <Td>
                      <StatusChip status="approved" />
                    </Td>
                    <Td>
                      <span className="flex items-center gap-2">
                        <Avatar name="Maya Chen" size={20} />
                        Maya Chen
                      </span>
                    </Td>
                  </Tr>
                  <Tr interactive selected>
                    <Td sticky>Credit $40.00 to Ana Ruiz</Td>
                    <Td className="font-mono text-label text-ink-secondary">dec_8LK2P</Td>
                    <Td align="right">$40.00</Td>
                    <Td>
                      <StatusChip status="approved" />
                    </Td>
                    <Td className="text-ink-secondary">Policy, Store credit</Td>
                  </Tr>
                  <GroupRow colSpan={5} tone="rejected" label="Rejected" count={1} />
                  <Tr interactive>
                    <Td sticky>Give 35% discount to Brightline Hotels</Td>
                    <Td className="font-mono text-label text-ink-secondary">dec_1ZX9C</Td>
                    <Td align="right">$16,800.00</Td>
                    <Td>
                      <StatusChip status="rejected" />
                    </Td>
                    <Td className="text-ink-secondary">None yet</Td>
                  </Tr>
                </TBody>
              </Table>
            </div>
          </Section>

          <Section title="Timeline, field rows, compare">
            <div className="flex flex-col gap-5">
              <DateSeparator>Thu, Oct 15, 2026</DateSeparator>
              <ol className="flex flex-col gap-5">
              <TimelineItem leading={<AgentAvatar id="agt_support" name="Support agent" />} time="2:14 PM">
                <b>Support agent (Decagon)</b> told <a href="#">Dana Whitfield</a> a replacement would ship by Fri, Oct 16.
              </TimelineItem>
              <TimelineItem leading={<Avatar name="Maya Chen" />} time="2:31 PM">
                <b>Maya Chen</b> approved it: Long-term customer, damaged item confirmed in photos.
              </TimelineItem>
              <TimelineItem leading={<IconTile tone="waiting"><PackageCheck /></IconTile>} time="Sat, Oct 17, 12:00 AM">
                Commitment overdue: replacement has not shipped.
              </TimelineItem>
              <TimelineItem leading={<IconTile><RotateCcw /></IconTile>} time="10:15 AM">
                Audit flag: customer contacted support again within 7 days about the same order.
              </TimelineItem>
              </ol>
            </div>
            <p className="text-body text-ink">
              Refund terms are in our help center. <Highlight>We guarantee delivery by Friday.</Highlight>
            </p>
            <FieldRows bordered>
              <FieldRow label="Amount">
                <span className="tabular">$2,000.00</span>
              </FieldRow>
              <FieldRow label="Customer">Dana Whitfield</FieldRow>
              <FieldRow label="Times out">
                <span className="text-waiting">In 18 min</span>
              </FieldRow>
            </FieldRows>
            <FieldCompare
              leftTitle="Warg"
              rightTitle="Stripe"
              rows={[
                { label: "Amount", left: "$412.40", right: "$400.00", mismatch: true },
                { label: "Recipient", left: "Dana Whitfield", right: "Dana Whitfield" },
                { label: "Executed", left: "Once", right: "Once" },
              ]}
            />
          </Section>

          <Section title="States" note="Empty with preview, no results, loading, error.">
            <div className="-mx-8 overflow-hidden border-y border-border bg-panel">
              <EmptyState
                className="px-8 pb-10 pt-10"
                headline="Connect your first agent."
                description="Bring in support, sales, finance, or IT agents from any vendor."
                action={<Button variant="primary">Connect agent</Button>}
                preview={
                  <PreviewRows>
                    {agents.map((a) => (
                      <div key={a.id} className="flex h-14 items-center gap-3 px-4">
                        <AgentAvatar id={a.id} name={a.name} />
                        <span className="text-body text-ink">{a.name}</span>
                      </div>
                    ))}
                  </PreviewRows>
                }
              />
            </div>
            <div className="rounded-card border border-border">
              <InlineState icon={<Search />} title="No decisions match these filters." description="Try removing a filter or searching for an ID." action={<Button icon={<RotateCcw />}>Clear filters</Button>} />
            </div>
            <div className="flex items-center gap-3 rounded-card border border-border p-4">
              <Spinner className="text-ink-secondary" />
              <span className="text-body text-ink-secondary">Saving</span>
              <span className="ml-auto h-3 w-40 rounded-tiny bg-sunken" aria-hidden />
            </div>
            <Banner tone="rejected" role="alert" actions={<Button size="sm">Try again</Button>}>
              Could not load this action. Check your connection and try again.
            </Banner>
          </Section>
        </div>
      </PortalContainerProvider>
    </div>
  );
}

export function Gallery() {
  return (
    <div className="flex min-h-screen bg-app">
      <ThemeColumn theme="light" />
      <ThemeColumn theme="dark" />
    </div>
  );
}

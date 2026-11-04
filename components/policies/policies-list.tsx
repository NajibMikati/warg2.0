"use client";

import { Copy, MoreHorizontal, Plus, Archive } from "lucide-react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import {
  Badge,
  Button,
  EmptyState,
  FilterPill,
  IconButton,
  InlineMetric,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  PreviewRows,
  VDivider,
  toast,
} from "@/components/ui";
import { PageHeader, Toolbar } from "@/components/shell/page-header";
import { getAgent, getUser, listPolicies } from "@/lib/data";
import { formatCount, formatPercent, formatShortDate } from "@/lib/format";
import { useLive } from "@/components/live/live-provider";
import { useAppState } from "@/lib/store";

export function PoliciesList() {
  const params = useSearchParams();
  const router = useRouter();
  const { policyVersions } = useAppState();
  const [kind, setKind] = useState<"all" | "action" | "customer_check">("all");
  const { customPolicies, workspaceMode } = useAppState();
  const live = useLive();
  const all = live ? listPolicies() : params.get("state") === "empty" ? [] : workspaceMode === "new" ? customPolicies : [...listPolicies(), ...customPolicies];
  const rows = all.filter((p) => kind === "all" || p.type === kind);

  return (
    <>
      <PageHeader
        title="Policies"
        count={`${all.length} ${all.length === 1 ? "policy" : "policies"}`}
        actions={
          <Menu>
            <MenuTrigger asChild>
              <Button variant="primary" icon={<Plus />}>
                New policy
              </Button>
            </MenuTrigger>
            <MenuContent align="end" width={300}>
              <MenuItem onSelect={() => router.push("/policies/pol_new_action")}>
                <span className="flex flex-col py-1">
                  <span>Action policy</span>
                  <span className="text-small text-ink-secondary">Decide which actions run, change, wait, or stop.</span>
                </span>
              </MenuItem>
              <MenuItem onSelect={() => router.push("/policies/pol_new_check")}>
                <span className="flex flex-col py-1">
                  <span>Customer check</span>
                  <span className="text-small text-ink-secondary">Check what agents say and do with customers.</span>
                </span>
              </MenuItem>
            </MenuContent>
          </Menu>
        }
      />
      {all.length === 0 ? (
        <EmptyState
          headline="Write your first policy."
          description="Policies decide which agent actions run on their own, which go to a person, and which are blocked. Write one in plain English."
          action={<Button variant="primary" icon={<Plus />} onClick={() => router.push("/policies/pol_new_action")}>New policy</Button>}
          preview={
            <PreviewRows>
              {listPolicies().slice(0, 5).map((p) => (
                <div key={p.id} className="flex h-16 items-center px-4 text-body text-ink">
                  {p.name}
                </div>
              ))}
            </PreviewRows>
          }
        />
      ) : (
        <>
          <Toolbar>
            <FilterPill pressed={kind === "all"} onClick={() => setKind("all")}>
              All
            </FilterPill>
            <FilterPill pressed={kind === "action"} onClick={() => setKind("action")}>
              Action policies
            </FilterPill>
            <FilterPill pressed={kind === "customer_check"} onClick={() => setKind("customer_check")}>
              Customer checks
            </FilterPill>
          </Toolbar>
          <div className="min-h-0 flex-1 overflow-y-auto bg-section px-8 py-6 max-md:px-4">
            <h2 className="mb-4 text-heading font-semibold text-ink">Policies</h2>
            <ul className="flex flex-col gap-3">
              {rows.map((p) => {
                const latest = p.versions[0];
                const publisher = latest ? getUser(latest.publishedBy) : undefined;
                return (
                  <li key={p.id} className="relative flex min-h-19 items-center gap-6 rounded-card border border-border bg-panel px-4 py-3 hover:border-border-strong">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <Link href={`/policies/${p.id}`} className="focus-ring truncate rounded-tiny text-body font-medium text-ink after:absolute after:inset-0">
                          {p.name}
                        </Link>
                        {p.type === "customer_check" && <Badge tone="accent">Customer check</Badge>}
                        {p.hasDraft && <Badge>Draft changes</Badge>}
                      </div>
                      <p className="mt-0.5 truncate text-small text-ink-secondary">Applies to {p.appliesTo.map((a) => getAgent(a)?.name).join(", ")}</p>
                    </div>
                    <div className="flex shrink-0 items-center gap-5 max-lg:hidden">
                      <InlineMetric value={live ? p.publishedVersion : (policyVersions[p.id] ?? p.publishedVersion)} label="Version" />
                      <VDivider className="h-10" />
                      <InlineMetric value={formatPercent(p.stats.decidedAutomatically)} label="Decided automatically" />
                      <InlineMetric value={formatCount(p.stats.sentToPeople)} label="Sent to people" />
                      <InlineMetric value={formatCount(p.stats.blocked)} label="Blocked (30 days)" />
                    </div>
                    <span className="w-56 shrink-0 text-right text-small text-ink-secondary max-xl:hidden">
                      Published by {publisher?.name}, {latest ? formatShortDate(latest.publishedAt) : ""}
                    </span>
                    <Menu>
                      <MenuTrigger asChild>
                        <IconButton label={`More actions for ${p.name}`} variant="outline" className="relative z-1">
                          <MoreHorizontal />
                        </IconButton>
                      </MenuTrigger>
                      <MenuContent align="end">
                        {!live && (
                          <MenuItem icon={<Copy />} onSelect={() => toast("Policy duplicated.", { body: `A draft copy of ${p.name} was created.` })}>
                            Duplicate
                          </MenuItem>
                        )}
                        <MenuItem icon={<Archive />} disabled>
                          Archive
                        </MenuItem>
                      </MenuContent>
                    </Menu>
                  </li>
                );
              })}
            </ul>
          </div>
        </>
      )}
    </>
  );
}

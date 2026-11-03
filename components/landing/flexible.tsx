"use client";

import { Command } from "cmdk";
import { CornerDownLeft, Scale, Search } from "lucide-react";
import Link from "next/link";
import { SetupHeading, SetupSteps } from "@/components/approvals/setup-steps";
import { DelegationFields } from "@/components/settings/delegation-fields";
import { HealthCard, type HealthRow } from "@/components/settings/health-card";
import { NotificationTable } from "@/components/settings/notification-table";
import { groupCls, itemCls } from "@/components/shell/command-styles";
import { PauseFields } from "@/components/shell/pause-fields";
import { AgentAvatar, Button, Kbd } from "@/components/ui";
import { flexible } from "@/content/landing";
import { connectionErrors } from "@/lib/mock/connection-errors";
import { docsHref } from "@/lib/seo";
import { Panel, type PanelTone } from "./motion/panel";

/*
 * Small pieces of the product at their true size, none of which a product page shows in full. Each is the app's own
 * component, drawn from the same file the app uses, with the demo company's data. They are pictures: nothing takes input.
 */

function SetupPiece() {
  return (
    <div className="p-5">
      <SetupHeading done={2} />
      <SetupSteps done={["agent", "policy"]} open="team" />
    </div>
  );
}

function CommandPiece() {
  return (
    <Command label="Search Warg" shouldFilter={false} value="refund-1">
      <div className="flex h-12 items-center gap-3 border-b border-border px-4">
        <Search className="size-4 shrink-0 text-ink-secondary" aria-hidden />
        <Command.Input readOnly value="refund" className="h-full w-full bg-transparent text-body text-ink outline-none" />
        <Kbd>Esc</Kbd>
      </div>
      <Command.List className="p-1.5 pb-2">
        <Command.Group heading="Waiting for a decision" className={groupCls}>
          <Command.Item value="refund-1" className={itemCls}>
            <AgentAvatar id="agt_support" name="Support agent" size={20} />
            <span className="min-w-0 flex-1 truncate">Refund $2,000.00 to Grace Liu</span>
          </Command.Item>
        </Command.Group>
        <Command.Group heading="Policies" className={groupCls}>
          <Command.Item value="refund-2" className={itemCls}>
            <Scale aria-hidden strokeWidth={1.5} />
            <span className="flex-1">Refunds over limit</span>
            <span className="text-small text-ink-secondary">Version 4</span>
          </Command.Item>
        </Command.Group>
      </Command.List>
      <div className="flex h-9 items-center gap-4 border-t border-border px-4 text-label text-ink-secondary">
        <span className="flex items-center gap-1.5">
          <Kbd>↑</Kbd>
          <Kbd>↓</Kbd> to move
        </span>
        <span className="flex items-center gap-1.5">
          <Kbd>
            <CornerDownLeft className="size-3" aria-hidden />
          </Kbd>
          to open
        </span>
      </div>
    </Command>
  );
}

function PausePiece() {
  return (
    <>
      <div className="flex h-13 items-center border-b border-border px-6 text-body font-medium">Pause agents</div>
      <div className="flex flex-col gap-4 p-6">
        <PauseFields scope="all" options={[{ value: "all", label: "Every agent, every action" }]} reason="Stripe is reporting duplicate refunds. Pausing until it is fixed." />
        <Button variant="danger">Pause</Button>
      </div>
    </>
  );
}

const CONNECTIONS: HealthRow[] = [
  { name: "NetSuite", kind: "Finance", status: "degraded", lastEvent: "2026-10-18T00:46:02.292Z", today: 0, errors: connectionErrors.NetSuite!.slice(0, 1) },
  { name: "Stripe", kind: "Payments", status: "healthy", lastEvent: "2026-10-18T16:40:22.647Z", today: 17, errors: [] },
];

function HealthPiece() {
  return (
    <ul className="flex flex-col gap-3 p-4">
      {CONNECTIONS.map((r) => (
        <HealthCard key={r.name} row={r} />
      ))}
    </ul>
  );
}

function DelegationPiece() {
  return (
    <div className="flex flex-col gap-4 p-5">
      <DelegationFields person="usr_daniel" people={[{ id: "usr_daniel", name: "Daniel Okafor", title: "Sales manager" }]} range={{ start: "2026-10-19", end: "2026-10-23" }} min="2026-10-18" note="Out for a conference. Refunds over $5,000.00 can wait for me." />
    </div>
  );
}

function NotificationsPiece() {
  return (
    <div className="p-4">
      <NotificationTable slack checked={{ "0-0": true, "0-1": true, "0-2": true, "1-0": true, "1-1": true, "2-2": true, "3-1": true, "4-1": true, "4-2": true, "5-2": true }} />
    </div>
  );
}

const PIECES: Record<string, { Piece: () => React.ReactNode; tone: PanelTone }> = {
  setup: { Piece: SetupPiece, tone: "petrol" },
  command: { Piece: CommandPiece, tone: "stone" },
  pause: { Piece: PausePiece, tone: "clay" },
  health: { Piece: HealthPiece, tone: "sage" },
  delegation: { Piece: DelegationPiece, tone: "stone" },
  notify: { Piece: NotificationsPiece, tone: "ink" },
};

/** Set it up once: a bento of small, real pieces of the product. */
export function Flexible() {
  return (
    <section className="landing-section landing-container" aria-labelledby="flexible-title">
      <h2 id="flexible-title" className="type-feature text-ink">
        {flexible.title}
      </h2>
      <p className="type-feature text-ink-secondary">{flexible.line}</p>
      <div className="setup-grid mt-7">
        {flexible.cards.map((c) => {
          const { Piece, tone } = PIECES[c.id]!;
          return (
            <article key={c.id} className="setup-card" data-id={c.id}>
              <div className="setup-card__text">
                <h3 className="text-[17px] text-ink">{c.title}</h3>
                <p className="mt-1 text-[16px] leading-6 text-ink-secondary">{c.line}</p>
                {c.doc && (
                  <Link href={`${docsHref}/${c.doc}`} className="learn-link feature-text__link mt-2">
                    {c.link} <span className="arrow">→</span>
                  </Link>
                )}
              </div>
              <Panel tone={tone} className="setup-card__stage">
                <div className="setup-piece" aria-hidden inert>
                  <Piece />
                </div>
              </Panel>
            </article>
          );
        })}
      </div>
    </section>
  );
}

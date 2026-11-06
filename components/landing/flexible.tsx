"use client";

import { Command } from "cmdk";
import { CornerDownLeft, Inbox, OctagonPause, Scale, ScrollText, Search, Users } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";
import { SetupHeading, SetupSteps } from "@/components/approvals/setup-steps";
import { HealthCard, type HealthRow } from "@/components/settings/health-card";
import { groupCls, itemCls } from "@/components/shell/command-styles";
import { PauseFields } from "@/components/shell/pause-fields";
import { AgentAvatar, Banner, Button, Kbd } from "@/components/ui";
import { flexible } from "@/content/landing";
import { connectionErrors } from "@/lib/mock/connection-errors";
import { people } from "@/lib/mock/landing";
import { docsHref } from "@/lib/seo";
import type { SetupStep } from "@/lib/store";
import { Panel, type PanelTone } from "./motion/panel";
import { ScriptedPointer } from "./motion/scripted-pointer";
import { TYPE_MS_PER_CHAR } from "./motion/timing";
import { useCueTimeline } from "./motion/use-cue-timeline";
import { setupHealthCues, setupPauseCues, setupSearchCues, setupStepsCues } from "./scripts";

/*
 * Small pieces of the product at their true size, none of which a product page shows in full. Each is the app's own
 * component, drawn from the same file the app uses, with the demo company's data, doing what it does in the app.
 * They play on a loop while on screen and take no input. For anyone who asks for less motion they rest on their last moment.
 */

/** Each run holds on its last state, fades, and starts again faded in, as the product pages' pieces do. */
const LOOP = { trigger: "in-view", loop: true, holdMs: 3000, fadeMs: 420 } as const;

/** What a person has typed so far: a character at a time while typing, all of it once finished. */
function useTyped(text: string, typing: boolean, finished: boolean) {
  const [n, setN] = useState(0);
  useEffect(() => {
    if (!typing || finished) return;
    const t0 = performance.now();
    const id = window.setInterval(() => setN(Math.min(text.length, Math.floor((performance.now() - t0) / TYPE_MS_PER_CHAR))), TYPE_MS_PER_CHAR);
    return () => {
      window.clearInterval(id);
      setN(0);
    };
  }, [text, typing, finished]);
  return finished ? text : typing ? text.slice(0, n) : "";
}

/** A trackpad's overlay scrollbar, shown for a moment each time the piece scrolls, its thumb going the same way. */
function Scrollbar({ down }: { down: boolean }) {
  const [moves, setMoves] = useState(0);
  useEffect(() => {
    setMoves((n) => n + 1); // eslint-disable-line react-hooks/set-state-in-effect
  }, [down]);
  return moves > 1 ? <span key={moves} aria-hidden className="setup-scrollbar" data-dir={down ? "down" : "up"} /> : null;
}

/** The panel's contents: the piece, which takes no input, and the pointer over it. */
function Stage({ rootRef, leaving, id, children, pointer }: { rootRef: React.RefObject<HTMLDivElement | null>; leaving: boolean; id?: string; children: React.ReactNode; pointer?: React.ReactNode }) {
  return (
    <div ref={rootRef} className="mini-stage absolute inset-0" data-id={id} data-leaving={leaving || undefined}>
      <div className="setup-piece" aria-hidden inert>
        {children}
      </div>
      {pointer}
    </div>
  );
}

function SetupPiece() {
  const { ref, has, leaving } = useCueTimeline(setupStepsCues, LOOP);
  const done: SetupStep[] = ["agent", "policy", ...(has("team") ? (["team"] as const) : []), ...(has("slack") ? (["slack"] as const) : [])];
  const open = has("slack") ? null : has("team") ? "slack" : "team";
  // The pointer rests on the guide before it scrolls, so the scroll reads as a person's.
  const target = has("to.slack") ? "setup-slack" : has("to.team") ? "setup-team" : has("to.list") ? "setup-list" : null;
  const pressed = has("to.slack") ? has("click.slack") : has("click.team");
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<ScriptedPointer rootRef={ref} target={target} pressed={pressed} leaving={has("pointer.leave")} label={people.priya.first} tone={people.priya.tone} />}>
      {/* The steps run below the panel's edge, so the guide scrolls to them, and back to say it is finished. */}
      <div className="setup-scroll p-5" style={{ transform: has("scroll") && !has("slack") ? "translateY(-128px)" : undefined }}>
        <SetupHeading done={done.length} />
        <div data-pointer-target="setup-list">
          <SetupSteps done={done} open={open} />
        </div>
      </div>
      <Scrollbar down={has("scroll") && !has("slack")} />
    </Stage>
  );
}

const REASON = "Stripe is reporting duplicate refunds. Pausing until it is fixed.";

function PausePiece() {
  const { ref, has, leaving } = useCueTimeline(setupPauseCues, LOOP);
  const reason = useTyped(REASON, has("type"), has("scroll"));
  const paused = has("paused");
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<ScriptedPointer rootRef={ref} target={has("pointer.move") ? "pause" : has("to.form") ? "pause-form" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.jonah.first} tone={people.jonah.tone} />}>
      {/* Pausing does what it does in the app: a banner that says who, when and why, on every screen. */}
      <div className="setup-scroll" style={{ transform: has("scroll") && !paused ? "translateY(-112px)" : undefined }}>
        {paused && (
          <Banner tone="rejected" bleed icon={<OctagonPause aria-hidden />} actions={<Button size="sm">Resume</Button>}>
            <b className="font-medium">Incident mode.</b> Every agent is paused since 2:14 PM by Jonah Weiss: {REASON} Waiting actions are held.
          </Banner>
        )}
        <div className="flex h-13 items-center border-b border-border px-6 text-body font-medium">Pause agents</div>
        <div className="flex flex-col gap-4 p-6" data-pointer-target="pause-form">
          <PauseFields scope="all" options={[{ value: "all", label: "Every agent, every action" }]} reason={reason} />
          <Button variant="danger" data-pointer-target="pause" disabled={!reason}>
            Pause
          </Button>
        </div>
      </div>
      <Scrollbar down={has("scroll") && !paused} />
    </Stage>
  );
}

const connection = (fixed: boolean): HealthRow => ({ name: "NetSuite", kind: "Finance", status: fixed ? "healthy" : "degraded", lastEvent: fixed ? "2026-10-18T16:40:22.647Z" : "2026-10-18T00:46:02.292Z", today: fixed ? 1 : 0, errors: fixed ? [] : connectionErrors.NetSuite!.slice(0, 1) });
const STRIPE: HealthRow = { name: "Stripe", kind: "Payments", status: "healthy", lastEvent: "2026-10-18T16:40:22.647Z", today: 17, errors: [] };
const SHOPIFY: HealthRow = { name: "Shopify", kind: "Commerce", status: "healthy", lastEvent: "2026-10-18T16:40:22.647Z", today: 9, errors: [] };

function HealthPiece() {
  const { ref, has, leaving } = useCueTimeline(setupHealthCues, LOOP);
  return (
    <Stage rootRef={ref} leaving={leaving} pointer={<ScriptedPointer rootRef={ref} target={has("pointer.move") && !has("fixed") ? "reconnect" : null} pressed={has("pointer.click")} leaving={has("pointer.leave")} label={people.tom.first} tone={people.tom.tone} />}>
      <ul className="flex flex-col gap-3 p-4">
        <HealthCard row={connection(has("fixed"))} />
        <HealthCard row={STRIPE} />
        <HealthCard row={SHOPIFY} />
      </ul>
    </Stage>
  );
}

function CommandPiece() {
  const { ref, has, leaving } = useCueTimeline(setupSearchCues, LOOP);
  const query = useTyped("refund", has("type"), has("typed"));
  return (
    <Stage rootRef={ref} leaving={leaving} id="command">
      <div className="setup-palette" data-open={has("open") || undefined}>
        <Command label="Search Warg" shouldFilter={false} value={query ? "refund-1" : "go-approvals"}>
          <div className="flex h-12 items-center gap-3 border-b border-border px-4">
            <Search className="size-4 shrink-0 text-ink-secondary" aria-hidden />
            <Command.Input readOnly value={query} placeholder="Search actions, customers, agents, and policies" className="h-full w-full bg-transparent text-body text-ink outline-none placeholder:text-ink-tertiary" />
            <Kbd>Esc</Kbd>
          </div>
          <Command.List className="p-1.5 pb-2">
            {query ? (
              <>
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
              </>
            ) : (
              <Command.Group heading="Go to" className={groupCls}>
                {[["go-approvals", "Approvals", Inbox, undefined], ["go-decisions", "Decisions", ScrollText, "G D"], ["go-customers", "Customers", Users, "G C"]].map(([value, label, Icon, shortcut]) => {
                  const I = Icon as typeof Inbox;
                  return (
                    <Command.Item key={value as string} value={value as string} className={itemCls}>
                      <I aria-hidden strokeWidth={1.5} />
                      <span className="flex-1">{label as string}</span>
                      {shortcut ? <span className="text-label text-ink-secondary">{shortcut as string}</span> : null}
                    </Command.Item>
                  );
                })}
              </Command.Group>
            )}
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
      </div>
      {!has("open") && (
        <span className="setup-keys" data-pressed={has("press") || undefined}>
          <Kbd>⌘</Kbd>
          <Kbd>K</Kbd>
        </span>
      )}
    </Stage>
  );
}

const PIECES: Record<string, { Piece: () => React.ReactNode; tone: PanelTone }> = {
  setup: { Piece: SetupPiece, tone: "petrol" },
  command: { Piece: CommandPiece, tone: "stone" },
  pause: { Piece: PausePiece, tone: "clay" },
  health: { Piece: HealthPiece, tone: "sage" },
};

/** Set it up once: four small, real pieces of the product, in uneven pairs. */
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
                <Piece />
              </Panel>
            </article>
          );
        })}
      </div>
    </section>
  );
}

import { getAgent, getLimit, getLimitChanges, getUser, getWeeklyAutonomy, listActionTypes, listWaitingActions } from "@/lib/data";
import { formatMoney, formatShortDate } from "@/lib/format";
import { authorityChain, defaultAuthority } from "@/lib/mock/authority";
import { Panel } from "../motion/panel";
import { AppWindow, Section, Tile } from "./kit";

const typeName = (id: string) => listActionTypes().find((t) => t.id === id)?.label ?? id;

/**
 * Who decides: the support agent's own limit, then each person in the approval chain with the most they may
 * approve. The refund waiting for Maya is drawn on her rung, because $860.00 is over the agent's limit and
 * under hers. All of it is the app's data.
 */
function Ladder() {
  const agent = getAgent("agt_support")!;
  const limit = getLimit("agt_support", "refund")!;
  const omar = listWaitingActions().find((a) => /Omar Haddad/.test(a.summary) && a.type === "refund")!;
  const rungs = [...authorityChain].reverse().map((id) => {
    const u = getUser(id)!;
    const a = defaultAuthority[id]!;
    return { id, name: u.name, title: u.title, max: a.max, types: a.types.slice(0, 4).map(typeName) };
  });
  return (
    <div className="pp-split">
      <Panel tone="stone" className="pp-stage">
        <AppWindow title="Who approves refunds" meta="Approval authority" className="pp-stage__window">
          <ol className="pp-ladder">
            {rungs.map((r) => (
              <li key={r.id} className="pp-ladder__rung" data-here={r.id === omar.assignedTo || undefined}>
                <span className="pp-avatar">{r.name.split(" ").map((p) => p[0]).join("")}</span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[14px] font-medium text-ink">{r.name}</span>
                  <span className="block truncate text-[12px] text-ink-tertiary">
                    {r.title} · {r.types.join(", ")}
                  </span>
                </span>
                <span className="pp-ladder__max tabular">{r.max === null ? "No limit" : `Up to ${formatMoney(r.max)}`}</span>
                {r.id === omar.assignedTo && (
                  <span className="pp-ladder__item">
                    {omar.summary} <span className="text-ink-tertiary">lands here</span>
                  </span>
                )}
              </li>
            ))}
            <li className="pp-ladder__rung pp-ladder__rung--agent">
              <span className="pp-avatar pp-avatar--agent">SA</span>
              <span className="min-w-0 flex-1">
                <span className="block text-[14px] font-medium text-ink">{agent.name}</span>
                <span className="block text-[12px] text-ink-tertiary">Acts alone, no person needed</span>
              </span>
              <span className="pp-ladder__max tabular">Up to {formatMoney(limit.value)}</span>
            </li>
          </ol>
        </AppWindow>
      </Panel>
      <div className="pp-steps">
        <p className="pp-step">
          <b>{formatMoney(omar.amount ?? 0)}</b> is over the {agent.name.toLowerCase()}&apos;s {formatMoney(limit.value)} limit, so it cannot act alone.
        </p>
        <p className="pp-step">
          <b>{getUser(omar.assignedTo!)?.name}</b> can approve refunds up to {formatMoney(defaultAuthority[omar.assignedTo!]!.max ?? 0)}, so it stops there, not higher.
        </p>
        <p className="pp-step">
          <b>Over {formatMoney(defaultAuthority[omar.assignedTo!]!.max ?? 0)}</b>, it would climb to {getUser(authorityChain[1]!)?.name}, then {getUser(authorityChain[2]!)?.name}.
        </p>
      </div>
    </div>
  );
}

/**
 * Limits that follow the record: the support agent's share of actions decided by policy, week by week, with the
 * three limit changes marked where they happened.
 */
function LimitChart() {
  const weeks = getWeeklyAutonomy("agt_support");
  const changes = getLimitChanges("agt_support");
  const W = 1000;
  const H = 240;
  const pad = { l: 8, r: 8, t: 20, b: 34 };
  const x = (i: number) => pad.l + (i / (weeks.length - 1)) * (W - pad.l - pad.r);
  // The scale fits the weeks, with a little room above and below, so the movement reads.
  const lo = Math.min(...weeks.map((w) => w.value)) - 0.04;
  const hi = Math.max(...weeks.map((w) => w.value)) + 0.04;
  const y = (v: number) => pad.t + (1 - (v - lo) / (hi - lo)) * (H - pad.t - pad.b);
  const line = weeks.map((w, i) => `${i ? "L" : "M"}${x(i).toFixed(1)},${y(w.value).toFixed(1)}`).join(" ");
  const area = `${line} L${x(weeks.length - 1)},${H - pad.b} L${x(0)},${H - pad.b} Z`;
  const t0 = new Date(weeks[0]!.start).getTime();
  const t1 = new Date(weeks[weeks.length - 1]!.start).getTime();
  const at = (iso: string) => x(((new Date(iso).getTime() - t0) / (t1 - t0)) * (weeks.length - 1));
  return (
    <div className="pp-chart">
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label="The support agent's share of actions decided by policy over twelve weeks, with its refund limit changes." className="block w-full">
        <defs>
          <linearGradient id="pp-auto" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0" stopColor="var(--accent)" stopOpacity="0.18" />
            <stop offset="1" stopColor="var(--accent)" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill="url(#pp-auto)" />
        <path d={line} fill="none" stroke="var(--accent)" strokeWidth="2" strokeLinejoin="round" />
        {changes.map((c) => (
          <g key={c.at}>
            <line x1={at(c.at)} x2={at(c.at)} y1={pad.t - 8} y2={H - pad.b} stroke={c.tone === "waiting" ? "var(--waiting-solid)" : "var(--ink-tertiary)"} strokeDasharray="3 4" />
            <circle cx={at(c.at)} cy={pad.t - 8} r="4" fill={c.tone === "waiting" ? "var(--waiting-solid)" : "var(--accent)"} />
          </g>
        ))}
        {weeks.map((w, i) =>
          i % 2 === 0 ? (
            <text key={w.label} x={x(i)} y={H - 10} fontSize="12" fill="var(--ink-tertiary)" textAnchor={i === 0 ? "start" : "middle"}>
              {w.label}
            </text>
          ) : null,
        )}
      </svg>
      <ol className="pp-chart__notes">
        {changes.map((c) => (
          <li key={c.at}>
            <span className="pp-chart__dot" data-tone={c.tone} />
            <span className="text-ink-tertiary tabular">{formatShortDate(c.at)}</span> {c.label}
          </li>
        ))}
      </ol>
    </div>
  );
}

const KEYS: [string, string][] = [
  ["J", "Next"],
  ["K", "Previous"],
  ["A", "Approve"],
  ["R", "Reject"],
  ["E", "Change"],
  ["X", "Tick"],
];

export function ApprovalsSections() {
  return (
    <>
      <Section id="ladder" title="Every action finds someone who can decide it." sub="Under its limit, an agent acts alone. Above it, the action goes to the first person allowed to approve that much.">
        <Ladder />
      </Section>
      <Section id="limits" title="Limits that follow the record." sub="Warg suggests a higher limit only after people approved the same kind of action, unchanged, many times. When the model changes, it tightens again.">
        <Tile title="Support agent, share of actions decided by policy" line="The last twelve weeks, with every change to its refund limit.">
          <LimitChart />
        </Tile>
      </Section>
      <Section id="where" title="Decide where you already are." sub="The same case, the same limits and the same record, wherever the decision is made.">
        <div className="pp-grid-3">
          <Tile title="In the queue" line="Every waiting action with why it needs you and what happens if you approve.">
            <Panel tone="petrol" className="pp-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/hero-light.webp" alt="Warg's approvals queue" className="pp-shot__img dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/hero-dark.webp" alt="" aria-hidden className="pp-shot__img hidden dark:block" />
            </Panel>
          </Tile>
          <Tile title="In Slack" line="The request arrives with the case. One click approves it.">
            <Panel tone="ink" className="pp-shot">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/slack-light.webp" alt="A Warg approval request in Slack" className="pp-shot__img dark:hidden" />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src="/landing/screens/slack-dark.webp" alt="" aria-hidden className="pp-shot__img hidden dark:block" />
            </Panel>
          </Tile>
          <Tile title="From the keyboard" line="Work the queue without touching the mouse.">
            <Panel tone="stone" className="pp-shot pp-keys">
              {KEYS.map(([k, label]) => (
                <span key={k} className="pp-keys__row">
                  <kbd className="pp-key">{k}</kbd>
                  <span className="text-[14px] text-ink-secondary">{label}</span>
                </span>
              ))}
            </Panel>
          </Tile>
        </div>
      </Section>
    </>
  );
}

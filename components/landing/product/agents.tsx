import { getAgentStats, getModelChange, getUser, listAgents, listVendors } from "@/lib/data";
import { formatCount, formatLongDate, formatMoney, formatPercent, plural } from "@/lib/format";
import { Panel } from "../motion/panel";
import { AppWindow, Section, VendorMark } from "./kit";

/** Every vendor the connect wizard offers, with how many of the workspace's agents run on it today. */
function VendorWall() {
  const agents = listAgents();
  return (
    <ul className="pp-vendors">
      {listVendors().map((v) => {
        const n = agents.filter((a) => a.vendorId === v.id).length;
        return (
          <li key={v.id} className="pp-vendors__tile">
            <VendorMark id={v.id} name={v.name} />
            <span className="pp-vendors__state" data-on={n > 0 || undefined}>
              {n > 0 ? `${plural(n, "agent")} connected` : "Ready to connect"}
            </span>
          </li>
        );
      })}
    </ul>
  );
}

/** The workspace's agents as the app lists them: vendor, owner, model, volume and how much each decides alone. */
function Roster() {
  const vendors = listVendors();
  return (
    <Panel tone="mist" className="pp-stage pp-stage--wide">
      <AppWindow title="Agents" meta="Last 30 days" className="pp-stage__window pp-stage__window--wide">
        <table className="pp-table">
          <thead>
            <tr>
              <th>Agent</th>
              <th>Vendor</th>
              <th>Owner</th>
              <th>Model</th>
              <th className="text-right">Actions</th>
              <th className="text-right">Decided by policy</th>
            </tr>
          </thead>
          <tbody>
            {listAgents().map((a) => {
              const s = getAgentStats(a.id, 30);
              return (
                <tr key={a.id}>
                  <td className="font-medium text-ink">{a.name}</td>
                  <td>{vendors.find((v) => v.id === a.vendorId)?.name}</td>
                  <td>{getUser(a.ownerId)?.name}</td>
                  <td className="font-mono text-[12px]">{a.modelVersion}</td>
                  <td className="text-right tabular">{formatCount(s.actions)}</td>
                  <td className="text-right tabular">{formatPercent(s.byPolicy / s.actions)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </AppWindow>
    </Panel>
  );
}

/** The support agent's model change: what moved, what Warg tightened, and when it let go again. */
function ModelChange() {
  const m = getModelChange("agt_support")!;
  const steps = [
    { when: formatLongDate(m.at), what: `Decagon moved the support agent from model ${m.from} to ${m.to}.` },
    { when: "The same minute", what: `Warg tightened its refund limit from ${formatMoney(m.normal)} to ${formatMoney(m.tightened)}, so more refunds went to a person.` },
    { when: formatLongDate(m.recoveredAt!), what: `After ${m.cleanNeeded} clean decisions on the new model, the limit went back to ${formatMoney(m.normal)}.` },
  ];
  return (
    <ol className="pp-story">
      {steps.map((s, i) => (
        <li key={s.what} className="pp-story__step">
          <span className="pp-story__n tabular">{i + 1}</span>
          <span className="block text-[14px] text-ink-tertiary">{s.when}</span>
          <span className="mt-1 block text-[17px] leading-6 text-ink">{s.what}</span>
        </li>
      ))}
    </ol>
  );
}

export function AgentsSections() {
  return (
    <>
      <Section id="vendors" title="Every vendor, one record." sub="Warg sits between your agents and the systems they act on, whoever built them.">
        <VendorWall />
      </Section>
      <Section id="roster" title="Side by side." sub="Each agent with its vendor, owner and model, and how much of its work runs without a person.">
        <Roster />
      </Section>
      <Section id="model" title="A new model starts on a short leash." sub="When a vendor changes an agent's model, Warg treats it as new until the record says otherwise.">
        <ModelChange />
      </Section>
    </>
  );
}

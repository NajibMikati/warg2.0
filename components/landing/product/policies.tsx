import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function PoliciesSections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "impact", title: "See it before you publish.", line: "What a change would have done to the last 30 days.", doc: "policies/impact" },
          { id: "outcomes", title: "Four ways to decide.", line: "Approve, send to a person, approve a safer version, or block.", doc: "policies/steps" },
          { id: "templates", title: "Start from a template.", line: "Policies Warg already runs, ready to change.", href: "/templates", link: "Browse templates" },
          { id: "warnings", title: "Rules that make sense.", line: "Warg flags a step that can never run, before you publish.", doc: "policies/steps" },
        ]}
      />
      <Section id="versions" title="Every version kept." sub="Who changed a rule, when, and what it said before.">
        <Shot wide src="/policies/pol_refunds" tour="versions" person="priya" tone="sage" label="Every version of Refunds over limit in Warg, with who published each and what changed." />
      </Section>
      <Section id="list" title="See what each rule does." sub="Decided alone, sent to people, or stopped.">
        <Shot wide src="/policies" tour="policiesList" person="jonah" tone="stone" label="Warg's policies list: each policy's version, share decided automatically, sent to people and blocked, filtered by kind." />
      </Section>
    </>
  );
}

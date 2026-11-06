import { Section, Shot } from "./kit";

export function ApprovalsSections() {
  return (
    <>
      <Section id="decide" title="Only the people you choose." sub="Each refund goes to the first person allowed to approve it.">
        <Shot wide src="/settings/authority" tour="authority" person="jonah" tone="stone" label="Warg's approval authority settings: the most each person can approve, and Maya Chen's limit raised and saved." />
      </Section>
      <Section id="learn" title="Limits that learn." sub="When people keep approving the same refund, Warg suggests a higher limit.">
        <Shot wide src="/agents/agt_support" tour="approvals" person="maya" tone="sage" label="The support agent in Warg: a suggested refund limit, its evidence, and the limit raised." />
      </Section>
    </>
  );
}

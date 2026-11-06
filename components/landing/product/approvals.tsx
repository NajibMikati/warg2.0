import { Section, Shot } from "./kit";
import { MiniGrid } from "./minis";

export function ApprovalsSections() {
  return (
    <>
      <MiniGrid
        cards={[
          { id: "timeout", title: "Silence never approves.", line: "Nobody answers in time: it moves up, then it is rejected.", doc: "approvals" },
          { id: "undo", title: "Ten seconds to take it back.", line: "Then the decision is final, and on the record.", doc: "approvals" },
          { id: "slack", title: "Decide from Slack.", line: "The whole case in the message. The decision lands on the record.", doc: "notifications-and-slack" },
          { id: "delegate", title: "Away? Hand it over.", line: "Your approvals go to someone you choose, until you are back.", doc: "approvals/delegation" },
        ]}
      />
      <Section id="decide" title="Only the people you choose." sub="Each refund goes to the first person allowed to approve it.">
        <Shot wide src="/settings/authority" tour="authority" person="jonah" tone="stone" label="Warg's approval authority settings: the most each person can approve, and Maya Chen's limit raised and saved." />
      </Section>
      <Section id="learn" title="Limits that learn." sub="When people keep approving the same refund, Warg suggests a higher limit.">
        <Shot wide src="/agents/agt_support" tour="approvals" person="maya" tone="sage" label="The support agent in Warg: a suggested refund limit, its evidence, and the limit raised." />
      </Section>
    </>
  );
}

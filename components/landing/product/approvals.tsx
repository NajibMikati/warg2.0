import { MiniGrid } from "./minis";

export function ApprovalsSections() {
  return (
    <MiniGrid
      cards={[
        { id: "routed", title: "The right person, by amount.", line: "Each refund goes to the first person allowed to approve it.", doc: "approval-authority" },
        { id: "timeout", title: "Silence never approves.", line: "Nobody answers in time: it moves up the chain, then it is rejected.", doc: "approvals" },
      ]}
    />
  );
}

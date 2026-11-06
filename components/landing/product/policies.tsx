import { MiniGrid } from "./minis";

export function PoliciesSections() {
  return (
    <MiniGrid
      cards={[
        { id: "impact", title: "See it before you publish.", line: "What a change would have done to the last 30 days, before it goes live.", doc: "policies/impact" },
        { id: "versions", title: "Every version, kept.", line: "Who changed a rule, when, and what it said before.", doc: "policies/versions" },
      ]}
    />
  );
}

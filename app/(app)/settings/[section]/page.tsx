import { SettingsView } from "@/components/settings/settings-view";

const sections = ["profile", "notifications", "delegation", "general", "team", "integrations", "controls", "health", "authority", "activity"];

export function generateStaticParams() {
  return sections.map((section) => ({ section }));
}

export const metadata = { title: "Settings" };

export default async function Page({ params }: { params: Promise<{ section: string }> }) {
  const { section } = await params;
  return <SettingsView section={section} />;
}

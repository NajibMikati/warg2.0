import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { Onboarding } from "@/components/auth/onboarding";
import { SESSION_COOKIE } from "@/server/api/auth";
import { setupState } from "@/server/api/session-routes";

export const metadata = { title: "Set up your workspace" };

export default async function Page() {
  const token = (await cookies()).get(SESSION_COOKIE)?.value;
  const setup = token ? await setupState(token) : null;
  if (setup && !setup.needsSetup) redirect("/approvals");
  return <Onboarding real={setup ?? undefined} />;
}

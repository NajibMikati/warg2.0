import { RealAuthForm } from "@/components/auth/real-auth";
import { SignUpForm } from "@/components/auth/sign-up";
import { signInConfigured } from "@/server/api/session-routes";

export const metadata = { title: "Create your account", robots: { index: false, follow: false } };

/** Real sign-up once WorkOS is set up on this deployment; until then, the demo's form. */
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return signInConfigured() ? <RealAuthForm intent="signup" error={error} /> : <SignUpForm />;
}

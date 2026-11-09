import { SignInForm } from "@/components/auth/forms";
import { RealAuthForm } from "@/components/auth/real-auth";
import { signInConfigured } from "@/server/api/session-routes";

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

/** Real sign-in once WorkOS is set up on this deployment; until then, the demo's form. */
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string }> }) {
  const { error } = await searchParams;
  return signInConfigured() ? <RealAuthForm intent="signin" error={error} /> : <SignInForm />;
}

import Link from "next/link";
import { redirect } from "next/navigation";
import { AuthTitle } from "@/components/auth/showcase";
import { SignInForm } from "@/components/auth/forms";
import { Button } from "@/components/ui";
import { signInConfigured } from "@/server/api/session-routes";

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

const PROBLEMS: Record<string, string> = {
  no_workspace: "There is no Warg workspace for this email yet. Ask your workspace's owner to add you.",
  ambiguous: "This email belongs to more than one workspace. Contact us and we will sort it out.",
  unverified: "Verify your email address first, then sign in again.",
  failed: "That sign-in did not complete. Try again.",
  unavailable: "Sign-in is not available right now. Try again in a moment.",
};

/** With WorkOS set up, signing in happens there, and this page only says what went wrong. Without it, it is the demo's form. */
export default async function Page({ searchParams }: { searchParams: Promise<{ error?: string; signed_out?: string }> }) {
  const { error, signed_out } = await searchParams;
  if (!signInConfigured() && error !== "unavailable") return <SignInForm />;
  if (!error && !signed_out) redirect("/auth/login");
  return (
    <>
      <AuthTitle>{signed_out ? "You are signed out" : "Sign in to Warg"}</AuthTitle>
      {error && <p className="text-body text-ink-secondary">{PROBLEMS[error] ?? PROBLEMS.failed}</p>}
      <Button asChild variant="primary" size="lg" block className="mt-5">
        <a href="/auth/login">Sign in</a>
      </Button>
      <p className="mt-5 text-body text-ink-secondary">
        Need a workspace? <Link href="/contact" className="focus-ring rounded-tiny text-ink underline decoration-1 underline-offset-3">Talk to us</Link>
      </p>
    </>
  );
}

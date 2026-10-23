import { SignInForm } from "@/components/auth/forms";

export const metadata = { title: "Sign in", robots: { index: false, follow: false } };

export default function Page() {
  return <SignInForm />;
}

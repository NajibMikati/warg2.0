import { SignUpForm } from "@/components/auth/sign-up";

export const metadata = { title: "Create your account", robots: { index: false, follow: false } };

export default function Page() {
  return <SignUpForm />;
}

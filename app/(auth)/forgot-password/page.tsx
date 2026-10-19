import { ForgotForm } from "@/components/auth/forms";

export const metadata = { title: "Reset your password" };

export default async function Page({ searchParams }: { searchParams: Promise<{ email?: string }> }) {
  const { email } = await searchParams;
  return <ForgotForm initialEmail={email ?? ""} />;
}

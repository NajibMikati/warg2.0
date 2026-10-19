import { VerifyForm } from "@/components/auth/forms";

export const metadata = { title: "Check your email" };

export default async function Page({ searchParams }: { searchParams: Promise<{ next?: string; email?: string }> }) {
  const { next, email } = await searchParams;
  return <VerifyForm next={next} email={email} />;
}

import { CustomerPage } from "@/components/customers/customer-page";
import { getCustomer, listCustomers } from "@/lib/data";

/** The 50 most recent customers are prerendered. Everyone else renders on first visit. */
export function generateStaticParams() {
  return listCustomers()
    .slice(0, 50)
    .map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getCustomer(id)?.name ?? "Customer" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerPage id={id} />;
}

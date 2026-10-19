import { CustomerPage } from "@/components/customers/customer-page";
import { getCustomer, listCustomers } from "@/lib/data";

export function generateStaticParams() {
  return listCustomers().map((c) => ({ id: c.id }));
}

export async function generateMetadata({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return { title: getCustomer(id)?.name ?? "Customer" };
}

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerPage id={id} />;
}

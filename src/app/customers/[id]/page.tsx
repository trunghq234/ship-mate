import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { getCustomerById } from "@/actions/customers";
import { getCustomerPrices, getCustomerPriceLogs } from "@/actions/customer-prices";
import { getProducts } from "@/actions/products";
import { CustomerDetailClient } from "@/components/customers/customer-detail-client";

export const dynamic = "force-dynamic";

type Props = {
  params: Promise<{ id: string }>;
};

export default async function CustomerDetailPage({ params }: Props) {
  const { id } = await params;
  const customer = await getCustomerById(id);
  if (!customer) notFound();

  const [prices, logs, productsResult] = await Promise.all([
    getCustomerPrices(id),
    getCustomerPriceLogs(id),
    getProducts(),
  ]);
  const allProducts = productsResult.data;

  return (
    <div className="space-y-6">
      <div>
        <Link
          href="/customers"
          className="inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground mb-2"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          Khách hàng
        </Link>
        <h2 className="text-2xl font-bold tracking-tight">{customer.name}</h2>
        <p className="text-muted-foreground">
          {customer.phone && <span>{customer.phone}</span>}
          {customer.phone && customer.address && <span> &mdash; </span>}
          {customer.address && <span>{customer.address}</span>}
        </p>
      </div>
      <CustomerDetailClient
        customer={customer}
        initialPrices={prices}
        initialLogs={logs}
        allProducts={allProducts}
      />
    </div>
  );
}

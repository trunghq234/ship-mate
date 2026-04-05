import { getAllCustomerPrices } from "@/actions/customer-prices";
import { getCustomers } from "@/actions/customers";
import { PricingTable } from "@/components/pricing/pricing-table";

export const dynamic = "force-dynamic";

export default async function PricingPage() {
  const [prices, customers] = await Promise.all([
    getAllCustomerPrices(),
    getCustomers(),
  ]);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Quản lý giá riêng</h2>
        <p className="text-muted-foreground">
          Tổng hợp giá riêng theo khách hàng — sản phẩm
        </p>
      </div>
      <PricingTable
        initialPrices={prices}
        customers={customers.map((c) => ({ id: c.id, name: c.name }))}
      />
    </div>
  );
}

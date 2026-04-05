import { getCustomers } from "@/actions/customers";
import { CustomerTable } from "@/components/customers/customer-table";

export const dynamic = "force-dynamic";

export default async function CustomersPage() {
  const customers = await getCustomers();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Khách hàng</h2>
        <p className="text-muted-foreground">
          Quản lý danh sách khách hàng
        </p>
      </div>
      <CustomerTable initialCustomers={customers} />
    </div>
  );
}

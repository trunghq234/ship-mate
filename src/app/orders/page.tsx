import Link from "next/link";
import { getOrders } from "@/actions/orders";
import { Button } from "@/components/ui/button";
import { Plus } from "lucide-react";
import { OrderTable } from "@/components/orders/order-table";

export const dynamic = "force-dynamic";

export default async function OrdersPage() {
  const result = await getOrders();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Đơn hàng</h2>
          <p className="text-muted-foreground">Lịch sử phiếu giao hàng</p>
        </div>
        <Link href="/orders/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Tạo đơn hàng
          </Button>
        </Link>
      </div>
      <OrderTable
        initialOrders={result.data}
        initialTotal={result.total}
        initialTotalPages={result.totalPages}
      />
    </div>
  );
}

import { notFound } from "next/navigation";
import Link from "next/link";
import { getOrderById } from "@/actions/orders";
import { getCustomerById } from "@/actions/customers";
import { Button } from "@/components/ui/button";
import { ArrowLeft } from "lucide-react";
import { OrderForm, type InitialOrderData } from "@/components/orders/order-form";
import { formatOrderNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function EditOrderPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderById(id);

  if (!order) {
    notFound();
  }

  const customer = await getCustomerById(order.customerId);

  const initialData: InitialOrderData = {
    id: order.id,
    customerId: order.customerId,
    customerVatRate: customer?.vatRate ?? order.vatRate,
    note: order.note ?? "",
    items: order.items.map((item) => ({
      sku: item.sku,
      productName: item.productName,
      unit: item.unit,
      quantity: item.quantity,
      unitPrice: item.unitPrice,
    })),
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-4">
        <Link href={`/orders/${id}`}>
          <Button variant="ghost" size="icon">
            <ArrowLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h2 className="text-2xl font-bold tracking-tight">
            Sửa đơn hàng {formatOrderNumber(order.orderNumber)}
          </h2>
          <p className="text-muted-foreground">
            Chỉnh sửa sản phẩm, số lượng hoặc khách hàng. Tồn kho sẽ được tính lại tự động.
          </p>
        </div>
      </div>
      <OrderForm initialData={initialData} />
    </div>
  );
}

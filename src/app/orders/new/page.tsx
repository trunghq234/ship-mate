import { getOrderById } from "@/actions/orders";
import { getCustomerById } from "@/actions/customers";
import { OrderForm, type InitialOrderData } from "@/components/orders/order-form";

export const dynamic = "force-dynamic";

export default async function NewOrderPage({
  searchParams,
}: {
  searchParams: Promise<{ from?: string }>;
}) {
  const { from } = await searchParams;

  let initialData: InitialOrderData | undefined;

  if (from) {
    const sourceOrder = await getOrderById(from);
    if (sourceOrder) {
      const customer = await getCustomerById(sourceOrder.customerId);
      initialData = {
        // no id → create mode (not edit)
        customerId: sourceOrder.customerId,
        customerVatRate: customer?.vatRate ?? sourceOrder.vatRate,
        note: "",
        items: sourceOrder.items.map((item) => ({
          sku: item.sku,
          productName: item.productName,
          unit: item.unit,
          quantity: item.quantity,
          unitPrice: item.unitPrice,
        })),
      };
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">
          {from ? "Tạo đơn hàng tương tự" : "Tạo đơn hàng mới"}
        </h2>
        <p className="text-muted-foreground">
          Nhập SKU hoặc bấm 🔍 để chọn sản phẩm.{" "}
          <span className="text-xs">
            Phím tắt: <kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">Enter</kbd> trong SKU = tìm,{" "}
            <kbd className="px-1 py-0.5 bg-muted rounded text-[10px]">Enter</kbd> trong SL = thêm dòng
          </span>
        </p>
      </div>
      <OrderForm initialData={initialData} />
    </div>
  );
}

import { notFound } from "next/navigation";
import Link from "next/link";
import { getOrderById } from "@/actions/orders";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { ArrowLeft } from "lucide-react";
import { formatVND, formatOrderNumber } from "@/lib/format";
import { OrderActions } from "@/components/orders/order-actions";

export const dynamic = "force-dynamic";

export default async function OrderDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const order = await getOrderById(id);

  if (!order) {
    notFound();
  }

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-4">
          <Link href="/orders">
            <Button variant="ghost" size="icon">
              <ArrowLeft className="h-4 w-4" />
            </Button>
          </Link>
          <div>
            <h2 className="text-2xl font-bold tracking-tight">
              {formatOrderNumber(order.orderNumber)} — Chi tiết đơn hàng
            </h2>
            <p className="text-muted-foreground">
              {new Date(order.orderDate).toLocaleDateString("vi-VN")}
            </p>
          </div>
        </div>
        <OrderActions orderId={id} />
      </div>

      {/* Customer Info */}
      <div className="rounded-md border p-4 space-y-1">
        <h3 className="font-semibold">Khách hàng</h3>
        <p>
          <Link href={`/customers/${order.customerId}`} className="hover:underline">
            {order.customerName}
          </Link>
        </p>
        {order.customerPhone && (
          <p className="text-sm text-muted-foreground">SĐT: {order.customerPhone}</p>
        )}
        {order.customerAddress && (
          <p className="text-sm text-muted-foreground">Địa chỉ: {order.customerAddress}</p>
        )}
        {order.note && (
          <p className="text-sm text-muted-foreground">Ghi chú: {order.note}</p>
        )}
      </div>

      {/* Order Items */}
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[50px]">STT</TableHead>
              <TableHead className="w-[140px]">Mã hàng</TableHead>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className="w-[80px]">ĐVT</TableHead>
              <TableHead className="w-[80px] text-right">SL</TableHead>
              <TableHead className="w-[120px] text-right">Đơn giá</TableHead>
              <TableHead className="w-[130px] text-right">Thành tiền</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {order.items.map((item, idx) => (
              <TableRow key={item.id}>
                <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                <TableCell className="font-mono text-sm">{item.sku}</TableCell>
                <TableCell>{item.productName}</TableCell>
                <TableCell>{item.unit}</TableCell>
                <TableCell className="text-right">{item.quantity}</TableCell>
                <TableCell className="text-right">{formatVND(item.unitPrice)}</TableCell>
                <TableCell className="text-right font-medium">{formatVND(item.amount)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      {/* Totals */}
      <div className="flex justify-end">
        <div className="text-right space-y-1 min-w-[250px]">
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">Tổng tiền hàng:</span>
            <span>{formatVND(order.subtotal)}</span>
          </div>
          <div className="flex justify-between text-sm">
            <span className="text-muted-foreground">VAT {order.vatRate}%:</span>
            <span>{formatVND(order.vatAmount)}</span>
          </div>
          <div className="flex justify-between text-lg font-bold border-t pt-1">
            <span>Thành tiền:</span>
            <span>{formatVND(order.total)} VND</span>
          </div>
        </div>
      </div>
    </div>
  );
}

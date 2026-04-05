"use client";

import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Download, Trash2, Pencil, Copy, FileText } from "lucide-react";
import { deleteOrder, getOrderById } from "@/actions/orders";
import { downloadOrderPDF } from "@/lib/export-pdf";
import { toast } from "sonner";

type Props = {
  orderId: string;
};

export function OrderActions({ orderId }: Props) {
  const router = useRouter();

  const handleExportExcel = () => {
    window.open(`/api/orders/${orderId}/export`, "_blank");
  };

  const handleExportPDF = async () => {
    const order = await getOrderById(orderId);
    if (!order) {
      toast.error("Không tìm thấy đơn hàng");
      return;
    }
    downloadOrderPDF({
      orderNumber: order.orderNumber,
      customerName: order.customerName,
      customerAddress: order.customerAddress,
      orderDate: order.orderDate,
      vatRate: order.vatRate,
      subtotal: order.subtotal,
      vatAmount: order.vatAmount,
      total: order.total,
      items: order.items,
    });
    toast.success("Đã tải PDF");
  };

  const handleDelete = async () => {
    if (!confirm("Xoá đơn hàng này? Tồn kho sẽ được hoàn lại.")) return;

    const result = await deleteOrder(orderId);
    if (result.success) {
      toast.success("Đã xoá đơn hàng");
      router.push("/orders");
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="flex flex-wrap gap-2">
      <Button variant="outline" onClick={() => router.push(`/orders/${orderId}/edit`)}>
        <Pencil className="h-4 w-4 mr-2" />
        Sửa đơn
      </Button>
      <Button variant="outline" onClick={() => router.push(`/orders/new?from=${orderId}`)}>
        <Copy className="h-4 w-4 mr-2" />
        Tạo đơn tương tự
      </Button>
      <Button variant="outline" onClick={handleExportExcel}>
        <Download className="h-4 w-4 mr-2" />
        Excel
      </Button>
      <Button variant="outline" onClick={handleExportPDF}>
        <FileText className="h-4 w-4 mr-2" />
        PDF
      </Button>
      <Button variant="destructive" onClick={handleDelete}>
        <Trash2 className="h-4 w-4 mr-2" />
        Xoá đơn
      </Button>
    </div>
  );
}

"use client";

import { useState, useTransition, useCallback, useRef } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Eye, Download, Trash2, Plus, FileDown } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Pagination } from "@/components/ui/pagination";
import { deleteOrder, getOrders, type OrderFilters } from "@/actions/orders";
import { formatVND, formatOrderNumber } from "@/lib/format";
import { OrderFiltersBar } from "./order-filters";
import { toast } from "sonner";

type Order = {
  id: string;
  orderNumber: number;
  customerName: string;
  orderDate: Date;
  vatRate: number;
  total: number;
};

type Props = {
  initialOrders: Order[];
  initialTotal: number;
  initialTotalPages: number;
};

export function OrderTable({ initialOrders, initialTotal, initialTotalPages }: Props) {
  const router = useRouter();
  const [orders, setOrders] = useState(initialOrders);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [page, setPage] = useState(1);
  const [filters, setFilters] = useState<OrderFilters>({});
  const [isPending, startTransition] = useTransition();
  const debounceRef = useRef<NodeJS.Timeout>(undefined);

  const fetchOrders = useCallback((f: OrderFilters, p: number) => {
    startTransition(async () => {
      const result = await getOrders(f, p);
      setOrders(result.data);
      setTotal(result.total);
      setTotalPages(result.totalPages);
      setPage(result.page);
    });
  }, []);

  const handleFiltersChange = useCallback(
    (newFilters: OrderFilters) => {
      setFilters(newFilters);
      if (debounceRef.current) clearTimeout(debounceRef.current);
      debounceRef.current = setTimeout(() => {
        setPage(1);
        fetchOrders(newFilters, 1);
      }, 300);
    },
    [fetchOrders]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      setPage(newPage);
      fetchOrders(filters, newPage);
    },
    [filters, fetchOrders]
  );

  const handleDelete = async (id: string, customerName: string) => {
    if (!confirm(`Xoá đơn hàng của "${customerName}"? Tồn kho sẽ được hoàn lại.`)) return;

    const prev = orders;
    setOrders((o) => o.filter((item) => item.id !== id));
    toast("Đang xoá đơn hàng...");

    const result = await deleteOrder(id);
    if (result.success) {
      toast.success("Đã xoá đơn hàng");
      setTotal((t) => t - 1);
    } else {
      setOrders(prev);
      toast.error(result.error || "Lỗi, đã hoàn tác");
    }
  };

  const [selected, setSelected] = useState<Set<string>>(new Set());

  const toggleSelect = (id: string) => {
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  };

  const toggleAll = () => {
    if (selected.size === orders.length) {
      setSelected(new Set());
    } else {
      setSelected(new Set(orders.map((o) => o.id)));
    }
  };

  const handleBatchExport = async () => {
    if (selected.size === 0) return;
    toast("Đang tạo file Excel...");
    const res = await fetch("/api/orders/batch-export", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ orderIds: Array.from(selected) }),
    });
    if (!res.ok) {
      toast.error("Lỗi xuất file");
      return;
    }
    const blob = await res.blob();
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `phieu-giao-hang-${selected.size}-don.xlsx`;
    a.click();
    URL.revokeObjectURL(url);
    toast.success(`Đã xuất ${selected.size} đơn hàng`);
    setSelected(new Set());
  };

  const totalRevenue = orders.reduce((sum, o) => sum + o.total, 0);
  const hasFilters = Object.values(filters).some((v) => v != null && v !== "");

  return (
    <div className="space-y-4">
      <OrderFiltersBar filters={filters} onChange={handleFiltersChange} />

      <div className="flex items-center justify-between">
        <p className="text-sm text-muted-foreground">
          {total} đơn hàng
          {totalRevenue > 0 && `, tổng ${formatVND(totalRevenue)}`}
          {isPending && " — đang tải..."}
        </p>
        {selected.size > 0 && (
          <Button variant="outline" size="sm" onClick={handleBatchExport}>
            <FileDown className="h-4 w-4 mr-2" />
            Xuất {selected.size} đơn
          </Button>
        )}
      </div>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">
                <input
                  type="checkbox"
                  checked={orders.length > 0 && selected.size === orders.length}
                  onChange={toggleAll}
                  className="rounded border-input"
                />
              </TableHead>
              <TableHead className="w-[100px]">Mã đơn</TableHead>
              <TableHead>Khách hàng</TableHead>
              <TableHead className="w-[120px]">Ngày tạo</TableHead>
              <TableHead className="w-[70px]">VAT</TableHead>
              <TableHead className="w-[130px] text-right">Tổng tiền</TableHead>
              <TableHead className="w-[120px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {orders.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center py-12">
                  <div className="space-y-3">
                    <p className="text-muted-foreground">
                      {hasFilters
                        ? "Không tìm thấy đơn hàng phù hợp"
                        : "Chưa có đơn hàng nào"}
                    </p>
                    {!hasFilters && (
                      <Link href="/orders/new">
                        <Button size="sm">
                          <Plus className="h-4 w-4 mr-2" />
                          Tạo đơn hàng đầu tiên
                        </Button>
                      </Link>
                    )}
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              orders.map((order) => (
                <TableRow
                  key={order.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/orders/${order.id}`)}
                >
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <input
                      type="checkbox"
                      checked={selected.has(order.id)}
                      onChange={() => toggleSelect(order.id)}
                      className="rounded border-input"
                    />
                  </TableCell>
                  <TableCell className="font-mono text-sm">{formatOrderNumber(order.orderNumber)}</TableCell>
                  <TableCell className="font-medium">{order.customerName}</TableCell>
                  <TableCell>
                    {new Date(order.orderDate).toLocaleDateString("vi-VN")}
                  </TableCell>
                  <TableCell>
                    <Badge variant={order.vatRate > 0 ? "secondary" : "outline"} className="text-xs">
                      {order.vatRate}%
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right font-medium">
                    {formatVND(order.total)}
                  </TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1">
                      <Link href={`/orders/${order.id}`}>
                        <Button variant="ghost" size="icon" className="h-8 w-8" title="Xem chi tiết">
                          <Eye className="h-3.5 w-3.5" />
                        </Button>
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8"
                        title="Xuất Excel"
                        onClick={() => window.open(`/api/orders/${order.id}/export`, "_blank")}
                      >
                        <Download className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-destructive"
                        title="Xóa đơn"
                        onClick={() => handleDelete(order.id, order.customerName)}
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))
            )}
          </TableBody>
        </Table>
      </div>

      <Pagination page={page} totalPages={totalPages} onPageChange={handlePageChange} />
    </div>
  );
}

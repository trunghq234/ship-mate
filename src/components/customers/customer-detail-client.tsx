"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { Plus, Trash2, History, Pencil, Settings } from "lucide-react";
import { CurrencyInput } from "@/components/ui/currency-input";
import { CustomerForm } from "./customer-form";
import {
  upsertCustomerPrice,
  deleteCustomerPrice,
  getCustomerPrices,
  getCustomerPriceLogs,
} from "@/actions/customer-prices";
import { formatVND } from "@/lib/format";
import { toast } from "sonner";

type CustomerPrice = {
  id: string;
  customerId: string;
  productId: string;
  price: number;
  productSku: string;
  productName: string;
  productUnit: string;
  productPrice: number;
  updatedAt: Date;
};

type PriceLog = {
  id: string;
  productId: string;
  productSku: string;
  productName: string;
  action: string;
  oldPrice: number | null;
  newPrice: number | null;
  createdAt: Date;
};

type Product = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  price: number;
};

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  vatRate: number;
};

type Props = {
  customer: Customer;
  initialPrices: CustomerPrice[];
  initialLogs: PriceLog[];
  allProducts: Product[];
};

export function CustomerDetailClient({
  customer,
  initialPrices,
  initialLogs,
  allProducts,
}: Props) {
  const router = useRouter();
  const [prices, setPrices] = useState(initialPrices);
  const [logs, setLogs] = useState(initialLogs);
  const [showAdd, setShowAdd] = useState(false);
  const [showEditCustomer, setShowEditCustomer] = useState(false);
  const [editingPrice, setEditingPrice] = useState<CustomerPrice | null>(null);
  const [showLogs, setShowLogs] = useState(false);
  const [isPending, startTransition] = useTransition();

  // Add/edit form state
  const [selectedProductId, setSelectedProductId] = useState("");
  const [priceValue, setPriceValue] = useState("");

  const refreshData = () => {
    startTransition(async () => {
      const [newPrices, newLogs] = await Promise.all([
        getCustomerPrices(customer.id),
        getCustomerPriceLogs(customer.id),
      ]);
      setPrices(newPrices);
      setLogs(newLogs);
    });
  };

  const handleSave = async () => {
    const productId = editingPrice ? editingPrice.productId : selectedProductId;
    if (!productId) {
      toast.error("Vui lòng chọn sản phẩm");
      return;
    }
    const price = Number(priceValue);
    if (isNaN(price) || price < 0) {
      toast.error("Giá không hợp lệ");
      return;
    }

    const result = await upsertCustomerPrice({
      customerId: customer.id,
      productId,
      price,
    });

    if (result.success) {
      toast.success(editingPrice ? "Đã cập nhật giá" : "Đã thêm giá riêng");
      setShowAdd(false);
      setEditingPrice(null);
      setSelectedProductId("");
      setPriceValue("");
      refreshData();
    } else {
      toast.error(result.error);
    }
  };

  const handleDelete = async (cp: CustomerPrice) => {
    if (!confirm(`Xóa giá riêng cho "${cp.productName}"? Sẽ dùng lại giá gốc.`)) return;
    const result = await deleteCustomerPrice(customer.id, cp.productId);
    if (result.success) {
      toast.success("Đã xóa giá riêng");
      refreshData();
    } else {
      toast.error(result.error);
    }
  };

  const openEdit = (cp: CustomerPrice) => {
    setEditingPrice(cp);
    setPriceValue(String(cp.price));
  };

  const openAdd = () => {
    setShowAdd(true);
    setSelectedProductId("");
    setPriceValue("");
  };

  // Products not yet assigned a custom price
  const assignedProductIds = new Set(prices.map((p) => p.productId));
  const availableProducts = allProducts.filter((p) => !assignedProductIds.has(p.id));

  return (
    <div className="space-y-6">
      {/* Info bar */}
      <div className="flex items-center gap-4">
        <Badge variant="outline">VAT: {customer.vatRate}%</Badge>
        <span className="text-sm text-muted-foreground">
          {prices.length} giá riêng
        </span>
        <Button variant="outline" size="sm" onClick={() => setShowEditCustomer(true)}>
          <Settings className="h-4 w-4 mr-2" />
          Sửa thông tin
        </Button>
      </div>

      {/* Prices Table */}
      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <h3 className="text-lg font-semibold">Bảng giá riêng</h3>
          <div className="flex gap-2">
            <Button variant="outline" size="sm" onClick={() => setShowLogs(true)}>
              <History className="h-4 w-4 mr-2" />
              Lịch sử
            </Button>
            <Button size="sm" onClick={openAdd}>
              <Plus className="h-4 w-4 mr-2" />
              Thêm giá
            </Button>
          </div>
        </div>

        <div className="rounded-md border overflow-x-auto">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Tên sản phẩm</TableHead>
                <TableHead>ĐVT</TableHead>
                <TableHead className="text-right">Giá gốc</TableHead>
                <TableHead className="text-right">Giá riêng</TableHead>
                <TableHead className="text-right">Chênh lệch</TableHead>
                <TableHead className="w-[80px]" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {prices.length === 0 ? (
                <TableRow>
                  <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                    Chưa có giá riêng — đang dùng giá gốc cho tất cả sản phẩm
                  </TableCell>
                </TableRow>
              ) : (
                prices.map((cp) => {
                  const diff = cp.price - cp.productPrice;
                  return (
                    <TableRow key={cp.id}>
                      <TableCell className="font-mono text-sm">{cp.productSku}</TableCell>
                      <TableCell>{cp.productName}</TableCell>
                      <TableCell>{cp.productUnit}</TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {formatVND(cp.productPrice)}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {formatVND(cp.price)}
                      </TableCell>
                      <TableCell className="text-right">
                        <span className={diff > 0 ? "text-red-500" : diff < 0 ? "text-green-600" : "text-muted-foreground"}>
                          {diff > 0 ? "+" : ""}{formatVND(diff)}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="flex gap-1">
                          <Button variant="ghost" size="icon" className="h-8 w-8" onClick={() => openEdit(cp)}>
                            <Pencil className="h-3.5 w-3.5" />
                          </Button>
                          <Button variant="ghost" size="icon" className="h-8 w-8 text-destructive" onClick={() => handleDelete(cp)}>
                            <Trash2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  );
                })
              )}
            </TableBody>
          </Table>
        </div>
      </div>

      {isPending && (
        <p className="text-sm text-muted-foreground text-center">Đang tải...</p>
      )}

      {/* Add Price Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm giá riêng</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div className="space-y-2">
              <label className="text-sm font-medium">Sản phẩm</label>
              <select
                value={selectedProductId}
                onChange={(e) => {
                  setSelectedProductId(e.target.value);
                  const p = allProducts.find((x) => x.id === e.target.value);
                  if (p) setPriceValue(String(p.price));
                }}
                className="flex h-10 w-full rounded-md border border-input bg-transparent px-3 py-1 text-sm shadow-sm focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-ring"
              >
                <option value="">Chọn sản phẩm...</option>
                {availableProducts.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.sku} — {p.name} (giá gốc: {formatVND(p.price)})
                  </option>
                ))}
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-sm font-medium">Giá riêng (VND)</label>
              <CurrencyInput
                value={Number(priceValue) || 0}
                onChange={(v) => setPriceValue(String(v))}
                placeholder="Nhập giá..."
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setShowAdd(false)}>Hủy</Button>
              <Button onClick={handleSave}>Lưu</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Price Dialog */}
      <Dialog open={!!editingPrice} onOpenChange={(open) => !open && setEditingPrice(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Sửa giá: {editingPrice?.productSku} — {editingPrice?.productName}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Giá gốc: {editingPrice ? formatVND(editingPrice.productPrice) : "—"}
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">Giá riêng (VND)</label>
              <CurrencyInput
                value={Number(priceValue) || 0}
                onChange={(v) => setPriceValue(String(v))}
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingPrice(null)}>Hủy</Button>
              <Button onClick={handleSave}>Cập nhật</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>

      {/* Edit Customer Dialog */}
      <Dialog open={showEditCustomer} onOpenChange={setShowEditCustomer}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sửa thông tin khách hàng</DialogTitle>
          </DialogHeader>
          <CustomerForm
            customer={customer}
            onSuccess={() => {
              setShowEditCustomer(false);
              router.refresh();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Price Logs Dialog */}
      <Dialog open={showLogs} onOpenChange={setShowLogs}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Lịch sử thay đổi giá</DialogTitle>
          </DialogHeader>
          <div className="max-h-96 overflow-y-auto">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Thời gian</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead>Thao tác</TableHead>
                  <TableHead className="text-right">Giá cũ</TableHead>
                  <TableHead className="text-right">Giá mới</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {logs.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                      Chưa có lịch sử thay đổi
                    </TableCell>
                  </TableRow>
                ) : (
                  logs.map((log) => (
                    <TableRow key={log.id}>
                      <TableCell className="text-sm">
                        {log.createdAt.toLocaleDateString("vi-VN")}{" "}
                        {log.createdAt.toLocaleTimeString("vi-VN", { hour: "2-digit", minute: "2-digit" })}
                      </TableCell>
                      <TableCell>
                        <span className="font-mono text-xs">{log.productSku}</span>{" "}
                        {log.productName}
                      </TableCell>
                      <TableCell>
                        <Badge variant={log.action === "create" ? "default" : log.action === "delete" ? "destructive" : "secondary"}>
                          {log.action === "create" ? "Tạo" : log.action === "update" ? "Sửa" : "Xóa"}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-right text-muted-foreground">
                        {log.oldPrice != null ? formatVND(log.oldPrice) : "—"}
                      </TableCell>
                      <TableCell className="text-right font-medium">
                        {log.newPrice != null ? formatVND(log.newPrice) : "—"}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

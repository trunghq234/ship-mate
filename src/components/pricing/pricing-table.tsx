"use client";

import { useState, useTransition, useCallback } from "react";
import { useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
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
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import { Search, Pencil, Trash2, X, ChevronsUpDown } from "lucide-react";
import {
  getAllCustomerPrices,
  upsertCustomerPrice,
  deleteCustomerPrice,
} from "@/actions/customer-prices";
import { CurrencyInput } from "@/components/ui/currency-input";
import { formatVND } from "@/lib/format";
import { toast } from "sonner";
import Link from "next/link";

type PriceRow = {
  id: string;
  customerId: string;
  customerName: string;
  productId: string;
  productSku: string;
  productName: string;
  productUnit: string;
  productPrice: number;
  price: number;
  updatedAt: Date;
};

type CustomerOption = {
  id: string;
  name: string;
};

type Props = {
  initialPrices: PriceRow[];
  customers: CustomerOption[];
};

export function PricingTable({ initialPrices, customers }: Props) {
  const router = useRouter();
  const [prices, setPrices] = useState(initialPrices);
  const [search, setSearch] = useState("");
  const [filterCustomerId, setFilterCustomerId] = useState("");
  const [editingRow, setEditingRow] = useState<PriceRow | null>(null);
  const [editPrice, setEditPrice] = useState("");
  const [highlightId, setHighlightId] = useState<string | null>(null);
  const [showCustomerPicker, setShowCustomerPicker] = useState(false);
  const [isPending, startTransition] = useTransition();

  const selectedCustomerName = filterCustomerId
    ? customers.find((c) => c.id === filterCustomerId)?.name ?? ""
    : "";

  const refreshPrices = useCallback(
    (params?: { search?: string; customerId?: string }) => {
      const s = params?.search ?? search;
      const c = params?.customerId ?? filterCustomerId;
      startTransition(async () => {
        const data = await getAllCustomerPrices({
          search: s || undefined,
          customerId: c || undefined,
        });
        setPrices(data);
      });
    },
    [search, filterCustomerId]
  );

  const handleSearch = useCallback(
    (value: string) => {
      setSearch(value);
      const timeout = setTimeout(() => refreshPrices({ search: value }), 300);
      return () => clearTimeout(timeout);
    },
    [refreshPrices]
  );

  const handleCustomerFilter = useCallback(
    (value: string) => {
      setFilterCustomerId(value);
      refreshPrices({ customerId: value });
    },
    [refreshPrices]
  );

  const clearFilters = useCallback(() => {
    setSearch("");
    setFilterCustomerId("");
    refreshPrices({ search: "", customerId: "" });
  }, [refreshPrices]);

  const hasFilters = search || filterCustomerId;

  const handleEdit = async () => {
    if (!editingRow) return;
    const price = Number(editPrice);
    if (isNaN(price) || price < 0) {
      toast.error("Giá không hợp lệ");
      return;
    }

    const result = await upsertCustomerPrice({
      customerId: editingRow.customerId,
      productId: editingRow.productId,
      price,
    });

    if (result.success) {
      toast.success("Đã cập nhật giá");
      const rowId = editingRow.id;
      setEditingRow(null);
      refreshPrices();
      setHighlightId(rowId);
      setTimeout(() => setHighlightId(null), 2000);
    } else {
      toast.error(result.error);
    }
  };

  const handleDelete = async (row: PriceRow) => {
    if (!confirm(`Xóa giá riêng "${row.productName}" cho "${row.customerName}"?`))
      return;

    const result = await deleteCustomerPrice(row.customerId, row.productId);
    if (result.success) {
      toast.success("Đã xóa giá riêng");
      refreshPrices();
    } else {
      toast.error(result.error);
    }
  };

  return (
    <div className="space-y-4">
      {/* Filters */}
      <div className="flex flex-col sm:flex-row sm:items-center gap-3">
        <div className="relative flex-1 sm:max-w-xs">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm SKU, tên SP..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          variant="outline"
          onClick={() => setShowCustomerPicker(true)}
          className="justify-between font-normal sm:min-w-[220px]"
        >
          {selectedCustomerName || "Tất cả khách hàng"}
          <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
        </Button>

        <Dialog open={showCustomerPicker} onOpenChange={setShowCustomerPicker}>
          <DialogContent className="p-0 sm:max-w-sm">
            <DialogHeader className="px-4 pt-4">
              <DialogTitle>Lọc theo khách hàng</DialogTitle>
            </DialogHeader>
            <Command>
              <CommandInput placeholder="Tìm khách hàng..." />
              <CommandList>
                <CommandEmpty>Không tìm thấy</CommandEmpty>
                <CommandGroup>
                  <CommandItem
                    value="__all__"
                    onSelect={() => {
                      handleCustomerFilter("");
                      setShowCustomerPicker(false);
                    }}
                  >
                    Tất cả khách hàng
                  </CommandItem>
                  {customers.map((c) => (
                    <CommandItem
                      key={c.id}
                      value={c.name}
                      onSelect={() => {
                        handleCustomerFilter(c.id);
                        setShowCustomerPicker(false);
                      }}
                    >
                      {c.name}
                    </CommandItem>
                  ))}
                </CommandGroup>
              </CommandList>
            </Command>
          </DialogContent>
        </Dialog>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearFilters}>
            <X className="h-4 w-4 mr-1" />
            Xóa bộ lọc
          </Button>
        )}
      </div>

      {/* Count */}
      <p className="text-sm text-muted-foreground">
        Hiển thị {prices.length} giá riêng
        {isPending && " — đang tải..."}
      </p>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Khách hàng</TableHead>
              <TableHead className="hidden sm:table-cell">SKU</TableHead>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className="hidden md:table-cell">ĐVT</TableHead>
              <TableHead className="text-right hidden sm:table-cell">Giá gốc</TableHead>
              <TableHead className="text-right">Giá riêng</TableHead>
              <TableHead className="text-right hidden lg:table-cell">Chênh lệch</TableHead>
              <TableHead className="w-[80px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {prices.length === 0 ? (
              <TableRow>
                <TableCell colSpan={8} className="text-center py-8">
                  {hasFilters ? (
                    <span className="text-muted-foreground">Không tìm thấy kết quả</span>
                  ) : (
                    <div className="space-y-2">
                      <p className="text-muted-foreground">Chưa có giá riêng nào</p>
                      <p className="text-xs text-muted-foreground">
                        Vào trang{" "}
                        <Link href="/customers" className="underline hover:text-foreground">
                          khách hàng
                        </Link>
                        {" "}→ chọn khách → thêm giá riêng
                      </p>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ) : (
              prices.map((row) => {
                const diff = row.price - row.productPrice;
                return (
                  <TableRow
                    key={row.id}
                    className={`cursor-pointer ${highlightId === row.id ? "bg-primary/5 transition-colors duration-1000" : ""}`}
                    onClick={() => router.push(`/customers/${row.customerId}`)}
                  >
                    <TableCell>
                      <Link
                        href={`/customers/${row.customerId}`}
                        className="font-medium hover:underline text-primary"
                      >
                        {row.customerName}
                      </Link>
                      <div className="text-xs text-muted-foreground sm:hidden mt-1">{row.productSku}</div>
                    </TableCell>
                    <TableCell className="font-mono text-sm hidden sm:table-cell">{row.productSku}</TableCell>
                    <TableCell>{row.productName}</TableCell>
                    <TableCell className="hidden md:table-cell">{row.productUnit}</TableCell>
                    <TableCell className="text-right text-muted-foreground hidden sm:table-cell">
                      {formatVND(row.productPrice)}
                    </TableCell>
                    <TableCell className="text-right font-medium">
                      {formatVND(row.price)}
                    </TableCell>
                    <TableCell className="text-right hidden lg:table-cell">
                      <span
                        className={
                          diff > 0
                            ? "text-red-500"
                            : diff < 0
                              ? "text-green-600"
                              : "text-muted-foreground"
                        }
                      >
                        {diff > 0 ? "+" : ""}
                        {formatVND(diff)}
                      </span>
                    </TableCell>
                    <TableCell onClick={(e) => e.stopPropagation()}>
                      <div className="flex gap-1 justify-end">
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                          title="Sửa giá"
                          onClick={() => {
                            setEditingRow(row);
                            setEditPrice(String(row.price));
                          }}
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </Button>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="h-8 w-8 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
                          title="Xóa giá riêng"
                          onClick={() => handleDelete(row)}
                        >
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

      {/* Edit Dialog */}
      <Dialog open={!!editingRow} onOpenChange={(open) => !open && setEditingRow(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>
              Sửa giá: {editingRow?.customerName} — {editingRow?.productSku}
            </DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-muted-foreground">
              Sản phẩm: {editingRow?.productName} | Giá gốc:{" "}
              {editingRow ? formatVND(editingRow.productPrice) : "—"}
            </p>
            <div className="space-y-2">
              <label className="text-sm font-medium">Giá riêng (VND)</label>
              <CurrencyInput
                value={Number(editPrice) || 0}
                onChange={(v) => setEditPrice(String(v))}
                autoFocus
              />
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="outline" onClick={() => setEditingRow(null)}>
                Hủy
              </Button>
              <Button onClick={handleEdit}>Cập nhật</Button>
            </div>
          </div>
        </DialogContent>
      </Dialog>
    </div>
  );
}

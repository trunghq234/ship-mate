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
import { Plus, Pencil, Trash2, Search, DollarSign } from "lucide-react";
import Link from "next/link";
import { getCustomers, deleteCustomer } from "@/actions/customers";
import { CustomerForm } from "./customer-form";
import { toast } from "sonner";

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  vatRate: number;
  createdAt: Date;
  updatedAt: Date;
};

type Props = {
  initialCustomers: Customer[];
};

export function CustomerTable({ initialCustomers }: Props) {
  const router = useRouter();
  const [customers, setCustomers] = useState(initialCustomers);
  const [search, setSearch] = useState("");
  const [editCustomer, setEditCustomer] = useState<Customer | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [isPending, startTransition] = useTransition();

  const refreshCustomers = useCallback(
    (searchTerm?: string) => {
      startTransition(async () => {
        const data = await getCustomers(searchTerm ?? search);
        setCustomers(data);
      });
    },
    [search]
  );

  const handleSearch = useCallback(
    (value: string) => {
      setSearch(value);
      const timeout = setTimeout(() => refreshCustomers(value), 300);
      return () => clearTimeout(timeout);
    },
    [refreshCustomers]
  );

  const handleDelete = useCallback(
    async (id: string, name: string) => {
      if (!confirm(`Xoá khách hàng "${name}"?`)) return;

      // Optimistic: remove row immediately
      const prev = customers;
      setCustomers((c) => c.filter((item) => item.id !== id));
      toast("Đang xoá khách hàng...");

      const result = await deleteCustomer(id);
      if (result.success) {
        toast.success("Đã xoá khách hàng");
      } else {
        // Rollback
        setCustomers(prev);
        toast.error(result.error || "Lỗi, đã hoàn tác");
      }
    },
    [customers]
  );

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between gap-4">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm tên hoặc SĐT..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <Button onClick={() => setShowAdd(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Thêm khách hàng
        </Button>
      </div>

      <p className="text-sm text-muted-foreground">
        {customers.length} khách hàng{search ? ` (tìm: "${search}")` : ""}
      </p>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Tên khách hàng</TableHead>
              <TableHead className="w-[150px] hidden sm:table-cell">SĐT</TableHead>
              <TableHead className="hidden md:table-cell">Địa chỉ</TableHead>
              <TableHead className="w-[80px]">VAT</TableHead>
              <TableHead className="w-[120px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {customers.length === 0 ? (
              <TableRow>
                <TableCell colSpan={5} className="text-center text-muted-foreground py-8">
                  {search ? "Không tìm thấy khách hàng" : "Chưa có khách hàng nào"}
                </TableCell>
              </TableRow>
            ) : (
              customers.map((c) => (
                <TableRow
                  key={c.id}
                  className="cursor-pointer"
                  onClick={() => router.push(`/customers/${c.id}`)}
                >
                  <TableCell>
                    <Link href={`/customers/${c.id}`} className="font-medium hover:underline text-primary">
                      {c.name}
                    </Link>
                    <div className="text-xs text-muted-foreground sm:hidden mt-1">SĐT: {c.phone || "—"}</div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{c.phone || "—"}</TableCell>
                  <TableCell className="text-muted-foreground hidden md:table-cell">{c.address || "—"}</TableCell>
                  <TableCell>{c.vatRate}%</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1 justify-end">
                      <Link
                        href={`/customers/${c.id}`}
                        className="inline-flex items-center justify-center h-8 w-8 rounded-md text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Bảng giá riêng"
                      >
                        <DollarSign className="h-3.5 w-3.5" />
                      </Link>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Sửa"
                        onClick={() => setEditCustomer(c)}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
                        title="Xóa"
                        onClick={() => handleDelete(c.id, c.name)}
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

      {isPending && (
        <p className="text-sm text-muted-foreground text-center">Đang tải...</p>
      )}

      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm khách hàng mới</DialogTitle>
          </DialogHeader>
          <CustomerForm
            onSuccess={() => {
              setShowAdd(false);
              refreshCustomers();
            }}
          />
        </DialogContent>
      </Dialog>

      <Dialog open={!!editCustomer} onOpenChange={(open) => !open && setEditCustomer(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sửa khách hàng</DialogTitle>
          </DialogHeader>
          {editCustomer && (
            <CustomerForm
              customer={editCustomer}
              onSuccess={() => {
                setEditCustomer(null);
                refreshCustomers();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

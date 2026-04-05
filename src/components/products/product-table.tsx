"use client";

import { useState, useTransition, useCallback } from "react";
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
import { Plus, Pencil, Trash2, Upload, Search } from "lucide-react";
import { Pagination } from "@/components/ui/pagination";
import { getProducts, deleteProduct } from "@/actions/products";
import { ProductForm } from "./product-form";
import { ProductImport } from "./product-import";
import { formatVND } from "@/lib/format";
import { toast } from "sonner";

type Product = {
  id: string;
  sku: string;
  productCode: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
  createdAt: Date;
  updatedAt: Date;
};

type Props = {
  initialProducts: Product[];
  initialTotal: number;
  initialTotalPages: number;
};

export function ProductTable({ initialProducts, initialTotal, initialTotalPages }: Props) {
  const [products, setProducts] = useState(initialProducts);
  const [total, setTotal] = useState(initialTotal);
  const [totalPages, setTotalPages] = useState(initialTotalPages);
  const [page, setPage] = useState(1);
  const [search, setSearch] = useState("");
  const [editProduct, setEditProduct] = useState<Product | null>(null);
  const [showAdd, setShowAdd] = useState(false);
  const [showImport, setShowImport] = useState(false);
  const [isPending, startTransition] = useTransition();

  const fetchProducts = useCallback(
    (searchTerm: string, p: number) => {
      startTransition(async () => {
        const result = await getProducts(searchTerm, p);
        setProducts(result.data);
        setTotal(result.total);
        setTotalPages(result.totalPages);
        setPage(result.page);
      });
    },
    []
  );

  const refreshProducts = useCallback(
    (searchTerm?: string) => {
      fetchProducts(searchTerm ?? search, page);
    },
    [search, page, fetchProducts]
  );

  const handleSearch = useCallback(
    (value: string) => {
      setSearch(value);
      const timeout = setTimeout(() => {
        setPage(1);
        fetchProducts(value, 1);
      }, 300);
      return () => clearTimeout(timeout);
    },
    [fetchProducts]
  );

  const handlePageChange = useCallback(
    (newPage: number) => {
      setPage(newPage);
      fetchProducts(search, newPage);
    },
    [search, fetchProducts]
  );

  const handleDelete = useCallback(
    async (id: string, name: string) => {
      if (!confirm(`Xoá sản phẩm "${name}"?`)) return;

      const prev = products;
      setProducts((p) => p.filter((item) => item.id !== id));
      toast("Đang xoá sản phẩm...");

      const result = await deleteProduct(id);
      if (result.success) {
        toast.success("Đã xoá sản phẩm");
        setTotal((t) => t - 1);
      } else {
        setProducts(prev);
        toast.error(result.error || "Lỗi, đã hoàn tác");
      }
    },
    [products]
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm SKU hoặc tên sản phẩm..."
            value={search}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-9"
          />
        </div>
        <div className="flex gap-2">
          <Button variant="outline" onClick={() => setShowImport(true)}>
            <Upload className="h-4 w-4 mr-2" />
            Import Excel
          </Button>
          <Button onClick={() => setShowAdd(true)}>
            <Plus className="h-4 w-4 mr-2" />
            Thêm sản phẩm
          </Button>
        </div>
      </div>

      <p className="text-sm text-muted-foreground">
        {total} sản phẩm
        {(() => {
          const outOfStock = products.filter((p) => p.stock <= 0).length;
          return outOfStock > 0 ? `, ${outOfStock} hết hàng` : "";
        })()}
        {isPending && " — đang tải..."}
      </p>

      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[140px] hidden sm:table-cell">SKU</TableHead>
              <TableHead className="w-[100px] hidden md:table-cell">Mã SP</TableHead>
              <TableHead>Sản phẩm</TableHead>
              <TableHead className="w-[80px] hidden sm:table-cell">ĐVT</TableHead>
              <TableHead className="w-[120px] text-right">Đơn giá</TableHead>
              <TableHead className="w-[80px] text-right hidden lg:table-cell">Tồn kho</TableHead>
              <TableHead className="w-[80px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {products.length === 0 ? (
              <TableRow>
                <TableCell colSpan={7} className="text-center text-muted-foreground py-8">
                  {search ? "Không tìm thấy sản phẩm" : "Chưa có sản phẩm nào"}
                </TableCell>
              </TableRow>
            ) : (
              products.map((p) => (
                <TableRow
                  key={p.id}
                  className="cursor-pointer"
                  onClick={() => setEditProduct(p)}
                >
                  <TableCell className="font-mono text-sm hidden sm:table-cell">{p.sku}</TableCell>
                  <TableCell className="hidden md:table-cell">{p.productCode}</TableCell>
                  <TableCell>
                    <div className="font-medium">{p.name}</div>
                    <div className="text-xs text-muted-foreground sm:hidden mt-1">SKU: {p.sku} • Tồn: {p.stock}</div>
                  </TableCell>
                  <TableCell className="hidden sm:table-cell">{p.unit}</TableCell>
                  <TableCell className="text-right whitespace-nowrap">{formatVND(p.price)}</TableCell>
                  <TableCell className={`text-right hidden lg:table-cell ${p.stock <= 0 ? "text-destructive font-medium" : ""}`}>{p.stock}</TableCell>
                  <TableCell onClick={(e) => e.stopPropagation()}>
                    <div className="flex gap-1 justify-end">
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:text-primary hover:bg-primary/10 transition-colors"
                        title="Sửa"
                        onClick={(e) => {
                          e.stopPropagation();
                          setEditProduct(p);
                        }}
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </Button>
                      <Button
                        variant="ghost"
                        size="icon"
                        className="h-8 w-8 text-muted-foreground hover:bg-destructive hover:text-destructive-foreground transition-colors"
                        title="Xóa"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleDelete(p.id, p.name);
                        }}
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

      {/* Import Dialog */}
      <Dialog open={showImport} onOpenChange={setShowImport}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Import sản phẩm từ Excel</DialogTitle>
          </DialogHeader>
          <ProductImport
            onSuccess={() => {
              setShowImport(false);
              refreshProducts();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Add Dialog */}
      <Dialog open={showAdd} onOpenChange={setShowAdd}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Thêm sản phẩm mới</DialogTitle>
          </DialogHeader>
          <ProductForm
            onSuccess={() => {
              setShowAdd(false);
              refreshProducts();
            }}
          />
        </DialogContent>
      </Dialog>

      {/* Edit Dialog */}
      <Dialog open={!!editProduct} onOpenChange={(open) => !open && setEditProduct(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Sửa sản phẩm</DialogTitle>
          </DialogHeader>
          {editProduct && (
            <ProductForm
              product={editProduct}
              onSuccess={() => {
                setEditProduct(null);
                refreshProducts();
              }}
            />
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}

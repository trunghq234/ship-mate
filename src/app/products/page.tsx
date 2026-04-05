import { getProducts } from "@/actions/products";
import { ProductTable } from "@/components/products/product-table";

export const dynamic = "force-dynamic";

export default async function ProductsPage() {
  const { data, total, totalPages } = await getProducts();

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-2xl font-bold tracking-tight">Sản phẩm</h2>
        <p className="text-muted-foreground">
          Quản lý danh sách sản phẩm, tồn kho và giá bán
        </p>
      </div>
      <ProductTable initialProducts={data} initialTotal={total} initialTotalPages={totalPages} />
    </div>
  );
}

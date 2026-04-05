"use client";

import { useActionState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { createProduct, updateProduct } from "@/actions/products";
import { toast } from "sonner";

type Product = {
  id: string;
  sku: string;
  productCode: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
};

type Props = {
  product?: Product | null;
  onSuccess: () => void;
};

type FormState = { success: boolean; error?: string } | null;

async function handleSubmit(
  product: Product | null | undefined,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const data = {
    sku: formData.get("sku") as string,
    productCode: formData.get("productCode") as string,
    name: formData.get("name") as string,
    unit: formData.get("unit") as string,
    price: Number(formData.get("price")),
    stock: Number(formData.get("stock")),
  };

  if (product) {
    return updateProduct(product.id, data);
  }
  return createProduct(data);
}

export function ProductForm({ product, onSuccess }: Props) {
  const submitWithProduct = handleSubmit.bind(null, product);
  const [state, formAction, isPending] = useActionState(submitWithProduct, null);
  const formRef = useRef<HTMLFormElement>(null);

  useEffect(() => {
    if (state?.success) {
      toast.success(product ? "Cập nhật thành công" : "Thêm thành công");
      onSuccess();
    } else if (state?.error) {
      toast.error(state.error);
    }
  }, [state, product, onSuccess]);

  return (
    <form ref={formRef} action={formAction} className="space-y-4">
      <div className="grid grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label htmlFor="sku">SKU <span className="text-destructive">*</span></Label>
          <Input
            id="sku"
            name="sku"
            defaultValue={product?.sku ?? ""}
            required
            autoFocus
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="productCode">Mã sản phẩm <span className="text-destructive">*</span></Label>
          <Input
            id="productCode"
            name="productCode"
            defaultValue={product?.productCode ?? ""}
            required
          />
        </div>
      </div>
      <div className="space-y-2">
        <Label htmlFor="name">Tên sản phẩm <span className="text-destructive">*</span></Label>
        <Input
          id="name"
          name="name"
          defaultValue={product?.name ?? ""}
          required
        />
      </div>
      <div className="grid grid-cols-3 gap-4">
        <div className="space-y-2">
          <Label htmlFor="unit">Đơn vị tính <span className="text-destructive">*</span></Label>
          <Input
            id="unit"
            name="unit"
            defaultValue={product?.unit ?? ""}
            required
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="price">Đơn giá (VND)</Label>
          <Input
            id="price"
            name="price"
            type="number"
            min={0}
            defaultValue={product?.price ?? 0}
            className="no-spinner"
          />
        </div>
        <div className="space-y-2">
          <Label htmlFor="stock">Tồn kho</Label>
          <Input
            id="stock"
            name="stock"
            type="number"
            min={0}
            defaultValue={product?.stock ?? 0}
          />
        </div>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Đang lưu..." : product ? "Cập nhật" : "Thêm mới"}
        </Button>
      </div>
    </form>
  );
}

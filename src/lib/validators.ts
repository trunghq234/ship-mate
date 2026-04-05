import { z } from "zod/v4";

export const productSchema = z.object({
  sku: z.string().min(1, "SKU không được trống"),
  productCode: z.string().min(1, "Mã sản phẩm không được trống"),
  name: z.string().min(1, "Tên sản phẩm không được trống"),
  unit: z.string().min(1, "Đơn vị tính không được trống"),
  price: z.coerce.number().int().min(0, "Đơn giá phải >= 0"),
  stock: z.coerce.number().int().min(0, "Tồn kho phải >= 0"),
});

export type ProductFormData = z.infer<typeof productSchema>;

export const customerSchema = z.object({
  name: z.string().min(1, "Tên khách hàng không được trống"),
  phone: z.string().optional(),
  address: z.string().optional(),
  vatRate: z.coerce.number().int().min(0).max(100).default(0),
});

export type CustomerFormData = z.infer<typeof customerSchema>;

export const customerPriceSchema = z.object({
  customerId: z.string().min(1, "Vui lòng chọn khách hàng"),
  productId: z.string().min(1, "Vui lòng chọn sản phẩm"),
  price: z.coerce.number().int().min(0, "Giá phải >= 0"),
});

export type CustomerPriceFormData = z.infer<typeof customerPriceSchema>;

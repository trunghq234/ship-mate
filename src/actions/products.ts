"use server";

import { db } from "@/db";
import { products } from "@/db/schema";
import { productSchema, type ProductFormData } from "@/lib/validators";
import { eq, ilike, or, desc, count, sql } from "drizzle-orm";
import { revalidatePath } from "next/cache";

const DEFAULT_PAGE_SIZE = 20;

export async function getProducts(search?: string, page?: number, limit?: number) {
  const pageSize = limit ?? DEFAULT_PAGE_SIZE;
  const currentPage = page ?? 1;
  const offset = (currentPage - 1) * pageSize;

  const whereClause = search?.trim()
    ? or(ilike(products.sku, `%${search.trim()}%`), ilike(products.name, `%${search.trim()}%`))
    : undefined;

  const [data, [{ total }]] = await Promise.all([
    db
      .select()
      .from(products)
      .where(whereClause)
      .orderBy(desc(products.createdAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ total: count() })
      .from(products)
      .where(whereClause),
  ]);

  return {
    data,
    total,
    totalPages: Math.ceil(total / pageSize),
    page: currentPage,
  };
}

export async function getProductBySku(sku: string) {
  const rows = await db
    .select()
    .from(products)
    .where(eq(products.sku, sku))
    .limit(1);
  return rows[0] ?? null;
}

export async function createProduct(data: ProductFormData) {
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    await db.insert(products).values(parsed.data);
    revalidatePath("/products");
    return { success: true };
  } catch (e: unknown) {
    if (e instanceof Error && e.message.includes("unique")) {
      return { success: false, error: "SKU đã tồn tại" };
    }
    return { success: false, error: "Lỗi tạo sản phẩm" };
  }
}

export async function updateProduct(id: string, data: ProductFormData) {
  const parsed = productSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    await db
      .update(products)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(products.id, id));
    revalidatePath("/products");
    return { success: true };
  } catch (e: unknown) {
    if (e instanceof Error && e.message.includes("unique")) {
      return { success: false, error: "SKU đã tồn tại" };
    }
    return { success: false, error: "Lỗi cập nhật sản phẩm" };
  }
}

export async function deleteProduct(id: string) {
  try {
    await db.delete(products).where(eq(products.id, id));
    revalidatePath("/products");
    return { success: true };
  } catch {
    return { success: false, error: "Lỗi xoá sản phẩm" };
  }
}

export async function importProducts(rows: ProductFormData[]) {
  const errors: { row: number; message: string }[] = [];
  let inserted = 0;

  for (let i = 0; i < rows.length; i++) {
    const parsed = productSchema.safeParse(rows[i]);
    if (!parsed.success) {
      errors.push({ row: i + 1, message: parsed.error.issues[0].message });
      continue;
    }

    try {
      await db.insert(products).values(parsed.data);
      inserted++;
    } catch (e: unknown) {
      if (e instanceof Error && e.message.includes("unique")) {
        errors.push({ row: i + 1, message: `SKU "${rows[i].sku}" đã tồn tại` });
      } else {
        errors.push({ row: i + 1, message: "Lỗi không xác định" });
      }
    }
  }

  revalidatePath("/products");
  return { inserted, errors };
}

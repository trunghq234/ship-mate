"use server";

import { db } from "@/db";
import {
  customerPrices,
  customerPriceLogs,
  products,
  customers,
} from "@/db/schema";
import { eq, and, desc, ilike, or } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function getCustomerPrices(customerId: string) {
  return db
    .select({
      id: customerPrices.id,
      customerId: customerPrices.customerId,
      productId: customerPrices.productId,
      price: customerPrices.price,
      productSku: products.sku,
      productName: products.name,
      productUnit: products.unit,
      productPrice: products.price,
      updatedAt: customerPrices.updatedAt,
    })
    .from(customerPrices)
    .innerJoin(products, eq(customerPrices.productId, products.id))
    .where(eq(customerPrices.customerId, customerId))
    .orderBy(products.sku);
}

export async function getCustomerPriceBySku(
  customerId: string,
  sku: string
): Promise<number | null> {
  const rows = await db
    .select({ price: customerPrices.price })
    .from(customerPrices)
    .innerJoin(products, eq(customerPrices.productId, products.id))
    .where(and(eq(customerPrices.customerId, customerId), eq(products.sku, sku)))
    .limit(1);
  return rows[0]?.price ?? null;
}

export async function getAllCustomerPrices(params?: {
  search?: string;
  customerId?: string;
}) {
  const { search, customerId: filterCustomerId } = params ?? {};

  const conditions = [];

  if (filterCustomerId) {
    conditions.push(eq(customerPrices.customerId, filterCustomerId));
  }

  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    conditions.push(
      or(
        ilike(customers.name, term),
        ilike(products.name, term),
        ilike(products.sku, term)
      )!
    );
  }

  const query = db
    .select({
      id: customerPrices.id,
      customerId: customerPrices.customerId,
      customerName: customers.name,
      productId: customerPrices.productId,
      productSku: products.sku,
      productName: products.name,
      productUnit: products.unit,
      productPrice: products.price,
      price: customerPrices.price,
      updatedAt: customerPrices.updatedAt,
    })
    .from(customerPrices)
    .innerJoin(products, eq(customerPrices.productId, products.id))
    .innerJoin(customers, eq(customerPrices.customerId, customers.id));

  if (conditions.length > 0) {
    return query.where(and(...conditions)).orderBy(customers.name, products.sku);
  }

  return query.orderBy(customers.name, products.sku);
}

export async function upsertCustomerPrice(data: {
  customerId: string;
  productId: string;
  price: number;
}) {
  if (data.price < 0) {
    return { success: false, error: "Giá phải >= 0" };
  }

  try {
    // Check if exists
    const existing = await db
      .select({ id: customerPrices.id, price: customerPrices.price })
      .from(customerPrices)
      .where(
        and(
          eq(customerPrices.customerId, data.customerId),
          eq(customerPrices.productId, data.productId)
        )
      )
      .limit(1);

    if (existing.length > 0) {
      // Update
      await db
        .update(customerPrices)
        .set({ price: data.price, updatedAt: new Date() })
        .where(eq(customerPrices.id, existing[0].id));

      await db.insert(customerPriceLogs).values({
        customerId: data.customerId,
        productId: data.productId,
        action: "update",
        oldPrice: existing[0].price,
        newPrice: data.price,
      });
    } else {
      // Create
      await db.insert(customerPrices).values({
        customerId: data.customerId,
        productId: data.productId,
        price: data.price,
      });

      await db.insert(customerPriceLogs).values({
        customerId: data.customerId,
        productId: data.productId,
        action: "create",
        oldPrice: null,
        newPrice: data.price,
      });
    }

    revalidatePath("/customers");
    revalidatePath("/pricing");
    return { success: true };
  } catch {
    return { success: false, error: "Lỗi lưu giá riêng" };
  }
}

export async function deleteCustomerPrice(
  customerId: string,
  productId: string
) {
  try {
    const existing = await db
      .select({ price: customerPrices.price })
      .from(customerPrices)
      .where(
        and(
          eq(customerPrices.customerId, customerId),
          eq(customerPrices.productId, productId)
        )
      )
      .limit(1);

    if (existing.length === 0) {
      return { success: false, error: "Giá riêng không tồn tại" };
    }

    await db
      .delete(customerPrices)
      .where(
        and(
          eq(customerPrices.customerId, customerId),
          eq(customerPrices.productId, productId)
        )
      );

    await db.insert(customerPriceLogs).values({
      customerId,
      productId,
      action: "delete",
      oldPrice: existing[0].price,
      newPrice: null,
    });

    revalidatePath("/customers");
    revalidatePath("/pricing");
    return { success: true };
  } catch {
    return { success: false, error: "Lỗi xoá giá riêng" };
  }
}

export async function getCustomerPriceLogs(customerId: string) {
  return db
    .select({
      id: customerPriceLogs.id,
      productId: customerPriceLogs.productId,
      productSku: products.sku,
      productName: products.name,
      action: customerPriceLogs.action,
      oldPrice: customerPriceLogs.oldPrice,
      newPrice: customerPriceLogs.newPrice,
      createdAt: customerPriceLogs.createdAt,
    })
    .from(customerPriceLogs)
    .innerJoin(products, eq(customerPriceLogs.productId, products.id))
    .where(eq(customerPriceLogs.customerId, customerId))
    .orderBy(desc(customerPriceLogs.createdAt));
}

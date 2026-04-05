"use server";

import { db } from "@/db";
import { orders, orderItems, products, customers } from "@/db/schema";
import { eq, desc, sql, and, gte, count } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export type OrderItemInput = {
  sku: string;
  productName: string;
  unit: string;
  quantity: number;
  unitPrice: number;
};

export type CreateOrderInput = {
  customerId: string;
  vatRate: number;
  note?: string;
  items: OrderItemInput[];
};

export async function createOrder(input: CreateOrderInput) {
  if (!input.customerId) {
    return { success: false, error: "Vui lòng chọn khách hàng" };
  }
  if (input.items.length === 0) {
    return { success: false, error: "Vui lòng thêm ít nhất 1 sản phẩm" };
  }

  for (const item of input.items) {
    if (item.quantity <= 0) {
      return { success: false, error: `Số lượng của "${item.productName}" phải > 0` };
    }
  }

  // Check stock availability
  for (const item of input.items) {
    const product = await db
      .select({ stock: products.stock })
      .from(products)
      .where(eq(products.sku, item.sku))
      .limit(1);

    if (product.length === 0) {
      return { success: false, error: `SKU "${item.sku}" không tồn tại` };
    }
    if (product[0].stock < item.quantity) {
      return {
        success: false,
        error: `"${item.productName}" chỉ còn ${product[0].stock} trong kho`,
      };
    }
  }

  // Calculate totals
  const subtotal = input.items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const vatRate = input.vatRate ?? 0;
  const vatAmount = Math.round(subtotal * (vatRate / 100));
  const total = subtotal + vatAmount;

  try {
    // Create order
    const [order] = await db
      .insert(orders)
      .values({
        customerId: input.customerId,
        subtotal,
        vatRate,
        vatAmount,
        total,
        note: input.note || null,
      })
      .returning();

    // Create order items
    await db.insert(orderItems).values(
      input.items.map((item) => ({
        orderId: order.id,
        sku: item.sku,
        productName: item.productName,
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: item.quantity * item.unitPrice,
      }))
    );

    // Deduct stock
    for (const item of input.items) {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} - ${item.quantity}` })
        .where(eq(products.sku, item.sku));
    }

    revalidatePath("/orders");
    revalidatePath("/products");
    return { success: true, orderId: order.id };
  } catch {
    return { success: false, error: "Lỗi tạo đơn hàng" };
  }
}

export type OrderFilters = {
  search?: string;
  customerId?: string;
  dateFrom?: string; // ISO date string
  dateTo?: string;
  minTotal?: number;
  maxTotal?: number;
};

const DEFAULT_ORDER_PAGE_SIZE = 20;

export async function getOrders(filters?: OrderFilters, page?: number, limit?: number) {
  const pageSize = limit ?? DEFAULT_ORDER_PAGE_SIZE;
  const currentPage = page ?? 1;
  const offset = (currentPage - 1) * pageSize;

  const conditions = [];

  if (filters?.search?.trim()) {
    const term = `%${filters.search.trim()}%`;
    conditions.push(
      sql`(${customers.name} ILIKE ${term} OR CAST(${orders.orderNumber} AS TEXT) LIKE ${term})`
    );
  }

  if (filters?.customerId) {
    conditions.push(eq(orders.customerId, filters.customerId));
  }

  if (filters?.dateFrom) {
    conditions.push(gte(orders.orderDate, new Date(filters.dateFrom)));
  }

  if (filters?.dateTo) {
    const endDate = new Date(filters.dateTo);
    endDate.setDate(endDate.getDate() + 1);
    conditions.push(sql`${orders.orderDate} < ${endDate}`);
  }

  if (filters?.minTotal != null && filters.minTotal > 0) {
    conditions.push(sql`${orders.total} >= ${filters.minTotal}`);
  }

  if (filters?.maxTotal != null && filters.maxTotal > 0) {
    conditions.push(sql`${orders.total} <= ${filters.maxTotal}`);
  }

  const whereClause = conditions.length > 0 ? and(...conditions) : undefined;

  const [data, [{ total }]] = await Promise.all([
    db
      .select({
        id: orders.id,
        orderNumber: orders.orderNumber,
        customerId: orders.customerId,
        customerName: customers.name,
        orderDate: orders.orderDate,
        subtotal: orders.subtotal,
        vatRate: orders.vatRate,
        vatAmount: orders.vatAmount,
        total: orders.total,
        note: orders.note,
        createdAt: orders.createdAt,
      })
      .from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(whereClause)
      .orderBy(desc(orders.createdAt))
      .limit(pageSize)
      .offset(offset),
    db
      .select({ total: count() })
      .from(orders)
      .innerJoin(customers, eq(orders.customerId, customers.id))
      .where(whereClause),
  ]);

  return {
    data,
    total,
    totalPages: Math.ceil(total / pageSize),
    page: currentPage,
  };
}

export async function getOrderById(id: string) {
  const [order] = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      customerId: orders.customerId,
      customerName: customers.name,
      customerPhone: customers.phone,
      customerAddress: customers.address,
      orderDate: orders.orderDate,
      subtotal: orders.subtotal,
      vatRate: orders.vatRate,
      vatAmount: orders.vatAmount,
      total: orders.total,
      note: orders.note,
      createdAt: orders.createdAt,
    })
    .from(orders)
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .where(eq(orders.id, id))
    .limit(1);

  if (!order) return null;

  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, id));

  return { ...order, items };
}

export async function updateOrder(id: string, input: CreateOrderInput) {
  if (!input.customerId) {
    return { success: false, error: "Vui lòng chọn khách hàng" };
  }
  if (input.items.length === 0) {
    return { success: false, error: "Vui lòng thêm ít nhất 1 sản phẩm" };
  }

  for (const item of input.items) {
    if (item.quantity <= 0) {
      return { success: false, error: `Số lượng của "${item.productName}" phải > 0` };
    }
  }

  // Get old items to restore stock
  const oldItems = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, id));

  // Check stock availability considering restored stock from old items
  for (const item of input.items) {
    const product = await db
      .select({ stock: products.stock })
      .from(products)
      .where(eq(products.sku, item.sku))
      .limit(1);

    if (product.length === 0) {
      return { success: false, error: `SKU "${item.sku}" không tồn tại` };
    }

    // Available stock = current stock + old quantity for same SKU - new quantity
    const oldQty = oldItems
      .filter((oi) => oi.sku === item.sku)
      .reduce((sum, oi) => sum + oi.quantity, 0);
    const availableStock = product[0].stock + oldQty;

    if (availableStock < item.quantity) {
      return {
        success: false,
        error: `"${item.productName}" chỉ còn ${availableStock} trong kho`,
      };
    }
  }

  // Calculate totals
  const subtotal = input.items.reduce(
    (sum, item) => sum + item.quantity * item.unitPrice,
    0
  );
  const vatRate = input.vatRate ?? 0;
  const vatAmount = Math.round(subtotal * (vatRate / 100));
  const total = subtotal + vatAmount;

  try {
    // 1. Restore stock from old items
    for (const item of oldItems) {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${item.quantity}` })
        .where(eq(products.sku, item.sku));
    }

    // 2. Delete old items
    await db.delete(orderItems).where(eq(orderItems.orderId, id));

    // 3. Update order
    await db
      .update(orders)
      .set({
        customerId: input.customerId,
        subtotal,
        vatRate,
        vatAmount,
        total,
        note: input.note || null,
      })
      .where(eq(orders.id, id));

    // 4. Insert new items
    await db.insert(orderItems).values(
      input.items.map((item) => ({
        orderId: id,
        sku: item.sku,
        productName: item.productName,
        unit: item.unit,
        quantity: item.quantity,
        unitPrice: item.unitPrice,
        amount: item.quantity * item.unitPrice,
      }))
    );

    // 5. Deduct stock for new items
    for (const item of input.items) {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} - ${item.quantity}` })
        .where(eq(products.sku, item.sku));
    }

    revalidatePath("/orders");
    revalidatePath("/products");
    return { success: true, orderId: id };
  } catch {
    return { success: false, error: "Lỗi cập nhật đơn hàng" };
  }
}

export async function deleteOrder(id: string) {
  // Get order items to restore stock
  const items = await db
    .select()
    .from(orderItems)
    .where(eq(orderItems.orderId, id));

  try {
    // Restore stock
    for (const item of items) {
      await db
        .update(products)
        .set({ stock: sql`${products.stock} + ${item.quantity}` })
        .where(eq(products.sku, item.sku));
    }

    // Delete order (cascade deletes order_items)
    await db.delete(orders).where(eq(orders.id, id));

    revalidatePath("/orders");
    revalidatePath("/products");
    return { success: true };
  } catch {
    return { success: false, error: "Lỗi xoá đơn hàng" };
  }
}

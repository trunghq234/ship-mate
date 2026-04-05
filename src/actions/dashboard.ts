"use server";

import { db } from "@/db";
import { orders, orderItems, products, customers } from "@/db/schema";
import { eq, sql, gte, and, desc, lte } from "drizzle-orm";

function startOfDay(date: Date) {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfWeek(date: Date) {
  const d = new Date(date);
  const day = d.getDay();
  const diff = d.getDate() - day + (day === 0 ? -6 : 1); // Monday
  d.setDate(diff);
  d.setHours(0, 0, 0, 0);
  return d;
}

function startOfMonth(date: Date) {
  const d = new Date(date);
  d.setDate(1);
  d.setHours(0, 0, 0, 0);
  return d;
}

export async function getDashboardStats() {
  const now = new Date();
  const todayStart = startOfDay(now);
  const weekStart = startOfWeek(now);
  const monthStart = startOfMonth(now);

  // Orders count & revenue by period
  const [todayStats] = await db
    .select({
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${orders.total}), 0)::int`,
    })
    .from(orders)
    .where(gte(orders.createdAt, todayStart));

  const [weekStats] = await db
    .select({
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${orders.total}), 0)::int`,
    })
    .from(orders)
    .where(gte(orders.createdAt, weekStart));

  const [monthStats] = await db
    .select({
      count: sql<number>`count(*)::int`,
      revenue: sql<number>`coalesce(sum(${orders.total}), 0)::int`,
    })
    .from(orders)
    .where(gte(orders.createdAt, monthStart));

  // Low stock products (stock < 10)
  const lowStockProducts = await db
    .select({
      id: products.id,
      sku: products.sku,
      name: products.name,
      stock: products.stock,
      unit: products.unit,
    })
    .from(products)
    .where(lte(products.stock, 10))
    .orderBy(products.stock)
    .limit(10);

  // Recent orders
  const recentOrders = await db
    .select({
      id: orders.id,
      orderNumber: orders.orderNumber,
      customerName: customers.name,
      orderDate: orders.orderDate,
      total: orders.total,
      vatRate: orders.vatRate,
    })
    .from(orders)
    .innerJoin(customers, eq(orders.customerId, customers.id))
    .orderBy(desc(orders.createdAt))
    .limit(5);

  // Total counts
  const [productCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(products);

  const [customerCount] = await db
    .select({ count: sql<number>`count(*)::int` })
    .from(customers);

  return {
    today: todayStats,
    week: weekStats,
    month: monthStats,
    lowStockProducts,
    recentOrders,
    totalProducts: productCount.count,
    totalCustomers: customerCount.count,
  };
}

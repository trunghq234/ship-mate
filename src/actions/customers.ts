"use server";

import { db } from "@/db";
import { customers } from "@/db/schema";
import { customerSchema, type CustomerFormData } from "@/lib/validators";
import { eq, ilike, or, desc } from "drizzle-orm";
import { revalidatePath } from "next/cache";

export async function getCustomers(search?: string) {
  if (search && search.trim()) {
    const term = `%${search.trim()}%`;
    return db
      .select()
      .from(customers)
      .where(or(ilike(customers.name, term), ilike(customers.phone, term)))
      .orderBy(desc(customers.createdAt));
  }
  return db.select().from(customers).orderBy(desc(customers.createdAt));
}

export async function getCustomerById(id: string) {
  const rows = await db
    .select()
    .from(customers)
    .where(eq(customers.id, id))
    .limit(1);
  return rows[0] ?? null;
}

export async function createCustomer(data: CustomerFormData) {
  const parsed = customerSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    const rows = await db.insert(customers).values(parsed.data).returning();
    revalidatePath("/customers");
    return { success: true, customer: rows[0] };
  } catch {
    return { success: false, error: "Lỗi tạo khách hàng" };
  }
}

export async function updateCustomer(id: string, data: CustomerFormData) {
  const parsed = customerSchema.safeParse(data);
  if (!parsed.success) {
    return { success: false, error: parsed.error.issues[0].message };
  }

  try {
    await db
      .update(customers)
      .set({ ...parsed.data, updatedAt: new Date() })
      .where(eq(customers.id, id));
    revalidatePath("/customers");
    return { success: true };
  } catch {
    return { success: false, error: "Lỗi cập nhật khách hàng" };
  }
}

export async function deleteCustomer(id: string) {
  try {
    await db.delete(customers).where(eq(customers.id, id));
    revalidatePath("/customers");
    return { success: true };
  } catch {
    return { success: false, error: "Lỗi xoá khách hàng" };
  }
}

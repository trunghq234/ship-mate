import "dotenv/config";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { products, customers } from "./schema";

const sql = neon(process.env.DATABASE_URL!);
const db = drizzle(sql);

const mockProducts = [
  { sku: "8938565196178", productCode: "BD-A6-VN", name: "Sổ tay A6 Việt Nam discovery", unit: "cuốn", price: 24000, stock: 200 },
  { sku: "8938565196192", productCode: "BD-A6-AN", name: "Sổ tay A6 anime", unit: "cuốn", price: 24000, stock: 150 },
  { sku: "8938565196161", productCode: "BD-A5-VN", name: "Sổ tay A5 Việt Nam discovery", unit: "cuốn", price: 34000, stock: 100 },
  { sku: "8938565196093", productCode: "BD-BT-VT", name: "Bao thư vintage", unit: "xấp", price: 5500, stock: 300 },
  { sku: "8938565196079", productCode: "BD-ST-DG", name: "Sổ tay dán gáy", unit: "cuốn", price: 18000, stock: 180 },
  { sku: "8938565196086", productCode: "BD-ST-KM", name: "Sổ tay kraft mini", unit: "cuốn", price: 8500, stock: 500 },
  { sku: "8938565196100", productCode: "BD-A5-AN", name: "Sổ tay A5 anime", unit: "cuốn", price: 34000, stock: 120 },
  { sku: "8938565196117", productCode: "BD-A6-FL", name: "Sổ tay A6 hoa lá", unit: "cuốn", price: 24000, stock: 250 },
  { sku: "8938565196124", productCode: "BD-BK-A5", name: "Bookmark A5 handmade", unit: "cái", price: 3500, stock: 400 },
  { sku: "8938565196131", productCode: "BD-ST-B5", name: "Sổ tay B5 trơn", unit: "cuốn", price: 42000, stock: 80 },
  { sku: "8938565196148", productCode: "BD-PB-VT", name: "Postcard bộ vintage", unit: "bộ", price: 15000, stock: 200 },
  { sku: "8938565196155", productCode: "BD-TK-A6", name: "Thiệp kraft A6", unit: "xấp", price: 12000, stock: 350 },
];

const mockCustomers = [
  { name: "NHÃ NAM - sách cũ", phone: "0901234567", address: "Đường sách Nguyễn Văn Bình, TP HCM" },
  { name: "Fahasa Nguyễn Huệ", phone: "0281234567", address: "60-62 Lê Lợi, Q.1, TP HCM" },
  { name: "Phương Nam Book", phone: "0912345678", address: "940 Ba Tháng Hai, Q.11, TP HCM" },
  { name: "Tiki Trading", phone: "1900545482", address: "52 Út Tịch, P.4, Q. Tân Bình, TP HCM" },
  { name: "Chị Lan - Chợ Bến Thành", phone: "0987654321", address: "Sạp 15, Chợ Bến Thành, Q.1" },
  { name: "Anh Minh - Thủ Đức", phone: "0976543210", address: "123 Võ Văn Ngân, Thủ Đức, TP HCM" },
];

async function seed() {
  console.log("Seeding products...");
  for (const p of mockProducts) {
    try {
      await db.insert(products).values(p);
      console.log(`  + ${p.sku} - ${p.name}`);
    } catch (e: unknown) {
      if (e instanceof Error && e.message.includes("unique")) {
        console.log(`  ~ ${p.sku} - already exists, skipped`);
      } else {
        throw e;
      }
    }
  }

  console.log("\nSeeding customers...");
  for (const c of mockCustomers) {
    try {
      await db.insert(customers).values(c);
      console.log(`  + ${c.name}`);
    } catch {
      console.log(`  ~ ${c.name} - skipped`);
    }
  }

  console.log("\nDone!");
}

seed().catch(console.error);

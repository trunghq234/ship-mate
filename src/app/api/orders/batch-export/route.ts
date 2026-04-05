import { NextRequest, NextResponse } from "next/server";
import ExcelJS from "exceljs";
import { getOrderById } from "@/actions/orders";
import { COMPANY } from "@/lib/constants";
import { numberToWordsVN } from "@/lib/number-to-words";

export async function POST(request: NextRequest) {
  const { orderIds } = (await request.json()) as { orderIds: string[] };

  if (!orderIds || orderIds.length === 0) {
    return NextResponse.json({ error: "No orders selected" }, { status: 400 });
  }

  const workbook = new ExcelJS.Workbook();

  for (const orderId of orderIds) {
    const order = await getOrderById(orderId);
    if (!order) continue;

    const sheetName = `DH-${String(order.orderNumber).padStart(3, "0")}`;
    const sheet = workbook.addWorksheet(sheetName.substring(0, 31)); // Excel max 31 chars

    sheet.columns = [
      { width: 6 },
      { width: 18 },
      { width: 30 },
      { width: 10 },
      { width: 10 },
      { width: 14 },
      { width: 16 },
    ];

    const boldFont: Partial<ExcelJS.Font> = { bold: true, size: 11 };
    const normalFont: Partial<ExcelJS.Font> = { size: 11 };
    const titleFont: Partial<ExcelJS.Font> = { bold: true, size: 16 };
    const borderThin: Partial<ExcelJS.Borders> = {
      top: { style: "thin" },
      left: { style: "thin" },
      bottom: { style: "thin" },
      right: { style: "thin" },
    };
    const rightAlign: Partial<ExcelJS.Alignment> = { horizontal: "right", vertical: "middle" };
    const centerAlign: Partial<ExcelJS.Alignment> = { horizontal: "center", vertical: "middle" };

    const r1 = sheet.addRow([COMPANY.name]);
    r1.font = boldFont;
    sheet.mergeCells(`A1:G1`);

    const r2 = sheet.addRow([`Địa chỉ: ${COMPANY.address}`]);
    r2.font = normalFont;
    sheet.mergeCells(`A2:G2`);

    const r3 = sheet.addRow([`SĐT: ${COMPANY.phone}`]);
    r3.font = normalFont;
    sheet.mergeCells(`A3:G3`);

    const r4 = sheet.addRow(["PHIẾU GIAO HÀNG"]);
    r4.font = titleFont;
    r4.alignment = centerAlign;
    sheet.mergeCells(`A4:G4`);
    r4.height = 30;

    const r5 = sheet.addRow([`Khách hàng: ${order.customerName}`]);
    r5.font = normalFont;
    sheet.mergeCells(`A5:G5`);

    const r6 = sheet.addRow([`Địa chỉ: ${order.customerAddress || ""}`]);
    r6.font = normalFont;
    sheet.mergeCells(`A6:G6`);

    sheet.addRow([]);
    sheet.addRow([]);

    const headerRow = sheet.addRow(["STT", "Mã hàng", "Sản phẩm", "Đơn vị", "Số lượng", "Đơn giá", "Thành tiền"]);
    headerRow.font = boldFont;
    headerRow.alignment = centerAlign;
    headerRow.eachCell((cell) => {
      cell.border = borderThin;
      cell.fill = { type: "pattern", pattern: "solid", fgColor: { argb: "FFE0E0E0" } };
    });

    order.items.forEach((item, idx) => {
      const row = sheet.addRow([idx + 1, item.sku, item.productName, item.unit, item.quantity, item.unitPrice, item.amount]);
      row.font = normalFont;
      row.getCell(1).alignment = centerAlign;
      row.getCell(5).alignment = rightAlign;
      row.getCell(6).alignment = rightAlign;
      row.getCell(6).numFmt = "#,##0";
      row.getCell(7).alignment = rightAlign;
      row.getCell(7).numFmt = "#,##0";
      row.eachCell((cell) => { cell.border = borderThin; });
    });

    const subtotalRow = sheet.addRow(["", "", "", "", "", "Tổng", order.subtotal]);
    subtotalRow.font = boldFont;
    subtotalRow.getCell(6).alignment = rightAlign;
    subtotalRow.getCell(7).alignment = rightAlign;
    subtotalRow.getCell(7).numFmt = "#,##0";
    subtotalRow.getCell(6).border = borderThin;
    subtotalRow.getCell(7).border = borderThin;

    const vatRow = sheet.addRow(["", "", "", "", "", `VAT ${order.vatRate}%`, order.vatAmount]);
    vatRow.font = normalFont;
    vatRow.getCell(6).alignment = rightAlign;
    vatRow.getCell(7).alignment = rightAlign;
    vatRow.getCell(7).numFmt = "#,##0";
    vatRow.getCell(6).border = borderThin;
    vatRow.getCell(7).border = borderThin;

    const totalRow = sheet.addRow(["", "", "", "", "", "Thành tiền", order.total]);
    totalRow.font = boldFont;
    totalRow.getCell(6).alignment = rightAlign;
    totalRow.getCell(7).alignment = rightAlign;
    totalRow.getCell(7).numFmt = "#,##0";
    totalRow.getCell(6).border = borderThin;
    totalRow.getCell(7).border = borderThin;

    sheet.addRow([]);

    const wordsRow = sheet.addRow([`Thành tiền (viết bằng chữ): ${numberToWordsVN(order.total)}`]);
    wordsRow.font = { ...normalFont, italic: true };
    sheet.mergeCells(`A${wordsRow.number}:G${wordsRow.number}`);

    sheet.addRow([]);

    const orderDate = new Date(order.orderDate);
    const dateStr = `Ngày ${orderDate.getDate().toString().padStart(2, "0")} Tháng ${(orderDate.getMonth() + 1).toString().padStart(2, "0")} Năm ${orderDate.getFullYear()}`;

    const dateRow = sheet.addRow(["", dateStr, "", "", dateStr, "", ""]);
    dateRow.font = normalFont;
    dateRow.getCell(2).alignment = centerAlign;
    dateRow.getCell(5).alignment = centerAlign;

    const signRow = sheet.addRow(["", "Người nhận hàng", "", "", "Người lập phiếu", "", ""]);
    signRow.font = boldFont;
    signRow.getCell(2).alignment = centerAlign;
    signRow.getCell(5).alignment = centerAlign;

    sheet.addRow([]);

    const signHintRow = sheet.addRow(["", "Ký và ghi họ tên", "", "", "Ký và ghi họ tên", "", ""]);
    signHintRow.font = { ...normalFont, italic: true };
    signHintRow.getCell(2).alignment = centerAlign;
    signHintRow.getCell(5).alignment = centerAlign;
  }

  const buffer = await workbook.xlsx.writeBuffer();
  const now = new Date().toISOString().split("T")[0];
  const fileName = `phieu-giao-hang-${orderIds.length}-don-${now}.xlsx`;

  return new NextResponse(buffer, {
    headers: {
      "Content-Type": "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
      "Content-Disposition": `attachment; filename*=UTF-8''${encodeURIComponent(fileName)}`,
    },
  });
}

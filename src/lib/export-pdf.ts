import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";
import { COMPANY } from "./constants";
import { numberToWordsVN } from "./number-to-words";
import { INTER_REGULAR } from "./fonts/inter-regular";
import { INTER_BOLD } from "./fonts/inter-bold";

type OrderForPDF = {
  orderNumber: number;
  customerName: string;
  customerAddress: string | null;
  orderDate: Date | string;
  vatRate: number;
  subtotal: number;
  vatAmount: number;
  total: number;
  items: {
    sku: string;
    productName: string;
    unit: string;
    quantity: number;
    unitPrice: number;
    amount: number;
  }[];
};

function formatNum(n: number): string {
  return new Intl.NumberFormat("vi-VN").format(n);
}

function registerFonts(doc: jsPDF) {
  doc.addFileToVFS("Inter-Regular.ttf", INTER_REGULAR);
  doc.addFont("Inter-Regular.ttf", "Inter", "normal");
  doc.addFileToVFS("Inter-Bold.ttf", INTER_BOLD);
  doc.addFont("Inter-Bold.ttf", "Inter", "bold");
}

export function generateOrderPDF(order: OrderForPDF) {
  const doc = new jsPDF({ orientation: "portrait", unit: "mm", format: "a4" });

  registerFonts(doc);
  doc.setFont("Inter", "normal");

  const pageWidth = doc.internal.pageSize.getWidth();
  let y = 15;

  // Company header
  doc.setFontSize(11);
  doc.setFont("Inter", "bold");
  doc.text(COMPANY.name, 14, y);
  y += 5;
  doc.setFontSize(9);
  doc.setFont("Inter", "normal");
  doc.text(`Địa chỉ: ${COMPANY.address}`, 14, y);
  y += 4;
  doc.text(`SĐT: ${COMPANY.phone}`, 14, y);
  y += 10;

  // Title
  doc.setFontSize(18);
  doc.setFont("Inter", "bold");
  doc.text("PHIẾU GIAO HÀNG", pageWidth / 2, y, { align: "center" });
  y += 10;

  // Customer info
  doc.setFontSize(10);
  doc.setFont("Inter", "normal");
  doc.text(`Khách hàng: ${order.customerName}`, 14, y);
  y += 5;
  if (order.customerAddress) {
    doc.text(`Địa chỉ: ${order.customerAddress}`, 14, y);
    y += 5;
  }
  y += 3;

  // Items table
  const tableData = order.items.map((item, idx) => [
    idx + 1,
    item.sku,
    item.productName,
    item.unit,
    item.quantity,
    formatNum(item.unitPrice),
    formatNum(item.amount),
  ]);

  autoTable(doc, {
    startY: y,
    head: [["STT", "Mã hàng", "Sản phẩm", "ĐVT", "SL", "Đơn giá", "Thành tiền"]],
    body: tableData,
    theme: "grid",
    styles: {
      font: "Inter",
      fontSize: 9,
    },
    headStyles: {
      fillColor: [220, 220, 220],
      textColor: [0, 0, 0],
      fontStyle: "bold",
      fontSize: 9,
      halign: "center",
    },
    bodyStyles: { fontSize: 9 },
    columnStyles: {
      0: { halign: "center", cellWidth: 14 },  // STT
      1: { cellWidth: 32 },                     // Mã hàng
      2: { cellWidth: "auto" },                 // Sản phẩm (fill remaining)
      3: { halign: "center", cellWidth: 18 },   // ĐVT
      4: { halign: "right", cellWidth: 18 },    // SL
      5: { halign: "right", cellWidth: 28 },    // Đơn giá
      6: { halign: "right", cellWidth: 30 },    // Thành tiền
    },
    tableWidth: "auto",
    margin: { left: 14, right: 14 },
  });

  // Get final Y after table
  y = (doc as jsPDF & { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 5;

  // Totals
  const totalsX = pageWidth - 14;
  doc.setFontSize(9);
  doc.setFont("Inter", "normal");
  doc.text(`Tổng: ${formatNum(order.subtotal)}`, totalsX, y, { align: "right" });
  y += 5;
  doc.text(`VAT ${order.vatRate}%: ${formatNum(order.vatAmount)}`, totalsX, y, { align: "right" });
  y += 5;
  doc.setFontSize(11);
  doc.setFont("Inter", "bold");
  doc.text(`Thành tiền: ${formatNum(order.total)}`, totalsX, y, { align: "right" });
  y += 8;

  // Amount in words
  doc.setFontSize(9);
  doc.setFont("Inter", "normal");
  doc.text(`Thành tiền (viết bằng chữ): ${numberToWordsVN(order.total)}`, 14, y);
  y += 10;

  // Signatures
  const orderDate = new Date(order.orderDate);
  const dateStr = `Ngày ${orderDate.getDate().toString().padStart(2, "0")} Tháng ${(orderDate.getMonth() + 1).toString().padStart(2, "0")} Năm ${orderDate.getFullYear()}`;

  doc.setFont("Inter", "normal");
  doc.setFontSize(9);
  doc.text(dateStr, 50, y, { align: "center" });
  doc.text(dateStr, pageWidth - 50, y, { align: "center" });
  y += 5;
  doc.setFont("Inter", "bold");
  doc.text("Người nhận hàng", 50, y, { align: "center" });
  doc.text("Người lập phiếu", pageWidth - 50, y, { align: "center" });
  y += 12;
  doc.setFont("Inter", "normal");
  doc.setFontSize(8);
  doc.text("Ký và ghi họ tên", 50, y, { align: "center" });
  doc.text("Ký và ghi họ tên", pageWidth - 50, y, { align: "center" });

  return doc;
}

export function downloadOrderPDF(order: OrderForPDF) {
  const doc = generateOrderPDF(order);
  const dateStr = new Date(order.orderDate).toISOString().split("T")[0];
  const fileName = `phieu-giao-hang-${order.customerName.replace(/\s+/g, "-")}-${dateStr}.pdf`;
  doc.save(fileName);
}

export function formatVND(amount: number): string {
  return new Intl.NumberFormat("vi-VN").format(amount);
}

export function formatOrderNumber(num: number): string {
  return `ĐH-${String(num).padStart(3, "0")}`;
}

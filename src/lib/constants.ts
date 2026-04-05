export const COMPANY = {
  name: "CÔNG TY TNHH BI DIARY HANDMADE",
  address:
    "984/10 quốc lộ 1A, KP. 5, P. Linh Trung, Thành phố Thủ Đức, Thành phố Hồ Chí Minh",
  phone: "0392969000",
} as const;

export const VAT_RATE = 8; // % (legacy — dùng cho reference, đơn mới lấy từ customer.vatRate)
export const VAT_RATE_OPTIONS = [0, 5, 8, 10] as const;

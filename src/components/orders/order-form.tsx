"use client";

import { useState, useRef, useCallback, useEffect } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Plus, Trash2 } from "lucide-react";
import { CustomerSelect } from "./customer-select";
import { ProductPicker } from "./product-picker";
import { BarcodeScanner } from "./barcode-scanner";
import { getProductBySku } from "@/actions/products";
import { getCustomerPriceBySku } from "@/actions/customer-prices";
import { createOrder, updateOrder, type OrderItemInput } from "@/actions/orders";
import { useAutoSaveDraft, loadDraft, clearDraft } from "@/lib/use-order-draft";
import { Badge } from "@/components/ui/badge";
import { CurrencyInput } from "@/components/ui/currency-input";
import { formatVND } from "@/lib/format";
import { toast } from "sonner";

type OrderLine = OrderItemInput & {
  key: number;
  error?: string;
  loading?: boolean;
  isCustomPrice?: boolean;
  stock?: number;
};

let lineKey = 0;

function emptyLine(): OrderLine {
  return {
    key: ++lineKey,
    sku: "",
    productName: "",
    unit: "",
    quantity: 1,
    unitPrice: 0,
  };
}

export type InitialOrderData = {
  id?: string; // present = edit mode
  customerId: string;
  customerVatRate: number;
  note: string;
  items: {
    sku: string;
    productName: string;
    unit: string;
    quantity: number;
    unitPrice: number;
  }[];
};

type Props = {
  initialData?: InitialOrderData;
};

export function OrderForm({ initialData }: Props) {
  const router = useRouter();
  const isEdit = !!initialData?.id;

  const [customerId, setCustomerId] = useState(initialData?.customerId ?? "");
  const [customerVatRate, setCustomerVatRate] = useState(initialData?.customerVatRate ?? 0);
  const [note, setNote] = useState(initialData?.note ?? "");
  const [lines, setLines] = useState<OrderLine[]>(() => {
    if (initialData?.items && initialData.items.length > 0) {
      return [
        ...initialData.items.map((item) => ({
          ...item,
          key: ++lineKey,
        })),
        emptyLine(),
      ];
    }
    return [emptyLine()];
  });
  const [submitting, setSubmitting] = useState(false);
  const [draftLoaded, setDraftLoaded] = useState(false);

  // Auto-save draft (only for new orders without initialData)
  const enableDraft = !isEdit && !initialData;
  const { scheduleAutoSave } = useAutoSaveDraft(
    () => ({
      customerId,
      customerVatRate,
      note,
      items: lines
        .filter((l) => l.sku.trim())
        .map(({ key: _k, error: _e, loading: _l, isCustomPrice: _c, stock: _s, ...item }) => item),
    }),
    enableDraft
  );

  // Load draft on mount
  useEffect(() => {
    if (!enableDraft || draftLoaded) return;
    setDraftLoaded(true);
    const draft = loadDraft();
    if (draft && draft.items.length > 0) {
      if (confirm("Có đơn hàng nháp chưa lưu. Khôi phục?")) {
        setCustomerId(draft.customerId);
        setCustomerVatRate(draft.customerVatRate);
        setNote(draft.note);
        setLines([
          ...draft.items.map((item) => ({ ...item, key: ++lineKey })),
          emptyLine(),
        ]);
      } else {
        clearDraft();
      }
    }
  }, [enableDraft, draftLoaded]);

  // Trigger auto-save when data changes
  useEffect(() => {
    if (enableDraft) scheduleAutoSave();
  }, [customerId, customerVatRate, note, lines, enableDraft, scheduleAutoSave]);
  const skuRefs = useRef<Map<number, HTMLInputElement>>(new Map());
  const qtyRefs = useRef<Map<number, HTMLInputElement>>(new Map());

  const updateLine = useCallback((key: number, updates: Partial<OrderLine>) => {
    setLines((prev) =>
      prev.map((l) => (l.key === key ? { ...l, ...updates } : l))
    );
  }, []);

  const addLine = useCallback(() => {
    const newLine = emptyLine();
    setLines((prev) => [...prev, newLine]);
    setTimeout(() => {
      skuRefs.current.get(newLine.key)?.focus();
    }, 50);
  }, []);

  const removeLine = useCallback((key: number) => {
    setLines((prev) => {
      if (prev.length <= 1) return prev;
      return prev.filter((l) => l.key !== key);
    });
  }, []);

  const resolvePrice = useCallback(
    async (cId: string, sku: string, fallbackPrice: number): Promise<{ price: number; isCustom: boolean }> => {
      if (!cId) return { price: fallbackPrice, isCustom: false };
      const customerPrice = await getCustomerPriceBySku(cId, sku);
      if (customerPrice != null) return { price: customerPrice, isCustom: true };
      return { price: fallbackPrice, isCustom: false };
    },
    []
  );

  const fillLineFromProduct = useCallback(
    async (key: number, product: { sku: string; name: string; unit: string; price: number; stock?: number }) => {
      const { price, isCustom } = await resolvePrice(customerId, product.sku, product.price);
      updateLine(key, {
        sku: product.sku,
        productName: product.name,
        unit: product.unit,
        unitPrice: price,
        isCustomPrice: isCustom,
        stock: product.stock,
        loading: false,
        error: undefined,
      });
      setTimeout(() => {
        qtyRefs.current.get(key)?.focus();
        qtyRefs.current.get(key)?.select();
      }, 50);
      setLines((prev) => {
        const lastLine = prev[prev.length - 1];
        if (lastLine && lastLine.key === key) {
          return [...prev, emptyLine()];
        }
        return prev;
      });
    },
    [updateLine, customerId, resolvePrice]
  );

  const handleSkuBlur = useCallback(
    async (key: number, sku: string) => {
      if (!sku.trim()) return;

      updateLine(key, { loading: true, error: undefined });

      const product = await getProductBySku(sku.trim());
      if (product) {
        await fillLineFromProduct(key, { ...product, stock: product.stock });
      } else {
        updateLine(key, {
          productName: "",
          unit: "",
          unitPrice: 0,
          loading: false,
          error: "SKU không tồn tại",
          isCustomPrice: false,
        });
      }
    },
    [updateLine, fillLineFromProduct]
  );

  const handleSkuKeyDown = useCallback(
    (e: React.KeyboardEvent, key: number, sku: string) => {
      if (e.key === "Enter") {
        e.preventDefault();
        handleSkuBlur(key, sku);
      }
    },
    [handleSkuBlur]
  );

  const handleQtyKeyDown = useCallback(
    (e: React.KeyboardEvent) => {
      if (e.key === "Enter") {
        e.preventDefault();
        addLine();
      }
    },
    [addLine]
  );

  const subtotal = lines.reduce(
    (sum, l) => sum + l.quantity * l.unitPrice,
    0
  );
  const vatAmount = Math.round(subtotal * (customerVatRate / 100));
  const total = subtotal + vatAmount;

  const handleSubmit = async () => {
    if (!customerId) {
      toast.error("Vui lòng chọn khách hàng");
      return;
    }

    const validLines = lines.filter((l) => l.sku.trim() && !l.error);
    if (validLines.length === 0) {
      toast.error("Vui lòng thêm ít nhất 1 sản phẩm hợp lệ");
      return;
    }

    setSubmitting(true);
    const payload = {
      customerId,
      vatRate: customerVatRate,
      note: note || undefined,
      items: validLines.map(({ key: _k, error: _e, loading: _l, isCustomPrice: _c, stock: _s, ...item }) => item),
    };

    const result = isEdit
      ? await updateOrder(initialData!.id!, payload)
      : await createOrder(payload);

    if (result.success) {
      clearDraft();
      toast.success(isEdit ? "Cập nhật đơn hàng thành công" : "Tạo đơn hàng thành công");
      router.push(`/orders/${result.orderId}`);
    } else {
      toast.error(result.error);
    }
    setSubmitting(false);
  };

  return (
    <div className="space-y-6">
      {/* Customer Selection */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="space-y-2">
          <Label>Khách hàng <span className="text-destructive">*</span></Label>
          <CustomerSelect
            value={customerId}
            onChange={async (id, customer) => {
              const hasFilledLines = lines.some((l) => l.sku.trim() && !l.error);
              if (customerId && hasFilledLines) {
                if (!confirm("Đổi khách hàng sẽ cập nhật lại giá các sản phẩm. Tiếp tục?")) return;
              }
              setCustomerId(id);
              setCustomerVatRate(customer.vatRate);
              for (const line of lines) {
                if (!line.sku.trim() || line.error) continue;
                const product = await getProductBySku(line.sku.trim());
                if (!product) continue;
                const { price, isCustom } = await resolvePrice(id, line.sku.trim(), product.price);
                updateLine(line.key, { unitPrice: price, isCustomPrice: isCustom });
              }
            }}
          />
        </div>
        <div className="space-y-2">
          <Label>Ghi chú</Label>
          <Input
            value={note}
            onChange={(e) => setNote(e.target.value)}
            placeholder="Ghi chú đơn hàng..."
          />
        </div>
      </div>

      {/* Order Items Table */}
      <div className="rounded-md border overflow-x-auto">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead className="w-[40px]">STT</TableHead>
              <TableHead className="w-[220px]">SKU</TableHead>
              <TableHead>Tên sản phẩm</TableHead>
              <TableHead className="w-[60px]">ĐVT</TableHead>
              <TableHead className="w-[80px]">SL</TableHead>
              <TableHead className="w-[120px]">Đơn giá</TableHead>
              <TableHead className="w-[110px] text-right">Thành tiền</TableHead>
              <TableHead className="w-[40px]" />
            </TableRow>
          </TableHeader>
          <TableBody>
            {lines.map((line, idx) => (
              <TableRow key={line.key} className={`${line.error ? "bg-destructive/5" : ""} ${line.stock != null ? "[&_td]:pb-5" : ""}`}>
                <TableCell className="text-muted-foreground">{idx + 1}</TableCell>
                <TableCell>
                  <div className="flex items-center gap-1">
                    <Input
                      ref={(el) => {
                        if (el) skuRefs.current.set(line.key, el);
                      }}
                      value={line.sku}
                      onChange={(e) => updateLine(line.key, { sku: e.target.value, error: undefined })}
                      onBlur={() => handleSkuBlur(line.key, line.sku)}
                      onKeyDown={(e) => handleSkuKeyDown(e, line.key, line.sku)}
                      placeholder="SKU..."
                      className={`font-mono text-sm ${line.error ? "border-destructive" : ""}`}
                    />
                    <ProductPicker
                      customerId={customerId || undefined}
                      onSelect={(product) => fillLineFromProduct(line.key, product)}
                    />
                    <BarcodeScanner
                      onScan={(code) => {
                        updateLine(line.key, { sku: code });
                        handleSkuBlur(line.key, code);
                      }}
                    />
                  </div>
                  {line.error && (
                    <p className="text-xs text-destructive mt-1">{line.error}</p>
                  )}
                  {line.loading && (
                    <p className="text-xs text-muted-foreground mt-1">Đang tìm...</p>
                  )}
                </TableCell>
                <TableCell className="text-sm">
                  {line.productName || "—"}
                </TableCell>
                <TableCell className="text-sm">
                  {line.unit || "—"}
                </TableCell>
                <TableCell>
                  <div className="relative">
                    <Input
                      ref={(el) => {
                        if (el) qtyRefs.current.set(line.key, el);
                      }}
                      type="number"
                      min={1}
                      value={line.quantity}
                      onChange={(e) =>
                        updateLine(line.key, { quantity: Math.max(1, Number(e.target.value)) })
                      }
                      onKeyDown={handleQtyKeyDown}
                      className="text-sm"
                    />
                    {line.stock != null && (
                      <span className={`absolute -bottom-4 left-0 text-[10px] ${line.quantity > line.stock ? "text-destructive" : "text-muted-foreground"}`}>
                        Tồn: {line.stock}
                      </span>
                    )}
                  </div>
                </TableCell>
                <TableCell>
                  <CurrencyInput
                    value={line.unitPrice}
                    onChange={(v) => updateLine(line.key, { unitPrice: v })}
                    className="text-sm"
                  />
                  {line.isCustomPrice && (
                    <Badge variant="secondary" className="text-[10px] px-1 py-0 mt-0.5">
                      Giá riêng
                    </Badge>
                  )}
                </TableCell>
                <TableCell className="text-right font-medium">
                  {formatVND(line.quantity * line.unitPrice)}
                </TableCell>
                <TableCell>
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-destructive"
                    onClick={() => removeLine(line.key)}
                    disabled={lines.length <= 1}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </Button>
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 py-6 border-t mt-4">
        <Button variant="outline" onClick={addLine}>
          <Plus className="h-4 w-4 mr-2" />
          Thêm dòng
        </Button>

        <div className="text-right space-y-2">
          <div className="text-sm text-muted-foreground">
            Tổng tiền hàng: <span className="font-medium text-foreground">{formatVND(subtotal)}</span>
          </div>
          <div className="text-sm text-muted-foreground border-b pb-2">
            VAT {customerVatRate}%: <span className="font-medium text-foreground">{formatVND(vatAmount)}</span>
          </div>
          <div className="text-2xl font-bold text-primary pt-2">
            Thành tiền: {formatVND(total)} <span className="text-base font-normal text-muted-foreground">VND</span>
          </div>
        </div>
      </div>

      <div className="sticky bottom-4 z-40 mt-8 flex justify-end">
        <Button onClick={handleSubmit} disabled={submitting} size="lg" className="w-full sm:w-auto shadow-lg hover:shadow-xl transition-shadow">
          {submitting
            ? (isEdit ? "Đang cập nhật..." : "Đang tạo...")
            : (isEdit ? "Cập nhật đơn hàng" : "Tạo đơn hàng")}
        </Button>
      </div>
    </div>
  );
}

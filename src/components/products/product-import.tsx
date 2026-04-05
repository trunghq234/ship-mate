"use client";

import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { importProducts } from "@/actions/products";
import { productSchema, type ProductFormData } from "@/lib/validators";
import { toast } from "sonner";
import { Upload } from "lucide-react";
import * as XLSX from "xlsx";

type ParsedRow = ProductFormData & { valid: boolean; error?: string };

type Props = {
  onSuccess: () => void;
};

export function ProductImport({ onSuccess }: Props) {
  const [rows, setRows] = useState<ParsedRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [fileName, setFileName] = useState("");

  const handleFile = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileName(file.name);

    const reader = new FileReader();
    reader.onload = (evt) => {
      const data = evt.target?.result;
      const workbook = XLSX.read(data, { type: "binary" });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<Record<string, unknown>>(sheet);

      const parsed: ParsedRow[] = json.map((row) => {
        const keys = Object.keys(row);
        const item: ProductFormData = {
          sku: String(row[keys[0]] ?? "").trim(),
          productCode: String(row[keys[1]] ?? "").trim(),
          name: String(row[keys[2]] ?? "").trim(),
          unit: String(row[keys[3]] ?? "").trim(),
          price: Number(row[keys[4]] ?? 0),
          stock: Number(row[keys[5]] ?? 0),
        };

        const result = productSchema.safeParse(item);
        if (result.success) {
          return { ...item, valid: true };
        }
        return { ...item, valid: false, error: result.error.issues[0].message };
      });

      setRows(parsed);
    };
    reader.readAsBinaryString(file);
  }, []);

  const validRows = rows.filter((r) => r.valid);
  const invalidRows = rows.filter((r) => !r.valid);

  const handleImport = async () => {
    if (validRows.length === 0) return;
    setImporting(true);
    try {
      const result = await importProducts(
        validRows.map(({ valid: _v, error: _e, ...data }) => data)
      );
      toast.success(`Import thành công ${result.inserted} sản phẩm`);
      if (result.errors.length > 0) {
        toast.warning(`${result.errors.length} dòng bị lỗi (SKU trùng)`);
      }
      onSuccess();
    } catch {
      toast.error("Lỗi import sản phẩm");
    } finally {
      setImporting(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="border-2 border-dashed rounded-lg p-8 text-center">
        <Upload className="mx-auto h-8 w-8 text-muted-foreground mb-2" />
        <label className="cursor-pointer">
          <span className="text-sm text-muted-foreground">
            {fileName || "Chọn file Excel (.xls, .xlsx)"}
          </span>
          <input
            type="file"
            accept=".xls,.xlsx"
            onChange={handleFile}
            className="hidden"
          />
        </label>
        <p className="text-xs text-muted-foreground mt-2">
          Cột theo thứ tự: SKU | Mã SP | Tên SP | Đơn vị | Đơn giá | Tồn kho
        </p>
      </div>

      {rows.length > 0 && (
        <>
          <div className="flex items-center gap-2 text-sm">
            <Badge variant="default">{validRows.length} hợp lệ</Badge>
            {invalidRows.length > 0 && (
              <Badge variant="destructive">{invalidRows.length} lỗi</Badge>
            )}
          </div>

          <ScrollArea className="h-[300px] rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead className="w-8">#</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Mã SP</TableHead>
                  <TableHead>Tên SP</TableHead>
                  <TableHead>ĐVT</TableHead>
                  <TableHead className="text-right">Đơn giá</TableHead>
                  <TableHead className="text-right">Tồn</TableHead>
                  <TableHead>Status</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {rows.map((row, i) => (
                  <TableRow key={i} className={row.valid ? "" : "bg-destructive/5"}>
                    <TableCell className="text-muted-foreground">{i + 1}</TableCell>
                    <TableCell className="font-mono text-sm">{row.sku}</TableCell>
                    <TableCell>{row.productCode}</TableCell>
                    <TableCell>{row.name}</TableCell>
                    <TableCell>{row.unit}</TableCell>
                    <TableCell className="text-right">{row.price}</TableCell>
                    <TableCell className="text-right">{row.stock}</TableCell>
                    <TableCell>
                      {row.valid ? (
                        <Badge variant="outline" className="text-green-600">OK</Badge>
                      ) : (
                        <Badge variant="destructive">{row.error}</Badge>
                      )}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </ScrollArea>

          <div className="flex justify-end">
            <Button onClick={handleImport} disabled={importing || validRows.length === 0}>
              {importing
                ? "Đang import..."
                : `Import ${validRows.length} sản phẩm`}
            </Button>
          </div>
        </>
      )}
    </div>
  );
}

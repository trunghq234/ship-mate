"use client";

import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import {
  Command,
  CommandEmpty,
  CommandGroup,
  CommandInput,
  CommandItem,
  CommandList,
} from "@/components/ui/command";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Badge } from "@/components/ui/badge";
import { getProducts } from "@/actions/products";
import { getCustomerPrices } from "@/actions/customer-prices";
import { formatVND } from "@/lib/format";
import { Search } from "lucide-react";

type Product = {
  id: string;
  sku: string;
  name: string;
  unit: string;
  price: number;
  stock: number;
};

type Props = {
  customerId?: string;
  onSelect: (product: Product) => void;
};

export function ProductPicker({ customerId, onSelect }: Props) {
  const [open, setOpen] = useState(false);
  const [products, setProducts] = useState<Product[]>([]);
  const [customerPriceMap, setCustomerPriceMap] = useState<Map<string, number>>(new Map());

  useEffect(() => {
    if (open) {
      getProducts().then((result) => setProducts(result.data));
      if (customerId) {
        getCustomerPrices(customerId).then((prices) => {
          const map = new Map<string, number>();
          for (const p of prices) {
            map.set(p.productId, p.price);
          }
          setCustomerPriceMap(map);
        });
      } else {
        setCustomerPriceMap(new Map());
      }
    }
  }, [open, customerId]);

  return (
    <>
      <Button
        type="button"
        variant="ghost"
        size="icon"
        className="h-8 w-8 shrink-0"
        title="Tìm sản phẩm"
        onClick={() => setOpen(true)}
      >
        <Search className="h-3.5 w-3.5" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="p-0 max-w-lg">
          <DialogHeader className="px-4 pt-4">
            <DialogTitle>Chọn sản phẩm</DialogTitle>
          </DialogHeader>
          <Command>
            <CommandInput placeholder="Tìm SKU hoặc tên sản phẩm..." />
            <CommandList>
              <CommandEmpty>Không tìm thấy sản phẩm</CommandEmpty>
              <CommandGroup>
                {products.map((p) => {
                  const customPrice = customerPriceMap.get(p.id);
                  return (
                    <CommandItem
                      key={p.id}
                      value={`${p.sku} ${p.name}`}
                      onSelect={() => {
                        onSelect(p);
                        setOpen(false);
                      }}
                    >
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center gap-2">
                          <span className="font-mono text-xs bg-muted px-1.5 py-0.5 rounded">
                            {p.sku}
                          </span>
                          <span className="font-medium truncate">{p.name}</span>
                        </div>
                        <div className="flex items-center gap-3 text-xs text-muted-foreground mt-0.5">
                          <span>ĐVT: {p.unit}</span>
                          <span>Giá: {formatVND(p.price)}</span>
                          {customPrice != null && (
                            <Badge variant="secondary" className="text-[10px] px-1 py-0">
                              Giá riêng: {formatVND(customPrice)}
                            </Badge>
                          )}
                          <span className={p.stock <= 0 ? "text-destructive" : ""}>
                            Tồn: {p.stock}
                          </span>
                        </div>
                      </div>
                    </CommandItem>
                  );
                })}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}

"use client";

import { useState, useEffect, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Button } from "@/components/ui/button";
import { Search, X } from "lucide-react";
import { getCustomers } from "@/actions/customers";
import type { OrderFilters } from "@/actions/orders";

type Customer = { id: string; name: string };

type Props = {
  filters: OrderFilters;
  onChange: (filters: OrderFilters) => void;
};

export function OrderFiltersBar({ filters, onChange }: Props) {
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [expanded, setExpanded] = useState(false);

  useEffect(() => {
    getCustomers().then(setCustomers);
  }, []);

  const update = useCallback(
    (key: keyof OrderFilters, value: string | number | undefined) => {
      onChange({ ...filters, [key]: value || undefined });
    },
    [filters, onChange]
  );

  const clearAll = () => {
    onChange({});
    setExpanded(false);
  };

  const hasFilters = Object.values(filters).some((v) => v != null && v !== "");

  return (
    <div className="space-y-3">
      <div className="flex items-center gap-3">
        <div className="relative flex-1 max-w-sm">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Tìm mã đơn hoặc tên khách hàng..."
            value={filters.search ?? ""}
            onChange={(e) => update("search", e.target.value)}
            className="pl-9"
          />
        </div>
        <Button
          variant={expanded ? "secondary" : "outline"}
          size="sm"
          onClick={() => setExpanded(!expanded)}
        >
          Lọc nâng cao
        </Button>
        {hasFilters && (
          <Button variant="ghost" size="sm" onClick={clearAll}>
            <X className="h-4 w-4 mr-1" />
            Xoá bộ lọc
          </Button>
        )}
      </div>

      {expanded && (
        <div className="grid grid-cols-2 md:grid-cols-4 gap-3 p-3 rounded-md border bg-muted/30">
          <div className="space-y-1">
            <Label className="text-xs">Khách hàng</Label>
            <select
              value={filters.customerId ?? ""}
              onChange={(e) => update("customerId", e.target.value)}
              className="flex h-8 w-full rounded-md border border-input bg-transparent px-2 py-1 text-sm"
            >
              <option value="">Tất cả</option>
              {customers.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Từ ngày</Label>
            <Input
              type="date"
              value={filters.dateFrom ?? ""}
              onChange={(e) => update("dateFrom", e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Đến ngày</Label>
            <Input
              type="date"
              value={filters.dateTo ?? ""}
              onChange={(e) => update("dateTo", e.target.value)}
              className="h-8 text-sm"
            />
          </div>
          <div className="space-y-1">
            <Label className="text-xs">Tổng tiền (từ - đến)</Label>
            <div className="flex gap-1">
              <Input
                type="number"
                placeholder="Min"
                value={filters.minTotal ?? ""}
                onChange={(e) => update("minTotal", e.target.value ? Number(e.target.value) : undefined)}
                className="h-8 text-sm"
              />
              <Input
                type="number"
                placeholder="Max"
                value={filters.maxTotal ?? ""}
                onChange={(e) => update("maxTotal", e.target.value ? Number(e.target.value) : undefined)}
                className="h-8 text-sm"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

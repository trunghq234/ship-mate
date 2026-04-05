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
import { getCustomers } from "@/actions/customers";
import { ChevronsUpDown } from "lucide-react";

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  vatRate: number;
};

type Props = {
  value: string;
  onChange: (customerId: string, customer: Customer) => void;
};

export function CustomerSelect({ value, onChange }: Props) {
  const [open, setOpen] = useState(false);
  const [customers, setCustomers] = useState<Customer[]>([]);
  const [selected, setSelected] = useState<Customer | null>(null);

  useEffect(() => {
    getCustomers().then(setCustomers);
  }, []);

  useEffect(() => {
    if (value && customers.length > 0) {
      const found = customers.find((c) => c.id === value);
      if (found) setSelected(found);
    }
  }, [value, customers]);

  return (
    <>
      <Button
        variant="outline"
        onClick={() => setOpen(true)}
        className="w-full justify-between font-normal"
      >
        {selected ? (
          <span>
            {selected.name}
            {selected.phone && (
              <span className="text-muted-foreground ml-2">({selected.phone})</span>
            )}
          </span>
        ) : (
          <span className="text-muted-foreground">Chọn khách hàng...</span>
        )}
        <ChevronsUpDown className="h-4 w-4 shrink-0 opacity-50" />
      </Button>

      <Dialog open={open} onOpenChange={setOpen}>
        <DialogContent className="p-0">
          <DialogHeader className="px-4 pt-4">
            <DialogTitle>Chọn khách hàng</DialogTitle>
          </DialogHeader>
          <Command>
            <CommandInput placeholder="Tìm tên hoặc SĐT..." />
            <CommandList>
              <CommandEmpty>Không tìm thấy khách hàng</CommandEmpty>
              <CommandGroup>
                {customers.map((customer) => (
                  <CommandItem
                    key={customer.id}
                    value={`${customer.name} ${customer.phone || ""}`}
                    onSelect={() => {
                      setSelected(customer);
                      onChange(customer.id, customer);
                      setOpen(false);
                    }}
                  >
                    <div>
                      <div className="font-medium">{customer.name}</div>
                      {customer.phone && (
                        <div className="text-xs text-muted-foreground">{customer.phone}</div>
                      )}
                      {customer.address && (
                        <div className="text-xs text-muted-foreground">{customer.address}</div>
                      )}
                    </div>
                  </CommandItem>
                ))}
              </CommandGroup>
            </CommandList>
          </Command>
        </DialogContent>
      </Dialog>
    </>
  );
}

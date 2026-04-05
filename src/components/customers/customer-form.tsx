"use client";

import { useActionState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { createCustomer, updateCustomer } from "@/actions/customers";
import { toast } from "sonner";
import { VAT_RATE_OPTIONS } from "@/lib/constants";

type Customer = {
  id: string;
  name: string;
  phone: string | null;
  address: string | null;
  vatRate: number;
};

type Props = {
  customer?: Customer | null;
  onSuccess: () => void;
};

type FormState = { success: boolean; error?: string } | null;

async function handleSubmit(
  customer: Customer | null | undefined,
  _prev: FormState,
  formData: FormData
): Promise<FormState> {
  const data = {
    name: formData.get("name") as string,
    phone: (formData.get("phone") as string) || undefined,
    address: (formData.get("address") as string) || undefined,
    vatRate: Number(formData.get("vatRate") ?? 0),
  };

  if (customer) {
    return updateCustomer(customer.id, data);
  }
  return createCustomer(data);
}

export function CustomerForm({ customer, onSuccess }: Props) {
  const submitWithCustomer = handleSubmit.bind(null, customer);
  const [state, formAction, isPending] = useActionState(submitWithCustomer, null);

  useEffect(() => {
    if (state?.success) {
      toast.success(customer ? "Cập nhật thành công" : "Thêm thành công");
      onSuccess();
    } else if (state?.error) {
      toast.error(state.error);
    }
  }, [state, customer, onSuccess]);

  return (
    <form action={formAction} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Tên khách hàng <span className="text-destructive">*</span></Label>
        <Input
          id="name"
          name="name"
          defaultValue={customer?.name ?? ""}
          required
          autoFocus
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="phone">Số điện thoại</Label>
        <Input
          id="phone"
          name="phone"
          defaultValue={customer?.phone ?? ""}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="address">Địa chỉ</Label>
        <Input
          id="address"
          name="address"
          defaultValue={customer?.address ?? ""}
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="vatRate">Thuế VAT (%)</Label>
        <Select
          id="vatRate"
          name="vatRate"
          defaultValue={customer?.vatRate ?? 0}
        >
          {VAT_RATE_OPTIONS.map((rate) => (
            <option key={rate} value={rate}>
              {rate}%
            </option>
          ))}
        </Select>
      </div>
      <div className="flex justify-end gap-2 pt-2">
        <Button type="submit" disabled={isPending}>
          {isPending ? "Đang lưu..." : customer ? "Cập nhật" : "Thêm mới"}
        </Button>
      </div>
    </form>
  );
}

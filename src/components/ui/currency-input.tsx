"use client";

import { useState, useCallback } from "react";
import { Input } from "@/components/ui/input";
import { formatVND } from "@/lib/format";

type Props = {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  className?: string;
  autoFocus?: boolean;
  placeholder?: string;
};

export function CurrencyInput({ value, onChange, min = 0, className, autoFocus, placeholder }: Props) {
  const [focused, setFocused] = useState(false);
  const [rawValue, setRawValue] = useState(String(value));

  const handleFocus = useCallback(() => {
    setFocused(true);
    setRawValue(value > 0 ? String(value) : "");
  }, [value]);

  const handleBlur = useCallback(() => {
    setFocused(false);
    const num = parseInt(rawValue.replace(/\D/g, ""), 10) || 0;
    const clamped = Math.max(min, num);
    onChange(clamped);
    setRawValue(String(clamped));
  }, [rawValue, min, onChange]);

  const handleChange = useCallback((e: React.ChangeEvent<HTMLInputElement>) => {
    const val = e.target.value;
    // Only allow digits, strip leading zeros
    const digits = val.replace(/\D/g, "").replace(/^0+/, "") || "0";
    setRawValue(digits === "0" ? "" : digits);
    const num = parseInt(digits, 10) || 0;
    onChange(Math.max(min, num));
  }, [min, onChange]);

  if (focused) {
    return (
      <Input
        type="text"
        inputMode="numeric"
        value={rawValue}
        onChange={handleChange}
        onBlur={handleBlur}
        autoFocus={autoFocus}
        placeholder={placeholder}
        className={className}
      />
    );
  }

  return (
    <Input
      type="text"
      value={value > 0 ? formatVND(value) : ""}
      onFocus={handleFocus}
      readOnly
      placeholder={placeholder}
      className={`cursor-text ${className || ""}`}
    />
  );
}

"use client";

import { useEffect } from "react";

type HotkeyAction = {
  key: string;
  ctrl?: boolean;
  meta?: boolean;
  shift?: boolean;
  handler: () => void;
  description: string;
};

export const GLOBAL_SHORTCUTS: { key: string; mod?: boolean; shift?: boolean; description: string; path?: string }[] = [
  { key: "n", mod: true, description: "Tạo đơn hàng mới", path: "/orders/new" },
  { key: "p", mod: true, description: "Focus ô tìm kiếm" },
  { key: "1", mod: true, description: "Dashboard", path: "/dashboard" },
  { key: "2", mod: true, description: "Sản phẩm", path: "/products" },
  { key: "3", mod: true, description: "Khách hàng", path: "/customers" },
  { key: "4", mod: true, description: "Giá riêng", path: "/pricing" },
  { key: "5", mod: true, description: "Đơn hàng", path: "/orders" },
  { key: "?", shift: true, description: "Hiện danh sách phím tắt" },
];

export function useHotkeys(actions: HotkeyAction[]) {
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      // Skip if user is typing in an input/textarea/select
      const target = e.target as HTMLElement;
      if (
        target.tagName === "INPUT" ||
        target.tagName === "TEXTAREA" ||
        target.tagName === "SELECT" ||
        target.isContentEditable
      ) {
        // Allow Escape in inputs
        if (e.key !== "Escape") return;
      }

      const isMod = e.ctrlKey || e.metaKey;

      for (const action of actions) {
        const wantsMod = action.ctrl || action.meta;
        const wantsShift = action.shift ?? false;

        if (
          e.key.toLowerCase() === action.key.toLowerCase() &&
          (wantsMod ? isMod : !isMod) &&
          (wantsShift ? e.shiftKey : !e.shiftKey)
        ) {
          e.preventDefault();
          action.handler();
          return;
        }
      }
    }

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [actions]);
}

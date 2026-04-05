"use client";

import { useState, useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { useHotkeys, GLOBAL_SHORTCUTS } from "@/lib/hotkeys";

const isMac = typeof navigator !== "undefined" && navigator.platform.startsWith("Mac");
const modKey = isMac ? "Cmd" : "Ctrl";

export function KeyboardShortcuts() {
  const router = useRouter();
  const [showHelp, setShowHelp] = useState(false);

  const focusSearch = useCallback(() => {
    const input = document.querySelector<HTMLInputElement>(
      'input[placeholder*="Tìm"], input[placeholder*="tìm"]'
    );
    if (input) {
      input.focus();
      input.select();
    }
  }, []);

  const actions = useMemo(
    () => [
      { key: "n", ctrl: true, meta: true, handler: () => router.push("/orders/new"), description: "Tạo đơn hàng mới" },
      { key: "p", ctrl: true, meta: true, handler: focusSearch, description: "Focus tìm kiếm" },
      { key: "1", ctrl: true, meta: true, handler: () => router.push("/dashboard"), description: "Dashboard" },
      { key: "2", ctrl: true, meta: true, handler: () => router.push("/products"), description: "Sản phẩm" },
      { key: "3", ctrl: true, meta: true, handler: () => router.push("/customers"), description: "Khách hàng" },
      { key: "4", ctrl: true, meta: true, handler: () => router.push("/pricing"), description: "Giá riêng" },
      { key: "5", ctrl: true, meta: true, handler: () => router.push("/orders"), description: "Đơn hàng" },
      { key: "?", shift: true, handler: () => setShowHelp(true), description: "Hiện trợ giúp" },
      { key: "Escape", handler: () => setShowHelp(false), description: "Đóng dialog" },
    ],
    [router, focusSearch]
  );

  useHotkeys(actions);

  return (
    <Dialog open={showHelp} onOpenChange={setShowHelp}>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle>Phím tắt</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {GLOBAL_SHORTCUTS.map((s) => (
            <div key={s.key + (s.mod ? "mod" : "") + (s.shift ? "shift" : "")} className="flex items-center justify-between">
              <span className="text-sm">{s.description}</span>
              <kbd className="inline-flex items-center gap-1 px-2 py-1 rounded border bg-muted text-xs font-mono">
                {s.mod && <span>{modKey} +</span>}
                {s.shift && <span>Shift +</span>}
                <span>{s.key.toUpperCase()}</span>
              </kbd>
            </div>
          ))}
          <div className="flex items-center justify-between">
            <span className="text-sm">Đóng dialog</span>
            <kbd className="inline-flex items-center gap-1 px-2 py-1 rounded border bg-muted text-xs font-mono">
              ESC
            </kbd>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  );
}

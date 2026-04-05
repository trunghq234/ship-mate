"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Package, Users, FileText, Tag, Menu, X, LayoutDashboard } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard, shortcut: "1" },
  { href: "/products", label: "Sản phẩm", icon: Package, shortcut: "2" },
  { href: "/customers", label: "Khách hàng", icon: Users, shortcut: "3" },
  { href: "/pricing", label: "Giá riêng", icon: Tag, shortcut: "4" },
  { href: "/orders", label: "Đơn hàng", icon: FileText, shortcut: "5" },
];

export function Sidebar() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);

  const navContent = (
    <>
      <div className="p-4 border-b flex items-center justify-between">
        <div>
          <h1 className="font-bold text-lg">Ship Mate</h1>
          <p className="text-xs text-muted-foreground">Quản lý giao hàng</p>
        </div>
        <button
          className="md:hidden p-1 rounded-md hover:bg-muted"
          onClick={() => setOpen(false)}
        >
          <X className="h-5 w-5" />
        </button>
      </div>
      <nav className="flex-1 p-2 space-y-1">
        {navItems.map((item) => {
          const isActive = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              onClick={() => setOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-md px-3 py-2 text-sm font-medium transition-colors",
                isActive
                  ? "bg-primary text-primary-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground"
              )}
            >
              <item.icon className="h-4 w-4" />
              <span className="flex-1">{item.label}</span>
              {item.shortcut && (
                <kbd className="hidden md:inline-block ml-auto text-[10px] px-1.5 py-0.5 rounded border bg-muted/50 text-muted-foreground font-mono">
                  {item.shortcut}
                </kbd>
              )}
            </Link>
          );
        })}
      </nav>
    </>
  );

  return (
    <>
      {/* Mobile hamburger button */}
      <div className="md:hidden fixed top-0 left-0 right-0 z-40 bg-background border-b px-4 py-3 flex items-center gap-3">
        <button onClick={() => setOpen(true)} className="p-1 rounded-md hover:bg-muted">
          <Menu className="h-5 w-5" />
        </button>
        <span className="font-bold text-sm">Ship Mate</span>
      </div>

      {/* Mobile overlay */}
      {open && (
        <div
          className="md:hidden fixed inset-0 z-50 bg-black/50"
          onClick={() => setOpen(false)}
        />
      )}

      {/* Mobile drawer */}
      <aside
        className={cn(
          "md:hidden fixed inset-y-0 left-0 z-50 w-64 bg-background border-r flex flex-col transition-transform duration-200",
          open ? "translate-x-0" : "-translate-x-full"
        )}
      >
        {navContent}
      </aside>

      {/* Desktop sidebar */}
      <aside className="hidden md:flex w-56 border-r bg-muted/30 flex-col">
        {navContent}
      </aside>
    </>
  );
}

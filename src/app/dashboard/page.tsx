import Link from "next/link";
import { getDashboardStats } from "@/actions/dashboard";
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
import {
  FileText,
  Package,
  Users,
  TrendingUp,
  AlertTriangle,
  Plus,
  Eye,
} from "lucide-react";
import { formatVND, formatOrderNumber } from "@/lib/format";

export const dynamic = "force-dynamic";

function StatCard({
  title,
  value,
  sub,
  icon: Icon,
}: {
  title: string;
  value: React.ReactNode;
  sub?: React.ReactNode;
  icon: React.ElementType;
}) {
  return (
    <div className="relative overflow-hidden rounded-lg border bg-card p-4 space-y-2">
      <div className="flex items-center justify-between relative z-10">
        <p className="text-sm font-medium text-muted-foreground">{title}</p>
        <Icon className="h-4 w-4 text-muted-foreground" />
      </div>
      <div className="text-2xl font-bold relative z-10">{value}</div>
      {sub && <div className="text-xs text-muted-foreground relative z-10">{sub}</div>}
      <Icon className="absolute -bottom-4 -right-2 h-20 w-20 text-muted-foreground opacity-[0.08] pointer-events-none" />
    </div>
  );
}

export default async function DashboardPage() {
  const stats = await getDashboardStats();

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-2xl font-bold tracking-tight">Dashboard</h2>
          <p className="text-muted-foreground">Tổng quan hoạt động kinh doanh</p>
        </div>
        <Link href="/orders/new">
          <Button>
            <Plus className="h-4 w-4 mr-2" />
            Tạo đơn hàng
          </Button>
        </Link>
      </div>

      {/* Stats Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <StatCard
          title="Đơn hôm nay"
          value={String(stats.today.count)}
          sub={
            <span className="flex items-baseline gap-1">
              <span>{formatVND(stats.today.revenue)}</span>
              <span className="text-[10px] font-semibold text-muted-foreground/70">VND</span>
            </span>
          }
          icon={FileText}
        />
        <StatCard
          title="Đơn tuần này"
          value={String(stats.week.count)}
          sub={
            <span className="flex items-baseline gap-1">
              <span>{formatVND(stats.week.revenue)}</span>
              <span className="text-[10px] font-semibold text-muted-foreground/70">VND</span>
            </span>
          }
          icon={TrendingUp}
        />
        <StatCard
          title="Doanh thu tháng"
          value={
            <span className="flex items-baseline gap-1">
              <span>{formatVND(stats.month.revenue)}</span>
              <span className="text-sm font-semibold text-muted-foreground/70">VND</span>
            </span>
          }
          sub={`${stats.month.count} đơn hàng`}
          icon={TrendingUp}
        />
        <StatCard
          title="Sản phẩm / Khách hàng"
          value={`${stats.totalProducts} / ${stats.totalCustomers}`}
          icon={Package}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Recent Orders */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold">Đơn hàng gần nhất</h3>
            <Link href="/orders" className="text-sm text-primary hover:underline">
              Xem tất cả
            </Link>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Mã đơn</TableHead>
                  <TableHead>Khách hàng</TableHead>
                  <TableHead className="text-right">Tổng tiền</TableHead>
                  <TableHead className="w-[40px]" />
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.recentOrders.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-muted-foreground py-6">
                      Chưa có đơn hàng nào
                    </TableCell>
                  </TableRow>
                ) : (
                  stats.recentOrders.map((order) => (
                    <TableRow key={order.id}>
                      <TableCell className="font-mono text-sm">
                        {formatOrderNumber(order.orderNumber)}
                      </TableCell>
                      <TableCell>{order.customerName}</TableCell>
                      <TableCell className="text-right font-medium">
                        {formatVND(order.total)}
                      </TableCell>
                      <TableCell>
                        <Link href={`/orders/${order.id}`}>
                          <Button variant="ghost" size="icon" className="h-7 w-7">
                            <Eye className="h-3.5 w-3.5" />
                          </Button>
                        </Link>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        {/* Low Stock Products */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="font-semibold flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-destructive" />
              Sắp hết kho
            </h3>
            <Link href="/products" className="text-sm text-primary hover:underline">
              Xem tất cả
            </Link>
          </div>
          <div className="rounded-md border">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>SKU</TableHead>
                  <TableHead>Sản phẩm</TableHead>
                  <TableHead className="text-right">Tồn kho</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {stats.lowStockProducts.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={3} className="text-center text-muted-foreground py-6">
                      Tất cả sản phẩm đều đủ kho
                    </TableCell>
                  </TableRow>
                ) : (
                  stats.lowStockProducts.map((p) => (
                    <TableRow key={p.id}>
                      <TableCell className="font-mono text-sm">{p.sku}</TableCell>
                      <TableCell>{p.name}</TableCell>
                      <TableCell className="text-right">
                        <Badge
                          variant={p.stock <= 0 ? "destructive" : "secondary"}
                          className="text-xs"
                        >
                          {p.stock} {p.unit}
                        </Badge>
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </div>
        </div>
      </div>
    </div>
  );
}

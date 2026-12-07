"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  AlertTriangle,
  ArrowUpRight,
  CircleDollarSign,
  RefreshCw,
  ShoppingBag,
  UsersRound,
} from "lucide-react";
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import {
  layThongKeTongHopApi,
  type DuLieuThongKeTongHop,
} from "@/features/dashboard/services/statistics.service";
import {
  formatDate,
  formatVND,
  getTrangThaiDonLabel,
  getTrangThaiDonVariant,
} from "@/lib/utils";

export default function AdminDashboardPage() {
  const [thongKe, setThongKe] = useState<DuLieuThongKeTongHop | null>(null);
  const [dangTai, setDangTai] = useState<boolean>(true);

  async function taiDuLieuDashboard() {
    setDangTai(true);
    try {
      const duLieu = await layThongKeTongHopApi(7);
      setThongKe(duLieu);
    } catch (error) {
      console.error("Không thể tải dữ liệu bảng điều khiển:", error);
    } finally {
      setDangTai(false);
    }
  }

  useEffect(function () {
    taiDuLieuDashboard();
  }, []);

  const doanhThuHomNay: number = thongKe?.kpi.doanhThuHomNay ?? 0;
  const donHangMoi: number = thongKe?.kpi.donHangMoi ?? 0;
  const khachHangMoi: number = thongKe?.kpi.khachHangMoi ?? 0;
  const sanPhamHetHang: number = thongKe?.kpi.sanPhamHetHang ?? 0;

  const doanhThu7Ngay = thongKe?.doanhThuTheoNgay ?? [];
  const donTheoTrangThai = thongKe?.donTheoTrangThai ?? [];
  const sanPhamBanChay = thongKe?.sanPhamBanChay ?? [];
  const latestOrders = thongKe?.donHangMoiNhat ?? [];

  const kpis = [
    {
      label: "Doanh thu hôm nay",
      value: formatVND(doanhThuHomNay),
      subtext: "Tổng thu các đơn hợp lệ trong ngày",
      icon: CircleDollarSign,
      tone: "bg-primary-50 text-primary",
    },
    {
      label: "Đơn hàng hôm nay",
      value: String(donHangMoi),
      subtext: "Đơn đặt mới phát sinh trong ngày",
      icon: ShoppingBag,
      tone: "bg-blue-50 text-blue-700",
    },
    {
      label: "Tổng khách hàng",
      value: String(khachHangMoi),
      subtext: "Tài khoản khách hàng trên hệ thống",
      icon: UsersRound,
      tone: "bg-violet-50 text-violet-700",
    },
    {
      label: "Sản phẩm hết hàng",
      value: String(sanPhamHetHang),
      subtext: "Cần kiểm tra bổ sung tồn kho",
      icon: AlertTriangle,
      tone: "bg-amber-50 text-amber-800",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm text-slate-600">
            Theo dõi nhanh hiệu quả vận hành cửa hàng trong ngày.
          </p>
          <h2 className="mt-1 text-xl font-bold text-slate-900">
            Tổng quan kinh doanh
          </h2>
        </div>
        <Button
          size="sm"
          variant="outline"
          loading={dangTai}
          leftIcon={<RefreshCw size={14} />}
          onClick={taiDuLieuDashboard}
        >
          Làm mới số liệu
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {kpis.map(function (item) {
          const Icon = item.icon;
          return (
            <Card
              key={item.label}
              className="flex items-start justify-between gap-4"
            >
              <div className="min-w-0">
                <p className="text-sm font-medium text-slate-600">
                  {item.label}
                </p>
                <p className="mt-2 text-2xl font-bold tracking-tight text-slate-900">
                  {item.value}
                </p>
                <p className="mt-2 text-xs text-slate-500">{item.subtext}</p>
              </div>
              <span
                className={
                  "flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl " +
                  item.tone
                }
              >
                <Icon size={22} aria-hidden="true" />
              </span>
            </Card>
          );
        })}
      </div>

      {/* Charts */}
      <div className="grid gap-6 xl:grid-cols-12">
        <Card className="xl:col-span-8">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-base font-bold text-slate-900">
                Doanh thu 7 ngày gần nhất
              </h3>
              <p className="mt-1 text-xs text-slate-600">
                Đơn vị tiền tệ: Đồng Việt Nam (₫)
              </p>
            </div>
            <Link
              href="/admin/statistics"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Báo cáo chi tiết</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="h-72">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={doanhThu7Ngay}
                margin={{ top: 8, right: 16, left: 0, bottom: 0 }}
              >
                <CartesianGrid stroke="#e2e8f0" vertical={false} />
                <XAxis
                  dataKey="ngay"
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: "#475569" }}
                />
                <YAxis
                  tickLine={false}
                  axisLine={false}
                  tick={{ fontSize: 12, fill: "#475569" }}
                  tickFormatter={function (value: number) {
                    return value / 1000000 + "tr";
                  }}
                />
                <Tooltip
                  formatter={function (value) {
                    return [formatVND(Number(value)), "Doanh thu"];
                  }}
                  labelFormatter={function (label) {
                    return "Ngày " + label;
                  }}
                />
                <Bar
                  dataKey="doanhThu"
                  name="Doanh thu"
                  fill="#0f766e"
                  radius={[8, 8, 0, 0]}
                />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Card>

        <Card className="xl:col-span-4 flex flex-col">
          <div>
            <h3 className="text-base font-bold text-slate-900">
              Tỷ trọng trạng thái đơn
            </h3>
            <p className="mt-1 text-xs text-slate-600">
              Phân bổ toàn bộ đơn hàng
            </p>
          </div>
          <div className="h-56 my-2">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={donTheoTrangThai}
                  dataKey="soLuong"
                  nameKey="trangThai"
                  innerRadius={52}
                  outerRadius={80}
                  paddingAngle={3}
                >
                  {donTheoTrangThai.map(function (item) {
                    return <Cell key={item.trangThai} fill={item.color} />;
                  })}
                </Pie>
                <Tooltip
                  formatter={function (value) {
                    return [value + " đơn", "Số lượng"];
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>
          <div className="mt-auto space-y-2 border-t border-slate-100 pt-4">
            {donTheoTrangThai.map(function (item) {
              return (
                <div
                  key={item.trangThai}
                  className="flex items-center justify-between gap-2 text-xs"
                >
                  <span className="flex items-center gap-2 text-slate-700">
                    <span
                      className="h-2.5 w-2.5 rounded-full shrink-0"
                      style={{ backgroundColor: item.color }}
                    />
                    {item.trangThai}
                  </span>
                  <span className="font-semibold text-slate-900">
                    {item.soLuong} đơn
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>

      {/* Tables Summary */}
      <div className="grid gap-6 xl:grid-cols-2">
        <Card padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">
              Đơn hàng mới nhất
            </h3>
            <Link
              href="/admin/orders"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Xem tất cả</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {latestOrders.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                Chưa có đơn hàng nào phát sinh.
              </p>
            ) : (
              latestOrders.map(function (order) {
                return (
                  <div
                    key={order.id}
                    className="flex flex-wrap items-center justify-between gap-4 px-6 py-4"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-slate-900">
                        {order.maDonHang}
                      </p>
                      <p className="mt-1 text-xs text-slate-600">
                        {order.tenNguoiNhan} · {formatDate(order.ngayTao)}
                      </p>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="text-sm font-bold text-slate-900">
                        {formatVND(order.thanhTien)}
                      </span>
                      <Badge
                        variant={getTrangThaiDonVariant(order.trangThai)}
                        size="sm"
                      >
                        {getTrangThaiDonLabel(order.trangThai)}
                      </Badge>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </Card>

        <Card padding="none" className="overflow-hidden">
          <div className="flex items-center justify-between gap-4 border-b border-slate-100 px-6 py-4">
            <h3 className="text-base font-bold text-slate-900">
              Sản phẩm bán chạy
            </h3>
            <Link
              href="/admin/products"
              className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
            >
              <span>Quản lý kho</span>
              <ArrowUpRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {sanPhamBanChay.length === 0 ? (
              <p className="p-6 text-center text-sm text-slate-500">
                Chưa có dữ liệu sản phẩm bán ra.
              </p>
            ) : (
              sanPhamBanChay.map(function (product, index) {
                return (
                  <div
                    key={product.ten + "-" + index}
                    className="flex items-center gap-4 px-6 py-4"
                  >
                    <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-primary-50 text-xs font-bold text-primary">
                      {index + 1}
                    </span>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {product.ten}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        Đã bán {product.soLuong} sản phẩm
                      </p>
                    </div>
                    <span className="shrink-0 text-sm font-bold text-slate-900">
                      {formatVND(product.doanhThu)}
                    </span>
                  </div>
                );
              })
            )}
          </div>
        </Card>
      </div>
    </div>
  );
}
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowRight, CheckCircle2, PackageSearch, Star } from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Tabs } from "@/components/ui/tabs";
import { useAuthStore } from "@/features/auth/store/auth-store";
import {
  layDanhSachDonCuaKhachApi,
  xacNhanDaNhanHangApi,
} from "@/features/order/services/orders.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
  getTrangThaiDonLabel,
  getTrangThaiDonVariant,
  formatDate,
  formatVND,
  getPhuongThucThanhToanLabel,
  isConfiguredImageHost,
} from "@/lib/utils";
import type { DonHang, TrangThaiDon } from "@/types";

const filterOptions: { key: "TAT_CA" | TrangThaiDon; label: string }[] = [
  { key: "TAT_CA", label: "Tất cả" },
  { key: "CHO_XAC_NHAN", label: "Chờ xác nhận" },
  { key: "DANG_CHUAN_BI", label: "Đang chuẩn bị" },
  { key: "DANG_VAN_CHUYEN", label: "Đang vận chuyển" },
  { key: "HOAN_THANH", label: "Hoàn thành" },
  { key: "DA_HUY", label: "Đã hủy" },
];

export default function OrdersPage() {
  const isAuthenticated = useAuthStore(function (s) {
    return s.isAuthenticated;
  });

  const [allOrders, setAllOrders] = useState<DonHang[]>([]);
  const [activeFilter, setActiveFilter] = useState<string>("TAT_CA");
  const [dangXacNhanDonId, setDangXacNhanDonId] = useState<string | null>(null);

  useEffect(
    function () {
      async function taiDonHang() {
        if (isAuthenticated === false) {
          return;
        }
        try {
          const duLieu = await layDanhSachDonCuaKhachApi();
          setAllOrders(duLieu);
        } catch {
          setAllOrders([]);
        }
      }
      taiDonHang();
    },
    [isAuthenticated]
  );

  // Khách hàng bấm "Đã nhận được hàng"
  async function xuLyXacNhanDaNhanHang(donHangId: string) {
    setDangXacNhanDonId(donHangId);
    try {
      const ketQua = await xacNhanDaNhanHangApi(donHangId);
      setAllOrders(function (prev) {
        const danhSachMoi: DonHang[] = [];
        for (let i = 0; i < prev.length; i = i + 1) {
          if (prev[i].id === donHangId) {
            danhSachMoi.push(ketQua.duLieu);
          } else {
            danhSachMoi.push(prev[i]);
          }
        }
        return danhSachMoi;
      });
      toast.success(ketQua.thongBao);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangXacNhanDonId(null);
    }
  }

  const tabItems = useMemo(
    function () {
      const danhSachTab = [];
      for (let i = 0; i < filterOptions.length; i = i + 1) {
        const f = filterOptions[i];
        let soLuong: number = 0;
        if (f.key === "TAT_CA") {
          soLuong = allOrders.length;
        } else {
          for (let j = 0; j < allOrders.length; j = j + 1) {
            if (allOrders[j].trangThai === f.key) {
              soLuong = soLuong + 1;
            }
          }
        }
        danhSachTab.push({
          key: f.key,
          label: f.label,
          count: soLuong,
        });
      }
      return danhSachTab;
    },
    [allOrders]
  );

  const orders = useMemo(
    function () {
      const ketQua: DonHang[] = [];
      for (let i = 0; i < allOrders.length; i = i + 1) {
        if (
          activeFilter === "TAT_CA" ||
          allOrders[i].trangThai === activeFilter
        ) {
          ketQua.push(allOrders[i]);
        }
      }
      return ketQua;
    },
    [allOrders, activeFilter]
  );

  return (
    <section className="mx-auto max-w-5xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Tài khoản", href: "/profile" },
          { label: "Đơn hàng của tôi" },
        ]}
        className="mb-4"
      />
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Quản lý mua sắm
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Đơn hàng của tôi
      </h1>
      <p className="mt-2 text-sm text-slate-600">
        Theo dõi tình trạng và lịch sử các đơn hàng bạn đã đặt tại SportZone.
      </p>

      <div className="mt-6">
        <Tabs
          items={tabItems}
          activeKey={activeFilter}
          onChange={setActiveFilter}
          ariaLabel="Lọc đơn hàng theo trạng thái"
        />
      </div>

      {orders.length > 0 ? (
        <div className="mt-6 space-y-4">
          {orders.map(function (order) {
            const firstItem = order.chiTiet?.[0]?.bienThe?.sanPham;
            const extraCount = Math.max(0, (order.chiTiet?.length ?? 0) - 1);

            return (
              <article
                key={order.id}
                className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
              >
                <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="text-base font-bold text-slate-900">
                        Mã đơn: {order.maDonHang}
                      </p>
                      {order.laDonDoiHang && (
                        <Badge size="sm" variant="info">
                          Đơn đổi hàng
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 text-xs text-slate-600">
                      Đặt ngày {formatDate(order.ngayTao)} ·{" "}
                      {getPhuongThucThanhToanLabel(
                        order.thanhToan?.phuongThuc ?? "COD"
                      )}
                    </p>
                  </div>
                  <Badge
                    variant={getTrangThaiDonVariant(order.trangThai)}
                    dot
                  >
                    {getTrangThaiDonLabel(order.trangThai)}
                  </Badge>
                </div>

                {firstItem && (
                  <div className="py-4 flex items-center gap-4 border-b border-slate-100">
                    <div className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                      {firstItem.anhDaiDien && (
                        <Image
                          src={firstItem.anhDaiDien}
                          alt={firstItem.ten}
                          fill
                          sizes="56px"
                          unoptimized={!isConfiguredImageHost(firstItem.anhDaiDien)}
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-slate-900">
                        {firstItem.ten}
                      </p>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {extraCount > 0
                          ? "Cùng " + extraCount + " sản phẩm khác trong đơn"
                          : "Số lượng: " + (order.chiTiet?.[0]?.soLuong ?? 1)}
                      </p>
                    </div>
                  </div>
                )}

                <div className="pt-4 flex flex-wrap items-center justify-between gap-4">
                  <p className="text-sm text-slate-600">
                    Thành tiền:{" "}
                    <strong className="text-base font-bold text-slate-900">
                      {formatVND(order.thanhTien)}
                    </strong>
                  </p>
                  <div className="flex flex-wrap items-center gap-2">
                    {/* Chỉ hiện nút khách tự xác nhận nhận hàng cho đơn không đi qua GHN (đơn GHN tự chốt khi GHN báo delivered) */}
                    {order.trangThai === "DANG_VAN_CHUYEN" && !order.maVanDon && (
                      <Button
                        size="sm"
                        loading={dangXacNhanDonId === order.id}
                        leftIcon={<CheckCircle2 size={16} />}
                        onClick={function () {
                          xuLyXacNhanDaNhanHang(order.id);
                        }}
                      >
                        Đã nhận được hàng
                      </Button>
                    )}

                    {/* SAU KHI ĐÃ NHẬN HÀNG (HOÀN THÀNH) -> HIỆN NÚT ĐÁNH GIÁ & ĐỔI/TRẢ */}
                    {order.trangThai === "HOAN_THANH" && (
                      <>
                        <Link
                          href={"/orders/" + order.id + "#danh-gia"}
                          className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-4 py-2 text-sm font-semibold text-amber-800 transition hover:bg-amber-100"
                        >
                          <Star size={15} aria-hidden="true" />
                          <span>Đánh giá sản phẩm</span>
                        </Link>
                        <Link
                          href={
                            order.yeuCauDoiTra
                              ? "/returns/" + order.yeuCauDoiTra.id
                              : "/returns/new/" + order.id
                          }
                          className="inline-flex min-h-10 items-center justify-center rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium text-slate-700 transition hover:border-primary hover:text-primary"
                        >
                          {order.yeuCauDoiTra
                            ? "Xem tiến trình đổi / trả"
                            : "Yêu cầu đổi / trả"}
                        </Link>
                      </>
                    )}

                    <Link
                      href={"/orders/" + order.id}
                      className="inline-flex min-h-10 items-center justify-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark"
                    >
                      <span>Xem chi tiết</span>
                      <ArrowRight size={15} aria-hidden="true" />
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="mt-6">
          <EmptyState
            icon={PackageSearch}
            title="Chưa có đơn hàng nào ở trạng thái này"
            description="Hãy khám phá các sản phẩm thể thao chính hãng tại cửa hàng."
            action={
              <Link
                href="/products"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
              >
                <span>Mua sắm ngay</span>
                <ArrowRight size={16} aria-hidden="true" />
              </Link>
            }
          />
        </div>
      )}
    </section>
  );
}
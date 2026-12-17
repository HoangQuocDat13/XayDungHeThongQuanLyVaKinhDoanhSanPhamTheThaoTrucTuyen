"use client";

import Link from "next/link";
import { CheckCircle2, Package } from "lucide-react";
import { OrderVnpayBox } from "@/features/order/components/order-vnpay-box";
import { formatVND, getPhuongThucThanhToanLabel } from "@/lib/utils";
import type { DonHang } from "@/types";

interface CheckoutSuccessViewProps {
  order: DonHang;
}

export function CheckoutSuccessView({ order }: CheckoutSuccessViewProps) {
  const tongSoLuongDaMua =
    order.chiTiet?.reduce((sum, ct) => sum + ct.soLuong, 0) ?? 0;
  const laThanhToanOnlineChuaTra =
    order.thanhToan?.phuongThuc === "TRUYEN_TUYEN" &&
    order.thanhToan?.trangThai === "CHUA_THANH_TOAN";

  return (
    <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:py-16">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-10">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-success-light text-success">
          <CheckCircle2 size={32} aria-hidden="true" />
        </div>
        <p className="text-xs font-semibold uppercase tracking-wider text-primary">
          Đặt hàng thành công
        </p>
        <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
          Cảm ơn bạn đã đặt hàng!
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Mã đơn hàng của bạn:{" "}
          <strong className="font-mono text-slate-900">
            {order.maDonHang}
          </strong>
        </p>

        <div className="mt-6 rounded-2xl bg-slate-50 p-6 text-left text-sm space-y-2">
          <p className="text-slate-700">
            <strong className="text-slate-900">Người nhận:</strong>{" "}
            {order.tenNguoiNhan} · {order.soDienThoaiNhan}
          </p>
          <p className="text-slate-700">
            <strong className="text-slate-900">Địa chỉ giao:</strong>{" "}
            {order.diaChiGiaoHang}
          </p>
          <p className="text-slate-700">
            <strong className="text-slate-900">Đơn vị vận chuyển:</strong>{" "}
            Giao Hàng Nhanh · Phí vận chuyển:{" "}
            <strong>{formatVND(order.phiVanChuyen)}</strong>
          </p>
          <p className="text-slate-700">
            <strong className="text-slate-900">Hình thức thanh toán:</strong>{" "}
            {getPhuongThucThanhToanLabel(order.thanhToan?.phuongThuc ?? "COD")}
          </p>
          <p className="text-slate-700">
            <strong className="text-slate-900">Tổng thanh toán:</strong>{" "}
            <span className="font-bold text-primary">
              {formatVND(order.thanhTien)}
            </span>{" "}
            ({tongSoLuongDaMua} sản phẩm)
          </p>
        </div>

        {laThanhToanOnlineChuaTra && (
          <div className="mt-6">
            <OrderVnpayBox order={order} />
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
          <Link
            href={`/orders/${order.id}`}
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            <Package size={17} aria-hidden="true" />
            <span>Xem chi tiết đơn hàng</span>
          </Link>
          <Link
            href="/products"
            className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary hover:text-primary"
          >
            <span>Tiếp tục mua sắm</span>
          </Link>
        </div>
      </div>
    </section>
  );
}

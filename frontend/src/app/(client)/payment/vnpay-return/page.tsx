"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  CheckCircle2,
  CreditCard,
  Loader2,
  Package,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import {
  taoLinkThanhToanVnpayApi,
  xacThucVnpayReturnApi,
  type KetQuaXacThucVnpayReturn,
} from "@/features/order/services/orders.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatVND } from "@/lib/utils";

export default function VnpayReturnPage() {
  const [dangXacThuc, setDangXacThuc] = useState<boolean>(true);
  const [ketQua, setKetQua] = useState<KetQuaXacThucVnpayReturn | null>(null);
  const [loiHeThong, setLoiHeThong] = useState<string | null>(null);
  const [dangTaoLaiLink, setDangTaoLaiLink] = useState<boolean>(false);

  useEffect(() => {
    async function kiemTraKetQuaVnpay() {
      const queryStr =
        typeof window !== "undefined" ? window.location.search : "";

      if (!queryStr || !queryStr.includes("vnp_SecureHash")) {
        setLoiHeThong("Thiếu tham số xác thực thanh toán từ cổng VNPay.");
        setDangXacThuc(false);
        return;
      }

      try {
        const res = await xacThucVnpayReturnApi(queryStr);
        setKetQua(res);
      } catch (error) {
        setLoiHeThong(layThongBaoLoiTuBackend(error));
      } finally {
        setDangXacThuc(false);
      }
    }

    kiemTraKetQuaVnpay();
  }, []);

  async function handleRetryVnpay() {
    if (!ketQua?.donHang?.id) return;
    setDangTaoLaiLink(true);
    try {
      const res = await taoLinkThanhToanVnpayApi(ketQua.donHang.id);
      window.location.href = res.paymentUrl;
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
      setDangTaoLaiLink(false);
    }
  }

  if (dangXacThuc) {
    return (
      <section className="mx-auto max-w-xl px-4 py-20 text-center">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-10 shadow-sm">
          <Loader2
            size={40}
            className="mx-auto animate-spin text-primary"
            aria-hidden="true"
          />
          <h1 className="mt-4 text-xl font-bold text-slate-900">
            Đang xác thực giao dịch VNPay...
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Hệ thống đang xác thực và cập nhật trạng thái thanh toán đơn hàng của bạn.
          </p>
        </div>
      </section>
    );
  }

  const thanhCong = Boolean(ketQua?.thanhCong);

  return (
    <section className="mx-auto max-w-xl px-4 py-12 sm:py-16">
      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-10">
        <div
          className={`mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl ${
            thanhCong
              ? "bg-success-light text-success"
              : "bg-danger-light text-danger"
          }`}
        >
          {thanhCong ? (
            <CheckCircle2 size={34} aria-hidden="true" />
          ) : (
            <XCircle size={34} aria-hidden="true" />
          )}
        </div>

        <p
          className={`text-xs font-semibold uppercase tracking-wider ${
            thanhCong ? "text-primary" : "text-danger"
          }`}
        >
          {thanhCong ? "Thanh toán thành công" : "Thanh toán chưa hoàn tất"}
        </p>

        <h1 className="mt-2 text-2xl font-bold text-slate-900">
          {thanhCong
            ? "Đã xác nhận thanh toán VNPay!"
            : "Giao dịch VNPay không thành công"}
        </h1>

        <p className="mt-2 text-sm text-slate-600">
          {loiHeThong || ketQua?.thongBao}
        </p>

        {ketQua && (
          <div className="mt-6 rounded-2xl bg-slate-50 p-5 text-left text-sm space-y-2">
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Mã đơn hàng:</span>
              <strong className="font-mono text-slate-900">
                {ketQua.maDonHang || "—"}
              </strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Mã giao dịch VNPay:</span>
              <strong className="font-mono text-slate-900">
                {ketQua.maGiaoDich || "—"}
              </strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Số tiền:</span>
              <strong className="text-primary font-bold">
                {formatVND(ketQua.soTien)}
              </strong>
            </div>
            <div className="flex justify-between gap-4">
              <span className="text-slate-600">Mã phản hồi VNPay:</span>
              <strong className="font-mono text-slate-900">
                {ketQua.maPhanHoi || "—"}
              </strong>
            </div>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
          {!thanhCong && ketQua?.donHang?.id && (
            <Button
              type="button"
              loading={dangTaoLaiLink}
              leftIcon={<CreditCard size={16} />}
              onClick={handleRetryVnpay}
            >
              Thanh toán lại qua VNPay
            </Button>
          )}

          {ketQua?.donHang?.id ? (
            <Link
              href={`/orders/${ketQua.donHang.id}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              <Package size={17} aria-hidden="true" />
              <span>Xem chi tiết đơn hàng</span>
            </Link>
          ) : (
            <Link
              href="/orders"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              <Package size={17} aria-hidden="true" />
              <span>Đơn hàng của tôi</span>
            </Link>
          )}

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

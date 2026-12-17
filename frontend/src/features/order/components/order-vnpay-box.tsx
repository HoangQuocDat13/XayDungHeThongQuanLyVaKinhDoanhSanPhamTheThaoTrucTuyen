"use client";

import { useState } from "react";
import { CreditCard, ExternalLink, ShieldCheck } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { taoLinkThanhToanVnpayApi } from "@/features/order/services/orders.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatVND } from "@/lib/utils";
import type { DonHang } from "@/types";

interface OrderVnpayBoxProps {
  order: DonHang;
}

export function OrderVnpayBox({ order }: OrderVnpayBoxProps) {
  const [dangTaoLink, setDangTaoLink] = useState<boolean>(false);

  async function handlePayWithVnpay() {
    setDangTaoLink(true);
    try {
      const ketQua = await taoLinkThanhToanVnpayApi(order.id);
      window.location.href = ketQua.paymentUrl;
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
      setDangTaoLink(false);
    }
  }

  return (
    <section className="rounded-2xl border-2 border-teal-200 bg-primary-50/40 p-6 shadow-xs text-left">
      <div className="flex items-center gap-2 text-base font-bold text-slate-900">
        <CreditCard size={20} className="text-primary" />
        <h2>Thanh toán trực tuyến qua VNPay</h2>
      </div>
      <p className="mt-1.5 text-xs leading-relaxed text-slate-600">
        Đơn hàng <strong>{order.maDonHang}</strong> đang chờ hoàn tất thanh toán với số tiền{" "}
        {/* <strong className="text-primary">{formatVND(order.thanhTien)}</strong>.
        Sau khi hoàn tất trên cổng VNPay, đơn hàng sẽ được cập nhật sang trạng thái{" "}
        <strong>Đã thanh toán</strong> ngay lập tức. */}
      </p>

      {/* <div className="mt-4 rounded-xl border border-slate-200 bg-white p-4 text-xs text-slate-700 space-y-1.5">
        <p className="font-semibold text-slate-900 flex items-center gap-1.5">
          <ShieldCheck size={15} className="text-primary" />
          Thông tin thẻ thanh toán thử nghiệm NCB:
        </p>
        <p>
          Số thẻ: <strong className="font-mono text-slate-900">9704198526191432198</strong> · Tên chủ thẻ:{" "}
          <strong className="font-mono text-slate-900">NGUYEN VAN A</strong>
        </p>
        <p>
          Ngày phát hành: <strong className="font-mono text-slate-900">07/15</strong> · Mã OTP:{" "}
          <strong className="font-mono text-slate-900">123456</strong>
        </p>
      </div> */}

      <div className="mt-4">
        <Button
          type="button"
          fullWidth
          loading={dangTaoLink}
          leftIcon={<ExternalLink size={16} />}
          onClick={handlePayWithVnpay}
        >
          Thanh toán ngay qua cổng VNPay ({formatVND(order.thanhTien)})
        </Button>
      </div>
    </section>
  );
}

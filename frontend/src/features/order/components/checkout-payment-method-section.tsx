"use client";

import { CreditCard, ShieldCheck, Truck } from "lucide-react";
import { cn } from "@/lib/utils";
import type { PhuongThucThanhToan } from "@/types";

interface CheckoutPaymentMethodSectionProps {
  paymentMethod: PhuongThucThanhToan;
  onChange: (method: PhuongThucThanhToan) => void;
}

const PAYMENT_METHODS = [
  {
    id: "COD" as PhuongThucThanhToan,
    title: "Thanh toán khi nhận hàng",
    detail:
      "Kiểm tra kiện hàng khi nhận và thanh toán tiền mặt trực tiếp cho nhân viên giao hàng.",
    icon: Truck,
  },
  {
    id: "TRUYEN_TUYEN" as PhuongThucThanhToan,
    title: "Thanh toán trực tuyến qua VNPay",
    detail:
      "Thanh toán nhanh chóng bằng thẻ ATM nội địa, thẻ quốc tế hoặc ứng dụng ngân hàng qua cổng VNPay.",
    icon: ShieldCheck,
  },
];

export function CheckoutPaymentMethodSection({
  paymentMethod,
  onChange,
}: CheckoutPaymentMethodSectionProps) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
      <div className="mb-6 flex items-center gap-3">
        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
          <CreditCard size={20} aria-hidden="true" />
        </span>
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Phương thức thanh toán
          </h2>
          <p className="text-xs text-slate-600">
            Chọn hình thức thanh toán phù hợp với bạn
          </p>
        </div>
      </div>

      <div className="space-y-3">
        {PAYMENT_METHODS.map((method) => {
          const MethodIcon = method.icon;
          return (
            <label
              key={method.id}
              className={cn(
                "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                paymentMethod === method.id
                  ? "border-primary bg-primary-50/50 ring-1 ring-primary/20"
                  : "border-slate-200 hover:border-slate-300"
              )}
            >
              <input
                type="radio"
                name="phuongThucThanhToan"
                value={method.id}
                checked={paymentMethod === method.id}
                onChange={() => onChange(method.id)}
                className="mt-1 h-4 w-4 accent-teal-700"
              />
              <MethodIcon
                size={18}
                className="mt-0.5 shrink-0 text-primary"
                aria-hidden="true"
              />
              <span>
                <span className="block text-sm font-semibold text-slate-900">
                  {method.title}
                </span>
                <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                  {method.detail}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </section>
  );
}

"use client";

import Image from "next/image";
import { ShieldCheck, Tag } from "lucide-react";
import { Button } from "@/components/ui/button";
import { formatVND, isConfiguredImageHost } from "@/lib/utils";
import type { CartItem } from "@/types";

interface CheckoutSummarySidebarProps {
    items: CartItem[];
    subtotal: number;
    tongSoLuongGioHang: number;
    shipping: number;
    shippingServiceLabel: string;
    dangTinhShip: boolean;
    shippingError?: string | null;
    promoInput: string;
    onPromoInputChange: (val: string) => void;
    onApplyPromo: () => void;
    dangKiemTraMa: boolean;
    couponCode: string | null;
    soTienGiamMa: number;
    finalTotal: number;
    dangDatHang: boolean;
}

export function CheckoutSummarySidebar({
    items,
    subtotal,
    tongSoLuongGioHang,
    shipping,
    shippingServiceLabel,
    dangTinhShip,
    shippingError,
    promoInput,
    onPromoInputChange,
    onApplyPromo,
    dangKiemTraMa,
    couponCode,
    soTienGiamMa,
    finalTotal,
    dangDatHang,
}: CheckoutSummarySidebarProps) {
    return (
        <aside className="lg:col-span-4 h-fit rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-slate-900">
                Chi tiết đơn hàng ({items.length})
            </h2>

            <div className="mt-4 max-h-72 space-y-4 overflow-y-auto pr-1">
                {items.map((item) => (
                    <div key={item.bienTheId} className="flex items-start gap-3">
                        <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                            {item.anhUrl && (
                                <Image
                                    src={item.anhUrl}
                                    alt={item.tenSanPham}
                                    fill
                                    sizes="64px"
                                    unoptimized={!isConfiguredImageHost(item.anhUrl)}
                                    className="object-cover"
                                />
                            )}
                        </div>
                        <div className="min-w-0 flex-1">
                            <p className="line-clamp-2 text-sm font-medium text-slate-900">
                                {item.tenSanPham}
                            </p>
                            <p className="mt-0.5 text-xs text-slate-600">
                                {item.mauSac} · Cỡ {item.kichCo} · SL: {item.soLuong}
                            </p>
                        </div>
                        <p className="shrink-0 text-sm font-semibold text-slate-900">
                            {formatVND(item.gia * item.soLuong)}
                        </p>
                    </div>
                ))}
            </div>

            <div className="mt-6 border-t border-slate-100 pt-4">
                <label
                    htmlFor="checkout-promo"
                    className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 mb-2"
                >
                    <Tag size={14} className="text-primary" aria-hidden="true" />
                    <span>Mã khuyến mãi</span>
                </label>
                <div className="flex gap-2">
                    <input
                        id="checkout-promo"
                        value={promoInput}
                        onChange={(e) => onPromoInputChange(e.target.value)}
                        placeholder="Nhập mã giảm giá..."
                        className="min-h-10 min-w-0 flex-1 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
                    />
                    <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        loading={dangKiemTraMa}
                        onClick={onApplyPromo}
                    >
                        Áp dụng
                    </Button>
                </div>
            </div>

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
                <div className="flex justify-between gap-4 text-slate-600">
                    <span>Tiền hàng ({tongSoLuongGioHang} món)</span>
                    <span className="font-medium text-slate-900">
                        {formatVND(subtotal)}
                    </span>
                </div>
                <div className="flex justify-between gap-4 text-slate-600">
                    <div>
                        <span>Phí vận chuyển</span>
                        <p className="text-[11px] text-teal-700 font-medium mt-0.5">
                            {dangTinhShip
                                ? "Đang tính phí vận chuyển..."
                                : shippingError
                                    ? shippingError
                                    : shippingServiceLabel}
                        </p>
                    </div>
                    <span className="font-medium text-slate-900">
                        {dangTinhShip ? "..." : formatVND(shipping)}
                    </span>
                </div>
                {soTienGiamMa > 0 && (
                    <div className="flex justify-between gap-4 text-success font-medium">
                        <span>Khuyến mãi ({couponCode})</span>
                        <span>-{formatVND(soTienGiamMa)}</span>
                    </div>
                )}
                <div className="flex justify-between gap-4 border-t border-slate-100 pt-4 text-base font-bold text-slate-900">
                    <span>Tổng thanh toán</span>
                    <span className="text-primary text-lg">{formatVND(finalTotal)}</span>
                </div>
            </div>

            <Button
                type="submit"
                fullWidth
                size="lg"
                loading={dangDatHang}
                className="mt-6"
            >
                Xác nhận đặt hàng
            </Button>

            <p className="mt-4 flex items-start gap-2 text-xs leading-relaxed text-slate-600">
                <ShieldCheck
                    size={16}
                    className="mt-0.5 shrink-0 text-primary"
                    aria-hidden="true"
                />
                <span>
                    Đơn hàng của bạn được bảo mật và ghi nhận trực tiếp vào hệ thống.
                </span>
            </p>
        </aside>
    );
}
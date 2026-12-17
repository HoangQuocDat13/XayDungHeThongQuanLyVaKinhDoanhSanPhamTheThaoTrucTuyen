"use client";

import { AlertTriangle, MapPin, Truck } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { GhnAddressSelector } from "@/features/order/components/ghn-address-selector";
import { DIA_CHI_KHO_SPORTZONE } from "@/features/order/services/orders.service";
import { cn, formatDiaChi } from "@/lib/utils";
import type { DiaChi } from "@/types";

export interface CheckoutAddressFormValues {
    tenNguoiNhan: string;
    soDienThoaiNhan: string;
    duong: string;
    phuong: string;
    quan: string;
    thanhPho: string;
    maTinhGhn: number | null;
    maQuanGhn: number | null;
    maPhuongGhn: string | null;
    ghiChu: string;
}

interface CheckoutAddressSectionProps {
    savedAddresses: DiaChi[];
    selectedAddressId: string;
    onSelectAddressId: (id: string) => void;
    form: CheckoutAddressFormValues;
    onFormChange: (nextForm: CheckoutAddressFormValues) => void;
    formError: string | null;
}

export function CheckoutAddressSection({
    savedAddresses,
    selectedAddressId,
    onSelectAddressId,
    form,
    onFormChange,
    formError,
}: CheckoutAddressSectionProps) {
    return (
        <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-6 flex items-center gap-3">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                    <MapPin size={20} aria-hidden="true" />
                </span>
                <div>
                    <h2 className="text-base font-bold text-slate-900">
                        Địa chỉ nhận hàng
                    </h2>
                    <p className="text-xs text-slate-600">
                        Kho xuất hàng: <strong>{DIA_CHI_KHO_SPORTZONE}</strong>
                    </p>
                </div>
            </div>

            {savedAddresses.length > 0 && (
                <div className="mb-6 grid gap-3 sm:grid-cols-2">
                    {savedAddresses.map((addr) => {
                        const thieuMaGhn = !addr.maQuanGhn || !addr.maPhuongGhn;
                        return (
                            <label
                                key={addr.id}
                                className={cn(
                                    "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                                    selectedAddressId === addr.id
                                        ? "border-primary bg-primary-50/50 ring-1 ring-primary/20"
                                        : "border-slate-200 hover:border-slate-300"
                                )}
                            >
                                <input
                                    type="radio"
                                    name="savedAddress"
                                    checked={selectedAddressId === addr.id}
                                    onChange={() => onSelectAddressId(addr.id)}
                                    className="mt-1 h-4 w-4 accent-teal-700"
                                />
                                <span className="min-w-0 text-sm">
                                    <span className="flex flex-wrap items-center gap-2 font-semibold text-slate-900">
                                        {addr.tenNguoiNhan} · {addr.soDienThoai}
                                        {addr.macDinh && (
                                            <span className="rounded-full bg-teal-100 px-2 py-0.5 text-[11px] font-medium text-teal-800">
                                                Mặc định
                                            </span>
                                        )}
                                    </span>
                                    <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                                        {formatDiaChi(
                                            addr.duong,
                                            addr.phuong,
                                            addr.quan,
                                            addr.thanhPho
                                        )}
                                    </span>
                                    {thieuMaGhn && (
                                        <span className="mt-1.5 inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                                            <AlertTriangle size={12} />
                                            Chưa có mã GHN — hãy sửa ở Sổ địa chỉ hoặc nhập địa chỉ mới
                                        </span>
                                    )}
                                </span>
                            </label>
                        );
                    })}

                    <label
                        className={cn(
                            "flex cursor-pointer items-center gap-3 rounded-xl border p-4 transition",
                            selectedAddressId === "NEW"
                                ? "border-primary bg-primary-50/50 ring-1 ring-primary/20"
                                : "border-slate-200 hover:border-slate-300"
                        )}
                    >
                        <input
                            type="radio"
                            name="savedAddress"
                            checked={selectedAddressId === "NEW"}
                            onChange={() => onSelectAddressId("NEW")}
                            className="h-4 w-4 accent-teal-700"
                        />
                        <span className="text-sm font-semibold text-slate-900">
                            + Giao đến địa chỉ mới khác
                        </span>
                    </label>
                </div>
            )}

            {selectedAddressId === "NEW" && (
                <div className="grid gap-4 sm:grid-cols-2">
                    <Input
                        label="Họ và tên người nhận"
                        required
                        value={form.tenNguoiNhan}
                        onChange={(e) =>
                            onFormChange({ ...form, tenNguoiNhan: e.target.value })
                        }
                        placeholder="Nguyễn Văn An"
                        autoComplete="name"
                    />
                    <Input
                        label="Số điện thoại"
                        type="tel"
                        required
                        value={form.soDienThoaiNhan}
                        onChange={(e) =>
                            onFormChange({ ...form, soDienThoaiNhan: e.target.value })
                        }
                        placeholder="0901234567"
                        autoComplete="tel"
                    />
                    <Input
                        label="Số nhà, tên đường"
                        required
                        value={form.duong}
                        onChange={(e) => onFormChange({ ...form, duong: e.target.value })}
                        placeholder="180 Cao Lỗ"
                        wrapperClassName="sm:col-span-2"
                    />
                    <GhnAddressSelector
                        value={{
                            thanhPho: form.thanhPho,
                            quan: form.quan,
                            phuong: form.phuong,
                            maTinhGhn: form.maTinhGhn,
                            maQuanGhn: form.maQuanGhn,
                            maPhuongGhn: form.maPhuongGhn,
                        }}
                        onChange={(ghnVal) =>
                            onFormChange({
                                ...form,
                                thanhPho: ghnVal.thanhPho,
                                quan: ghnVal.quan,
                                phuong: ghnVal.phuong,
                                maTinhGhn: ghnVal.maTinhGhn,
                                maQuanGhn: ghnVal.maQuanGhn,
                                maPhuongGhn: ghnVal.maPhuongGhn,
                            })
                        }
                    />
                </div>
            )}

            {/* <div className="mt-5 rounded-xl border border-teal-200/80 bg-primary-50/40 p-4 text-xs text-slate-700 flex items-start gap-3">
                <Truck size={18} className="mt-0.5 shrink-0 text-primary" />
                <div>
                    <p className="font-semibold text-slate-900">
                        Vận chuyển tiêu chuẩn Giao Hàng Nhanh
                    </p>
                    <p className="mt-1 leading-relaxed text-slate-600">
                        Phí vận chuyển được tính tự động dựa trên khu vực nhận hàng và khối lượng đơn hàng.
                    </p>
                </div>
            </div> */}

            <div className="mt-4">
                <Textarea
                    label="Ghi chú giao hàng"
                    rows={2}
                    value={form.ghiChu}
                    onChange={(e) => onFormChange({ ...form, ghiChu: e.target.value })}
                    placeholder="Ví dụ: Giao trong giờ hành chính, gọi trước khi đến..."
                />
            </div>

            {formError && (
                <p
                    role="alert"
                    className="mt-4 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm font-medium text-danger"
                >
                    {formError}
                </p>
            )}
        </section>
    );
}

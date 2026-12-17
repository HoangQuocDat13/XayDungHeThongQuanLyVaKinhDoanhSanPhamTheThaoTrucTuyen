"use client";

import { Check, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { formatVND } from "@/lib/utils";
import type { TrangThaiDoiTra, YeuCauDoiTra } from "@/types";

interface AdminReturnActionPanelProps {
    request: YeuCauDoiTra;
    coTraHang: boolean;
    dangCapNhat: boolean;
    ghiChu: string;
    daNhapLaiKho: boolean;
    soTienHoan: string;
    onGhiChuChange: (val: string) => void;
    onDaNhapLaiKhoChange: (val: boolean) => void;
    onSoTienHoanChange: (val: string) => void;
    onApplyDecision: (
        trangThaiDich: TrangThaiDoiTra,
        ghiChuMacDinh?: string
    ) => void;
    onClose: () => void;
}

export function AdminReturnActionPanel({
    request,
    coTraHang,
    dangCapNhat,
    ghiChu,
    daNhapLaiKho,
    soTienHoan,
    onGhiChuChange,
    onDaNhapLaiKhoChange,
    onSoTienHoanChange,
    onApplyDecision,
    onClose,
}: AdminReturnActionPanelProps) {
    if (request.trangThai === "CHO_DUYET") {
        return (
            <div className="space-y-4 rounded-2xl border border-amber-200 bg-amber-50/50 p-4 sm:p-6">
                <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                        Bước 1: Phê duyệt hoặc từ chối yêu cầu
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                        Kiểm tra lý do và ảnh minh chứng ở trên trước khi quyết định. Nếu từ chối, vui lòng nhập rõ lý do phản hồi cho khách hàng.
                    </p>
                </div>

                <Textarea
                    label="Ghi chú phản hồi cho khách hàng"
                    rows={3}
                    value={ghiChu}
                    onChange={(e) => onGhiChuChange(e.target.value)}
                    placeholder="Nhập hướng dẫn đóng gói hoặc lý do từ chối (bắt buộc khi từ chối)..."
                />

                <div className="flex flex-wrap justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Đóng
                    </Button>
                    <Button
                        type="button"
                        variant="danger"
                        loading={dangCapNhat}
                        leftIcon={<X size={15} />}
                        onClick={() => onApplyDecision("TU_CHOI")}
                    >
                        Từ chối yêu cầu
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        loading={dangCapNhat}
                        leftIcon={<Check size={15} />}
                        onClick={() =>
                            onApplyDecision(
                                "DA_PHE_DUYET",
                                "Đã phê duyệt yêu cầu. Quý khách vui lòng đóng gói sản phẩm chờ bưu tá đến thu hồi về kho kiểm tra."
                            )
                        }
                    >
                        Phê duyệt yêu cầu
                    </Button>
                </div>
            </div>
        );
    }

    if (request.trangThai === "DANG_XU_LY") {
        return (
            <div className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6">
                <div>
                    <h3 className="text-sm font-semibold text-slate-900">
                        Bước 3: Kiểm tra hàng hoàn &amp; Chốt kết quả
                    </h3>
                    <p className="mt-0.5 text-xs text-slate-600">
                        Hàng hoàn đã về kho. Xác nhận tình trạng hàng để hoàn tất đổi hàng (tự tạo đơn đổi 0đ) hoặc hoàn tiền cho khách.
                    </p>
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center">
                    <Checkbox
                        checked={daNhapLaiKho}
                        onChange={(e) => onDaNhapLaiKhoChange(e.target.checked)}
                        label="Hàng hoàn về còn nguyên vẹn (nhập lại vào tồn kho bán)"
                    />
                    {coTraHang && (
                        <Input
                            label={`Số tiền hoàn trả khách (VND)${
                                request.soTienHoan
                                    ? ` · Đề xuất: ${formatVND(request.soTienHoan)}`
                                    : ""
                            }`}
                            type="number"
                            min={0}
                            value={soTienHoan}
                            onChange={(e) => onSoTienHoanChange(e.target.value)}
                            placeholder="Nhập số tiền hoàn..."
                        />
                    )}
                </div>

                <Textarea
                    label="Ghi chú kết quả kiểm hàng"
                    rows={3}
                    value={ghiChu}
                    onChange={(e) => onGhiChuChange(e.target.value)}
                    placeholder="Nhập kết quả kiểm tra sản phẩm hoặc lý do từ chối nếu hàng không đạt điều kiện..."
                />

                <div className="flex flex-wrap justify-end gap-2">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Đóng
                    </Button>
                    <Button
                        type="button"
                        variant="danger"
                        loading={dangCapNhat}
                        leftIcon={<X size={15} />}
                        onClick={() => onApplyDecision("TU_CHOI")}
                    >
                        Từ chối (hàng không đạt)
                    </Button>
                    <Button
                        type="button"
                        variant="primary"
                        loading={dangCapNhat}
                        leftIcon={<Check size={15} />}
                        onClick={() =>
                            onApplyDecision(
                                "HOAN_TAT",
                                "Kho SportZone đã kiểm tra hàng hoàn đạt yêu cầu và hoàn tất xử lý đổi/trả."
                            )
                        }
                    >
                        Hoàn tất đổi / trả
                    </Button>
                </div>
            </div>
        );
    }

    return (
        <div className="space-y-4">
            {request.ghiChu && (
                <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 text-sm text-slate-700">
                    <span className="block text-xs font-semibold uppercase tracking-wider text-slate-500">
                        Ghi chú phản hồi
                    </span>
                    <p className="mt-1 leading-relaxed">{request.ghiChu}</p>
                </div>
            )}
            <div className="flex justify-end">
                <Button type="button" variant="secondary" onClick={onClose}>
                    Đóng
                </Button>
            </div>
        </div>
    );
}

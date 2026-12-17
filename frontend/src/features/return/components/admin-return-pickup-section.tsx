"use client";

import { CheckCircle2, Clock, RefreshCw, Truck } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
    formatDateTime,
    getTrangThaiThuHoiGhnLabel,
} from "@/lib/utils";
import type { YeuCauDoiTra } from "@/types";

interface AdminReturnPickupSectionProps {
    request: YeuCauDoiTra;
    dangXuLyGhn: boolean;
    onTaoVanDonThuHoi: () => void;
    onDongBoThuHoi: () => void;
}

export function AdminReturnPickupSection({
    request,
    dangXuLyGhn,
    onTaoVanDonThuHoi,
    onDongBoThuHoi,
}: AdminReturnPickupSectionProps) {
    if (
        request.trangThai === "CHO_DUYET" ||
        (!request.maVanDonThuHoi && request.trangThai !== "DA_PHE_DUYET")
    ) {
        return null;
    }

    return (
        <div className="space-y-3 rounded-2xl border border-teal-200 bg-primary-50/40 p-4">
            <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-primary">
                        <Truck size={18} aria-hidden="true" />
                    </span>
                    <div className="space-y-0.5">
                        <p className="text-sm font-semibold text-slate-900">
                            {request.maVanDonThuHoi
                                ? `Vận đơn thu hồi: ${request.maVanDonThuHoi}`
                                : "Bước 2: Tạo vận đơn thu hồi sản phẩm về kho"}
                        </p>
                        <p className="text-xs text-slate-700">
                            {request.maVanDonThuHoi
                                ? `Trạng thái hiện tại: ${getTrangThaiThuHoiGhnLabel(request.trangThaiThuHoi)}`
                                : "Tạo vận đơn để bưu tá đến địa chỉ khách lấy hàng hoàn về kho kiểm tra."}
                        </p>
                    </div>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                    {!request.maVanDonThuHoi ? (
                        <Button
                            size="sm"
                            variant="primary"
                            loading={dangXuLyGhn}
                            leftIcon={<Truck size={15} />}
                            onClick={onTaoVanDonThuHoi}
                        >
                            Tạo vận đơn thu hồi
                        </Button>
                    ) : (
                        request.trangThai === "DA_PHE_DUYET" && (
                            <Button
                                size="sm"
                                variant="outline"
                                loading={dangXuLyGhn}
                                leftIcon={<RefreshCw size={14} />}
                                onClick={onDongBoThuHoi}
                            >
                                Đồng bộ trạng thái
                            </Button>
                        )
                    )}
                </div>
            </div>

            {request.lichSuThuHoi && request.lichSuThuHoi.length > 0 && (
                <ol className="space-y-3 rounded-xl border border-slate-200/80 bg-white p-4">
                    {request.lichSuThuHoi.map((entry, idx) => {
                        const isLatest =
                            idx === (request.lichSuThuHoi?.length ?? 0) - 1;
                        return (
                            <li
                                key={`${entry.trangThai}-${entry.thoiDiem}-${idx}`}
                                className="flex items-start gap-3"
                            >
                                <span
                                    className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${
                                        isLatest
                                            ? "bg-teal-100 text-primary"
                                            : "bg-slate-100 text-slate-500"
                                    }`}
                                >
                                    {isLatest ? (
                                        <CheckCircle2 size={14} />
                                    ) : (
                                        <Clock size={13} />
                                    )}
                                </span>
                                <div className="min-w-0 flex-1">
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <span className="text-sm font-semibold text-slate-900">
                                            {getTrangThaiThuHoiGhnLabel(entry.trangThai)}
                                        </span>
                                        <span className="text-xs text-slate-600">
                                            {formatDateTime(entry.thoiDiem)}
                                        </span>
                                    </div>
                                    {entry.moTa && (
                                        <p className="mt-0.5 text-xs text-slate-600">
                                            {entry.moTa}
                                        </p>
                                    )}
                                </div>
                            </li>
                        );
                    })}
                </ol>
            )}
        </div>
    );
}

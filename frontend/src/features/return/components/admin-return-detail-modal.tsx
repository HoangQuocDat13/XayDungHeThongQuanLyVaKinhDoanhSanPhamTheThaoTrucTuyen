"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
    ArrowRight,
    ExternalLink,
    Landmark,
    PackageCheck,
    UserCheck,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Modal } from "@/components/ui/modal";
import { AdminReturnActionPanel } from "@/features/return/components/admin-return-action-panel";
import { AdminReturnPickupSection } from "@/features/return/components/admin-return-pickup-section";
import {
    capNhatTrangThaiDoiTraAdminApi,
    dongBoTrangThaiThuHoiGhnAdminApi,
    taoVanDonThuHoiGhnAdminApi,
} from "@/features/return/services/returns.service";
import type { NguoiDungAdmin } from "@/features/user/services/users.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
    formatDateTime,
    getLoaiDoiTraLabel,
    getTrangThaiDoiTraLabel,
    getTrangThaiDoiTraVariant,
    getTrangThaiDonLabel,
    getTrangThaiDonVariant,
    isConfiguredImageHost,
} from "@/lib/utils";
import type { TrangThaiDoiTra, YeuCauDoiTra } from "@/types";

interface AdminReturnDetailModalProps {
    selectedRequest: YeuCauDoiTra | null;
    staffMembers?: NguoiDungAdmin[];
    onClose: () => void;
    onUpdated: (updatedRequest: YeuCauDoiTra) => void;
}

export function AdminReturnDetailModal({
    selectedRequest,
    onClose,
    onUpdated,
}: AdminReturnDetailModalProps) {
    const [dangCapNhat, setDangCapNhat] = useState<boolean>(false);
    const [dangXuLyGhn, setDangXuLyGhn] = useState<boolean>(false);
    const [ghiChu, setGhiChu] = useState<string>("");
    const [daNhapLaiKho, setDaNhapLaiKho] = useState<boolean>(true);
    const [soTienHoan, setSoTienHoan] = useState<string>("");

    useEffect(() => {
        if (!selectedRequest) return;
        setGhiChu(selectedRequest.ghiChu ?? "");
        setDaNhapLaiKho(selectedRequest.daNhapLaiKho ?? true);
        setSoTienHoan(
            selectedRequest.soTienHoan !== null &&
            selectedRequest.soTienHoan !== undefined
                ? String(selectedRequest.soTienHoan)
                : ""
        );
    }, [selectedRequest]);

    async function handleTaoVanDonThuHoi() {
        if (!selectedRequest) return;
        setDangXuLyGhn(true);
        try {
            const ketQua = await taoVanDonThuHoiGhnAdminApi(selectedRequest.id);
            onUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error: unknown) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLyGhn(false);
        }
    }

    async function handleDongBoThuHoi() {
        if (!selectedRequest) return;
        setDangXuLyGhn(true);
        try {
            const ketQua = await dongBoTrangThaiThuHoiGhnAdminApi(selectedRequest.id);
            onUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error: unknown) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLyGhn(false);
        }
    }

    async function applyDecision(
        targetStatus: TrangThaiDoiTra,
        fallbackNote?: string
    ) {
        if (!selectedRequest) return;

        const finalNote = ghiChu.trim() || (fallbackNote ?? "");

        if (targetStatus === "TU_CHOI" && ghiChu.trim().length < 5) {
            toast.error(
                "Vui lòng nhập lý do từ chối (tối thiểu 5 ký tự) để thông báo cho khách hàng."
            );
            return;
        }

        setDangCapNhat(true);
        try {
            const ketQua = await capNhatTrangThaiDoiTraAdminApi(selectedRequest.id, {
                trangThai: targetStatus,
                ghiChu: finalNote,
                daNhapLaiKho,
                soTienHoan:
                    soTienHoan.trim() !== "" && Number(soTienHoan) >= 0
                        ? Number(soTienHoan)
                        : null,
            });

            onUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error: unknown) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangCapNhat(false);
        }
    }

    const proofUrls = selectedRequest
        ? selectedRequest.minhChung
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

    const coTraHang = Boolean(
        selectedRequest?.chiTiet?.some((c) => c.loai === "TRA_HANG")
    );

    return (
        <Modal
            open={Boolean(selectedRequest)}
            onClose={onClose}
            size="xl"
            title={
                selectedRequest
                    ? `Xử lý yêu cầu #${selectedRequest.id.slice(0, 8).toUpperCase()}`
                    : "Chi tiết đổi trả"
            }
            description={
                selectedRequest
                    ? `Thuộc đơn hàng ${selectedRequest.donHang?.maDonHang ?? "—"} · Gửi lúc ${formatDateTime(selectedRequest.ngayTao)}`
                    : undefined
            }
        >
            {selectedRequest && (
                <div className="space-y-6">
                    {/* Thanh trạng thái & Người xử lý (chỉ đọc - tự động lấy từ tài khoản thực hiện) */}
                    <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-slate-50/70 px-4 py-3 text-xs">
                        <div className="flex flex-wrap items-center gap-2">
                            <span className="text-slate-600">Trạng thái hiện tại:</span>
                            <Badge
                                variant={getTrangThaiDoiTraVariant(selectedRequest.trangThai)}
                                dot
                            >
                                {getTrangThaiDoiTraLabel(selectedRequest.trangThai)}
                            </Badge>
                        </div>
                        {selectedRequest.nhanVienXuLy && (
                            <span className="inline-flex items-center gap-1.5 font-medium text-slate-700">
                                <UserCheck size={14} className="text-primary" aria-hidden="true" />
                                <span>
                                    Người xử lý:{" "}
                                    <strong className="text-slate-900">
                                        {selectedRequest.nhanVienXuLy.hoTen}
                                    </strong>
                                </span>
                            </span>
                        )}
                    </div>

                    {/* Danh sách sản phẩm yêu cầu đổi / trả */}
                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-900">
                            Sản phẩm yêu cầu đổi / trả ({selectedRequest.chiTiet?.length ?? 0})
                        </h3>
                        <div className="space-y-3">
                            {selectedRequest.chiTiet?.map((detail) => (
                                <div
                                    key={detail.id}
                                    className="space-y-3 rounded-2xl border border-slate-200 bg-white p-4"
                                >
                                    <div className="flex flex-wrap items-center justify-between gap-2">
                                        <Badge
                                            variant={detail.loai === "DOI_HANG" ? "info" : "warning"}
                                        >
                                            {getLoaiDoiTraLabel(detail.loai)} · Số lượng:{" "}
                                            {detail.soLuong}
                                        </Badge>
                                        <span className="font-mono text-xs text-slate-600">
                                            SKU gốc: {detail.bienThe?.sku ?? "—"}
                                        </span>
                                    </div>

                                    <div className="grid grid-cols-1 gap-4 md:grid-cols-11 md:items-center">
                                        <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 md:col-span-5">
                                            <p className="text-xs font-medium text-slate-600">
                                                Sản phẩm đã mua
                                            </p>
                                            <p className="mt-1 text-sm font-semibold text-slate-900">
                                                {detail.bienThe?.sanPham?.ten ?? "Sản phẩm thể thao"}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-700">
                                                Màu: {detail.bienThe?.mauSac} · Cỡ:{" "}
                                                {detail.bienThe?.kichCo}
                                            </p>
                                        </div>

                                        {detail.loai === "DOI_HANG" && detail.bienTheMoi ? (
                                            <>
                                                <div className="flex justify-center md:col-span-1">
                                                    <ArrowRight
                                                        size={18}
                                                        className="text-primary"
                                                        aria-hidden="true"
                                                    />
                                                </div>
                                                <div className="rounded-xl border border-teal-200 bg-teal-50/60 p-3 md:col-span-5">
                                                    <p className="text-xs font-medium text-teal-800">
                                                        Biến thể muốn đổi sang
                                                    </p>
                                                    <p className="mt-1 text-sm font-semibold text-slate-900">
                                                        {detail.bienTheMoi.sanPham?.ten ??
                                                            detail.bienThe?.sanPham?.ten}
                                                    </p>
                                                    <p className="mt-0.5 text-xs text-slate-700">
                                                        SKU: {detail.bienTheMoi.sku} · Màu:{" "}
                                                        {detail.bienTheMoi.mauSac} · Cỡ:{" "}
                                                        {detail.bienTheMoi.kichCo} (Tồn:{" "}
                                                        {detail.bienTheMoi.soLuongTon})
                                                    </p>
                                                </div>
                                            </>
                                        ) : (
                                            <div className="rounded-xl border border-slate-100 bg-slate-50 p-3 md:col-span-6">
                                                <p className="text-xs font-medium text-slate-600">
                                                    Hình thức giải quyết
                                                </p>
                                                <p className="mt-1 text-sm font-medium text-slate-800">
                                                    Hoàn trả sản phẩm về kho &amp; hoàn tiền cho khách hàng
                                                </p>
                                            </div>
                                        )}
                                    </div>
                                </div>
                            ))}
                        </div>
                    </div>

                    {/* Lý do & Ảnh minh chứng */}
                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                                Lý do khách hàng cung cấp
                            </h3>
                            <p className="text-sm leading-relaxed text-slate-800">
                                {selectedRequest.lyDo}
                            </p>
                        </div>

                        <div className="space-y-3 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                                Hình ảnh minh chứng ({proofUrls.length})
                            </h3>
                            {proofUrls.length === 0 ? (
                                <p className="text-sm text-slate-600">
                                    Không có ảnh minh chứng đính kèm.
                                </p>
                            ) : (
                                <div className="flex flex-wrap gap-3">
                                    {proofUrls.map((url, idx) => (
                                        <a
                                            key={`${url}-${idx}`}
                                            href={url}
                                            target="_blank"
                                            rel="noreferrer"
                                            className="group relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-white"
                                            aria-label={`Mở ảnh minh chứng ${idx + 1}`}
                                        >
                                            <Image
                                                src={url}
                                                alt={`Minh chứng ${idx + 1}`}
                                                fill
                                                sizes="80px"
                                                unoptimized={!isConfiguredImageHost(url)}
                                                className="object-cover transition-transform group-hover:scale-105"
                                            />
                                            <span className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md bg-slate-900/70 text-white opacity-0 transition-opacity group-hover:opacity-100">
                                                <ExternalLink size={12} aria-hidden="true" />
                                            </span>
                                        </a>
                                    ))}
                                </div>
                            )}
                        </div>
                    </div>

                    {/* Thông tin tài khoản ngân hàng nhận tiền hoàn (nếu khách có trả hàng hoàn tiền) */}
                    {(selectedRequest.tenNganHang ||
                        selectedRequest.soTaiKhoan ||
                        selectedRequest.chuTaiKhoan) && (
                        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2">
                            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                                <Landmark size={14} className="text-primary" aria-hidden="true" />
                                <span>Tài khoản ngân hàng nhận tiền hoàn</span>
                            </div>
                            <div className="grid grid-cols-1 gap-3 text-sm sm:grid-cols-3">
                                <div>
                                    <span className="block text-xs text-slate-500">Ngân hàng</span>
                                    <strong className="text-slate-900">
                                        {selectedRequest.tenNganHang || "—"}
                                    </strong>
                                </div>
                                <div>
                                    <span className="block text-xs text-slate-500">Số tài khoản</span>
                                    <strong className="font-mono text-slate-900">
                                        {selectedRequest.soTaiKhoan || "—"}
                                    </strong>
                                </div>
                                <div>
                                    <span className="block text-xs text-slate-500">Chủ tài khoản</span>
                                    <strong className="text-slate-900">
                                        {selectedRequest.chuTaiKhoan || "—"}
                                    </strong>
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Thông tin vận đơn thu hồi & Lịch sử vận chuyển thu hồi */}
                    <AdminReturnPickupSection
                        request={selectedRequest}
                        dangXuLyGhn={dangXuLyGhn}
                        onTaoVanDonThuHoi={handleTaoVanDonThuHoi}
                        onDongBoThuHoi={handleDongBoThuHoi}
                    />

                    {/* Đơn hàng đổi mới đã tạo tự động */}
                    {selectedRequest.donHangDoi && (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-emerald-200 bg-emerald-50/70 p-4">
                            <div className="flex items-start gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-emerald-100 text-emerald-700">
                                    <PackageCheck size={18} aria-hidden="true" />
                                </span>
                                <div className="space-y-1">
                                    <p className="text-sm font-semibold text-slate-900">
                                        Đã tạo đơn hàng đổi:{" "}
                                        <span className="font-mono text-primary">
                                            {selectedRequest.donHangDoi.maDonHang}
                                        </span>
                                    </p>
                                    <div className="flex flex-wrap items-center gap-2 text-xs text-slate-700">
                                        <Badge
                                            size="sm"
                                            variant={getTrangThaiDonVariant(
                                                selectedRequest.donHangDoi.trangThai
                                            )}
                                        >
                                            {getTrangThaiDonLabel(
                                                selectedRequest.donHangDoi.trangThai
                                            )}
                                        </Badge>
                                        <span>Thanh toán: 0 đ</span>
                                    </div>
                                </div>
                            </div>
                            <Link
                                href="/admin/orders"
                                onClick={onClose}
                                className="inline-flex min-h-9 items-center gap-1.5 rounded-xl bg-primary px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-primary-dark"
                            >
                                <span>Đi tới quản lý đơn hàng</span>
                                <ArrowRight size={14} aria-hidden="true" />
                            </Link>
                        </div>
                    )}

                    {/* Khối hành động theo đúng bước hiện tại */}
                    <AdminReturnActionPanel
                        request={selectedRequest}
                        coTraHang={coTraHang}
                        dangCapNhat={dangCapNhat}
                        ghiChu={ghiChu}
                        daNhapLaiKho={daNhapLaiKho}
                        soTienHoan={soTienHoan}
                        onGhiChuChange={setGhiChu}
                        onDaNhapLaiKhoChange={setDaNhapLaiKho}
                        onSoTienHoanChange={setSoTienHoan}
                        onApplyDecision={applyDecision}
                        onClose={onClose}
                    />
                </div>
            )}
        </Modal>
    );
}

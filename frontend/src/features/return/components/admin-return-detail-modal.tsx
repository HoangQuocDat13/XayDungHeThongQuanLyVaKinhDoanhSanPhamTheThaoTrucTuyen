"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import {
    ArrowRight,
    Check,
    ExternalLink,
    Landmark,
    PackageCheck,
    RefreshCw,
    RotateCcw,
    Truck,
    X,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
    capNhatTrangThaiDoiTraAdminApi,
    dongBoTrangThaiThuHoiGhnAdminApi,
    taoVanDonThuHoiGhnAdminApi,
} from "@/features/return/services/returns.service";
import type { NguoiDungAdmin } from "@/features/user/services/users.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
    formatDateTime,
    formatVND,
    getLoaiDoiTraLabel,
    getTrangThaiDonLabel,
    getTrangThaiDonVariant,
    getTrangThaiGhnLabel,
    isConfiguredImageHost,
} from "@/lib/utils";
import type { TrangThaiDoiTra, YeuCauDoiTra } from "@/types";

const NEXT_RETURN_STATUS_OPTIONS: Record<
    TrangThaiDoiTra,
    { value: TrangThaiDoiTra; label: string }[]
> = {
    CHO_DUYET: [
        { value: "CHO_DUYET", label: "Chờ duyệt" },
        { value: "DA_PHE_DUYET", label: "Đã phê duyệt" },
        { value: "TU_CHOI", label: "Từ chối yêu cầu" },
    ],
    DA_PHE_DUYET: [
        { value: "DA_PHE_DUYET", label: "Đã phê duyệt" },
        { value: "DANG_XU_LY", label: "Đang xử lý tại kho" },
        { value: "HOAN_TAT", label: "Hoàn tất đổi / trả" },
        { value: "TU_CHOI", label: "Từ chối yêu cầu" },
    ],
    DANG_XU_LY: [
        { value: "DANG_XU_LY", label: "Đang xử lý tại kho" },
        { value: "HOAN_TAT", label: "Hoàn tất đổi / trả" },
        { value: "TU_CHOI", label: "Từ chối yêu cầu" },
    ],
    HOAN_TAT: [{ value: "HOAN_TAT", label: "Hoàn tất đổi / trả" }],
    TU_CHOI: [{ value: "TU_CHOI", label: "Từ chối yêu cầu" }],
};

interface AdminReturnDetailModalProps {
    selectedRequest: YeuCauDoiTra | null;
    staffMembers: NguoiDungAdmin[];
    onClose: () => void;
    onUpdated: (updatedRequest: YeuCauDoiTra) => void;
}

export function AdminReturnDetailModal({
    selectedRequest,
    staffMembers,
    onClose,
    onUpdated,
}: AdminReturnDetailModalProps) {
    const [dangCapNhat, setDangCapNhat] = useState<boolean>(false);
    const [dangXuLyGhn, setDangXuLyGhn] = useState<boolean>(false);
    const [form, setForm] = useState({
        trangThai: "CHO_DUYET" as TrangThaiDoiTra,
        nhanVienId: "",
        ghiChu: "",
        daNhapLaiKho: true,
        soTienHoan: "",
    });

    useEffect(() => {
        if (!selectedRequest) return;
        setForm({
            trangThai: selectedRequest.trangThai,
            nhanVienId:
                selectedRequest.nhanVienXuLyId ?? staffMembers[0]?.id ?? "",
            ghiChu: selectedRequest.ghiChu ?? "",
            daNhapLaiKho: selectedRequest.daNhapLaiKho ?? true,
            soTienHoan:
                selectedRequest.soTienHoan !== null &&
                selectedRequest.soTienHoan !== undefined
                    ? String(selectedRequest.soTienHoan)
                    : "",
        });
    }, [selectedRequest, staffMembers]);

    async function handleTaoVanDonThuHoi() {
        if (!selectedRequest) return;
        setDangXuLyGhn(true);
        try {
            const ketQua = await taoVanDonThuHoiGhnAdminApi(selectedRequest.id);
            onUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error) {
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
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLyGhn(false);
        }
    }

    async function applyDecision(
        targetStatus: TrangThaiDoiTra,
        customNote?: string
    ) {
        if (!selectedRequest) return;

        const finalNote =
            customNote !== undefined ? customNote.trim() : form.ghiChu.trim();

        setDangCapNhat(true);
        try {
            const ketQua = await capNhatTrangThaiDoiTraAdminApi(selectedRequest.id, {
                trangThai: targetStatus,
                nhanVienXuLyId: form.nhanVienId !== "" ? form.nhanVienId : null,
                ghiChu: finalNote,
                daNhapLaiKho: form.daNhapLaiKho,
                soTienHoan:
                    form.soTienHoan.trim() !== "" && Number(form.soTienHoan) >= 0
                        ? Number(form.soTienHoan)
                        : null,
            });

            setForm((prev) => ({
                ...prev,
                trangThai: targetStatus,
                ghiChu: finalNote,
            }));
            onUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangCapNhat(false);
        }
    }

    function handleSaveForm(event: React.FormEvent) {
        event.preventDefault();
        applyDecision(form.trangThai);
    }

    const proofUrls = selectedRequest
        ? selectedRequest.minhChung
            .split(",")
            .map((s) => s.trim())
            .filter(Boolean)
        : [];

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
                    {selectedRequest.trangThai === "CHO_DUYET" && (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-amber-200 bg-amber-50/80 p-4">
                            <div className="flex items-center gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                                    <RotateCcw size={18} aria-hidden="true" />
                                </span>
                                <div>
                                    <p className="text-sm font-semibold text-slate-900">
                                        Yêu cầu đang chờ phê duyệt
                                    </p>
                                    <p className="text-xs text-slate-700">
                                        Kiểm tra hình ảnh minh chứng bên dưới trước khi phê duyệt hoặc từ chối.
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    size="sm"
                                    variant="primary"
                                    loading={dangCapNhat}
                                    leftIcon={<Check size={15} />}
                                    onClick={() =>
                                        applyDecision(
                                            "DA_PHE_DUYET",
                                            form.ghiChu ||
                                            "Đã phê duyệt yêu cầu. Quý khách vui lòng đóng gói sản phẩm gửi về kho SportZone."
                                        )
                                    }
                                >
                                    Phê duyệt ngay
                                </Button>
                                <Button
                                    size="sm"
                                    variant="danger"
                                    loading={dangCapNhat}
                                    leftIcon={<X size={15} />}
                                    onClick={() =>
                                        applyDecision(
                                            "TU_CHOI",
                                            form.ghiChu ||
                                            "Rất tiếc yêu cầu chưa đáp ứng điều kiện đổi trả do thiếu minh chứng hợp lệ."
                                        )
                                    }
                                >
                                    Từ chối
                                </Button>
                            </div>
                        </div>
                    )}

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

                    {/* Thông tin thu hồi hàng hoàn qua GHN */}
                    {(selectedRequest.maVanDonThuHoi ||
                        selectedRequest.trangThai === "CHO_DUYET" ||
                        selectedRequest.trangThai === "DA_PHE_DUYET") && (
                        <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-primary-50/40 p-4">
                            <div className="flex items-start gap-3">
                                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-100 text-primary">
                                    <Truck size={18} aria-hidden="true" />
                                </span>
                                <div className="space-y-0.5">
                                    <p className="text-sm font-semibold text-slate-900">
                                        {selectedRequest.maVanDonThuHoi
                                            ? `Vận đơn thu hồi: ${selectedRequest.maVanDonThuHoi}`
                                            : "Thu hồi sản phẩm về kho"}
                                    </p>
                                    <p className="text-xs text-slate-700">
                                        {selectedRequest.maVanDonThuHoi
                                            ? `Trạng thái thu hồi: ${getTrangThaiGhnLabel(selectedRequest.trangThaiThuHoi)}`
                                            : "Tạo vận đơn để bưu tá đến địa chỉ khách lấy hàng hoàn về kho kiểm tra."}
                                    </p>
                                </div>
                            </div>
                            <div className="flex flex-wrap items-center gap-2">
                                {!selectedRequest.maVanDonThuHoi ? (
                                    <Button
                                        size="sm"
                                        variant="primary"
                                        loading={dangXuLyGhn}
                                        leftIcon={<Truck size={15} />}
                                        onClick={handleTaoVanDonThuHoi}
                                    >
                                        Tạo vận đơn thu hồi
                                    </Button>
                                ) : (
                                    selectedRequest.trangThai !== "HOAN_TAT" &&
                                    selectedRequest.trangThai !== "TU_CHOI" && (
                                        <Button
                                            size="sm"
                                            variant="outline"
                                            loading={dangXuLyGhn}
                                            leftIcon={<RefreshCw size={14} />}
                                            onClick={handleDongBoThuHoi}
                                        >
                                            Đồng bộ trạng thái
                                        </Button>
                                    )
                                )}
                            </div>
                        </div>
                    )}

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

                    {/* Thông tin tài khoản ngân hàng nhận tiền hoàn */}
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

                    <form
                        onSubmit={handleSaveForm}
                        className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6"
                    >
                        <h3 className="text-sm font-semibold text-slate-900">
                            Cập nhật tiến trình &amp; Ghi chú xử lý
                        </h3>

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                            <Select
                                label="Trạng thái xử lý"
                                disabled={
                                    selectedRequest.trangThai === "HOAN_TAT" ||
                                    selectedRequest.trangThai === "TU_CHOI"
                                }
                                value={form.trangThai}
                                onChange={(e) =>
                                    setForm({
                                        ...form,
                                        trangThai: e.target.value as TrangThaiDoiTra,
                                    })
                                }
                                options={
                                    NEXT_RETURN_STATUS_OPTIONS[
                                        selectedRequest.trangThai
                                    ]
                                }
                            />
                            {staffMembers.length > 0 && (
                                <Select
                                    label="Nhân viên phụ trách"
                                    value={form.nhanVienId}
                                    onChange={(e) =>
                                        setForm({ ...form, nhanVienId: e.target.value })
                                    }
                                    options={staffMembers.map((staff) => ({
                                        value: staff.id,
                                        label: `${staff.hoTen} (${staff.vaiTro === "QUAN_TRI_VIEN"
                                            ? "Quản trị viên"
                                            : "Nhân viên"
                                            })`,
                                    }))}
                                />
                            )}
                        </div>

                        <Textarea
                            label="Ghi chú phản hồi cho khách hàng"
                            rows={3}
                            value={form.ghiChu}
                            onChange={(e) => setForm({ ...form, ghiChu: e.target.value })}
                            placeholder="Nhập hướng dẫn gửi hàng hoặc kết quả kiểm tra sản phẩm..."
                        />

                        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 items-center pt-1">
                            <Checkbox
                                disabled={selectedRequest.trangThai === "HOAN_TAT"}
                                checked={form.daNhapLaiKho}
                                onChange={(e) =>
                                    setForm({ ...form, daNhapLaiKho: e.target.checked })
                                }
                                label="Hàng hoàn về còn nguyên vẹn (Nhập lại vào tồn kho bán khi hoàn tất)"
                            />
                            {selectedRequest.chiTiet?.some((c) => c.loai === "TRA_HANG") && (
                                <Input
                                    label={`Số tiền hoàn trả khách (VND)${
                                        selectedRequest.soTienHoan
                                            ? ` · Đề xuất: ${formatVND(selectedRequest.soTienHoan)}`
                                            : ""
                                    }`}
                                    type="number"
                                    min={0}
                                    disabled={selectedRequest.trangThai === "HOAN_TAT"}
                                    value={form.soTienHoan}
                                    onChange={(e) =>
                                        setForm({ ...form, soTienHoan: e.target.value })
                                    }
                                    placeholder="Nhập số tiền hoàn..."
                                />
                            )}
                        </div>

                        <div className="flex flex-wrap justify-end gap-2 pt-2">
                            <Button type="button" variant="secondary" onClick={onClose}>
                                Đóng
                            </Button>
                            <Button type="submit" loading={dangCapNhat}>
                                Lưu cập nhật
                            </Button>
                        </div>
                    </form>
                </div>
            )}
        </Modal>
    );
}
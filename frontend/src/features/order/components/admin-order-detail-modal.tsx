"use client";

import Image from "next/image";
import { useEffect, useState } from "react";
import {
    AlertTriangle,
    CheckCircle2,
    Clock,
    MapPin,
    Package,
    Phone,
    RefreshCw,
    Truck,
    User,
    XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
    capNhatTrangThaiDonAdminApi,
    dongBoTrangThaiGhnAdminApi,
    kiemTraYeuCauHuyDon,
    phanHoiYeuCauHuyDonAdminApi,
    taoVanDonGhnAdminApi,
} from "@/features/order/services/orders.service";
import { capNhatThanhToanAdminApi } from "@/features/payment/services/payments.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
    formatDateTime,
    formatVND,
    getPhuongThucThanhToanLabel,
    getTrangThaiDonLabel,
    getTrangThaiDonVariant,
    getTrangThaiGhnLabel,
    getTrangThaiThanhToanLabel,
    getTrangThaiThanhToanVariant,
    isConfiguredImageHost,
} from "@/lib/utils";
import type { DonHang, TrangThaiDon } from "@/types";

export const NEXT_STATUS_OPTIONS: Record<TrangThaiDon, TrangThaiDon[]> = {
    CHO_XAC_NHAN: ["DANG_CHUAN_BI", "DA_HUY"],
    DANG_CHUAN_BI: ["DANG_VAN_CHUYEN", "DA_HUY"],
    DANG_VAN_CHUYEN: ["DA_HUY"],
    HOAN_THANH: [],
    DA_HUY: [],
};

interface AdminOrderDetailModalProps {
    order: DonHang | null;
    onClose: () => void;
    onOrderUpdated: (updatedOrder: DonHang) => void;
}

export function AdminOrderDetailModal({
    order,
    onClose,
    onOrderUpdated,
}: AdminOrderDetailModalProps) {
    const [nextStatus, setNextStatus] = useState<TrangThaiDon>("DANG_CHUAN_BI");
    const [note, setNote] = useState<string>("");
    const [ghiChuPhanHoiHuy, setGhiChuPhanHoiHuy] = useState<string>("");
    const [dangCapNhat, setDangCapNhat] = useState<boolean>(false);
    const [dangXuLyGhn, setDangXuLyGhn] = useState<boolean>(false);

    useEffect(() => {
        if (!order) return;
        const allowed = NEXT_STATUS_OPTIONS[order.trangThai];
        setNextStatus(allowed[0] ?? order.trangThai);
        setNote("");
        setGhiChuPhanHoiHuy("");
    }, [order?.id, order?.trangThai]);

    async function handleUpdateStatus(e: React.FormEvent) {
        e.preventDefault();
        if (!order) return;

        const allowed = NEXT_STATUS_OPTIONS[order.trangThai];
        if (!allowed.includes(nextStatus)) {
            toast.error("Trạng thái chuyển tiếp không hợp lệ theo quy trình đơn hàng.");
            return;
        }
        if (nextStatus === "DA_HUY" && note.trim().length < 5) {
            toast.error("Vui lòng nhập lý do hủy đơn (tối thiểu 5 ký tự) để thông báo cho khách hàng.");
            return;
        }

        setDangCapNhat(true);
        try {
            const ketQua = await capNhatTrangThaiDonAdminApi(order.id, {
                trangThai: nextStatus,
                ghiChu: note.trim(),
            });
            onOrderUpdated(ketQua.duLieu);
            setNote("");
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangCapNhat(false);
        }
    }

    async function handleConfirmPaymentQuick() {
        if (!order?.thanhToan) return;

        setDangCapNhat(true);
        try {
            const ketQua = await capNhatThanhToanAdminApi(order.thanhToan.id, {
                trangThai: "DA_THANH_TOAN",
                maGiaoDich: order.thanhToan.maGiaoDich ?? `MANUAL-${order.maDonHang}`,
            });
            onOrderUpdated(ketQua.duLieu);
            toast.success("Đã xác nhận nhận tiền thanh toán thành công!");
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangCapNhat(false);
        }
    }

    async function handleRespondCancelRequest(chapNhan: boolean) {
        if (!order) return;

        setDangCapNhat(true);
        try {
            const ketQua = await phanHoiYeuCauHuyDonAdminApi(order.id, {
                chapNhan,
                ghiChu: ghiChuPhanHoiHuy.trim(),
            });
            onOrderUpdated(ketQua.duLieu);
            setGhiChuPhanHoiHuy("");
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangCapNhat(false);
        }
    }

    async function handleCreateGhnOrder() {
        if (!order) return;
        setDangXuLyGhn(true);
        try {
            const ketQua = await taoVanDonGhnAdminApi(order.id);
            onOrderUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLyGhn(false);
        }
    }

    async function handleSyncGhnStatus() {
        if (!order) return;
        setDangXuLyGhn(true);
        try {
            const ketQua = await dongBoTrangThaiGhnAdminApi(order.id);
            onOrderUpdated(ketQua.duLieu);
            toast.info(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangXuLyGhn(false);
        }
    }

    const trangThaiGhnHienTai = (order?.trangThaiVanChuyen ?? "").toLowerCase();
    const daGiaoThanhCongChoKhachXacNhan =
        order?.trangThai === "DANG_VAN_CHUYEN" &&
        trangThaiGhnHienTai === "delivered";
    const daGiaoChoBuuTaDangVanChuyen =
        order?.trangThai === "DANG_VAN_CHUYEN" &&
        Boolean(order?.maVanDon) &&
        !["", "ready_to_pick", "picking", "money_collect_picking"].includes(
            trangThaiGhnHienTai
        );
    const allowedNextStatuses =
        !order || daGiaoThanhCongChoKhachXacNhan || daGiaoChoBuuTaDangVanChuyen
            ? []
            : NEXT_STATUS_OPTIONS[order.trangThai];
    const yeuCauHuy = order ? kiemTraYeuCauHuyDon(order) : null;

    return (
        <Modal
            open={Boolean(order)}
            onClose={onClose}
            size="xl"
            title={order ? `Đơn hàng ${order.maDonHang}` : "Chi tiết đơn hàng"}
            description={
                order ? `Đặt lúc ${formatDateTime(order.ngayTao)}` : undefined
            }
        >
            {order && (
                <div className="space-y-6">
                    {yeuCauHuy?.dangChoDuyetHuy && (
                        <div className="rounded-2xl border-2 border-red-200 bg-red-50/70 p-4 space-y-3">
                            <div className="flex items-start gap-2.5 text-sm font-bold text-danger">
                                <AlertTriangle size={18} className="shrink-0 mt-0.5" />
                                <div>
                                    <p>
                                        Khách hàng gửi yêu cầu xin hủy đơn hàng (Chờ người bán chấp nhận)
                                    </p>
                                    <p className="mt-1 text-xs font-normal text-slate-700">
                                        {yeuCauHuy.ghiChuYeuCau}
                                    </p>
                                </div>
                            </div>

                            <Textarea
                                label="Ghi chú phản hồi của Người bán (tùy chọn)"
                                rows={2}
                                value={ghiChuPhanHoiHuy}
                                onChange={(e) => setGhiChuPhanHoiHuy(e.target.value)}
                                placeholder="Ví dụ: Đồng ý hủy đơn và hoàn tiền / Hoặc: Từ chối vì kiện hàng đã giao cho bưu tá..."
                            />

                            <div className="flex flex-wrap items-center gap-3">
                                <Button
                                    type="button"
                                    variant="danger"
                                    size="sm"
                                    loading={dangCapNhat}
                                    leftIcon={<CheckCircle2 size={15} />}
                                    onClick={() => handleRespondCancelRequest(true)}
                                >
                                    Chấp nhận hủy đơn
                                </Button>
                                <Button
                                    type="button"
                                    variant="outline"
                                    size="sm"
                                    loading={dangCapNhat}
                                    leftIcon={<XCircle size={15} />}
                                    onClick={() => handleRespondCancelRequest(false)}
                                >
                                    Từ chối yêu cầu hủy (Tiếp tục giao)
                                </Button>
                            </div>
                        </div>
                    )}

                    <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                                Thông tin giao hàng
                            </h3>
                            <p className="flex items-center gap-2 text-sm font-semibold text-slate-900">
                                <User size={15} className="shrink-0 text-primary" />
                                {order.tenNguoiNhan}
                            </p>
                            <p className="flex items-center gap-2 text-sm text-slate-700">
                                <Phone size={15} className="shrink-0 text-slate-500" />
                                {order.soDienThoaiNhan}
                            </p>
                            <p className="flex items-start gap-2 text-sm text-slate-700 leading-relaxed">
                                <MapPin size={15} className="mt-0.5 shrink-0 text-slate-500" />
                                <span>{order.diaChiGiaoHang}</span>
                            </p>

                            <div className="mt-3 rounded-xl border border-teal-200 bg-white p-3 text-xs space-y-2">
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span className="inline-flex items-center gap-1.5 font-semibold text-slate-900">
                                        <Truck size={14} className="text-primary" />
                                        Giao Hàng Nhanh
                                    </span>
                                    {order.maVanDon ? (
                                        <Badge size="sm" variant="primary">
                                            Mã: {order.maVanDon}
                                        </Badge>
                                    ) : (
                                        <Badge size="sm" variant="muted">
                                            Chưa tạo vận đơn
                                        </Badge>
                                    )}
                                </div>

                                {order.maVanDon ? (
                                    <>
                                        <p className="text-slate-700">
                                            Trạng thái vận chuyển:{" "}
                                            <strong>
                                                {getTrangThaiGhnLabel(order.trangThaiVanChuyen)}
                                            </strong>
                                        </p>
                                        {order.trangThai !== "HOAN_THANH" &&
                                            order.trangThai !== "DA_HUY" && (
                                                <Button
                                                    type="button"
                                                    size="xs"
                                                    variant="outline"
                                                    loading={dangXuLyGhn}
                                                    leftIcon={<RefreshCw size={13} />}
                                                    onClick={handleSyncGhnStatus}
                                                >
                                                    Đồng bộ trạng thái
                                                </Button>
                                            )}
                                    </>
                                ) : (
                                    (order.trangThai === "CHO_XAC_NHAN" ||
                                        order.trangThai === "DANG_CHUAN_BI") && (
                                        <Button
                                            type="button"
                                            size="xs"
                                            loading={dangXuLyGhn}
                                            leftIcon={<Truck size={13} />}
                                            onClick={handleCreateGhnOrder}
                                        >
                                            Tạo vận đơn &amp; Bàn giao GHN
                                        </Button>
                                    )
                                )}
                            </div>
                        </div>

                        <div className="space-y-2 rounded-2xl border border-slate-200 bg-slate-50/70 p-4">
                            <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                                Thanh toán &amp; Trạng thái
                            </h3>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm text-slate-600">Đơn hàng:</span>
                                <Badge variant={getTrangThaiDonVariant(order.trangThai)} dot>
                                    {getTrangThaiDonLabel(order.trangThai)}
                                </Badge>
                            </div>
                            <p className="text-sm text-slate-700">
                                Phương thức:{" "}
                                <strong className="font-medium text-slate-900">
                                    {getPhuongThucThanhToanLabel(
                                        order.thanhToan?.phuongThuc ?? "COD"
                                    )}
                                </strong>
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                                <span className="text-sm text-slate-600">TT thanh toán:</span>
                                <Badge
                                    size="sm"
                                    variant={getTrangThaiThanhToanVariant(
                                        order.thanhToan?.trangThai ?? "CHUA_THANH_TOAN",
                                        order.thanhToan?.maGiaoDich
                                    )}
                                >
                                    {getTrangThaiThanhToanLabel(
                                        order.thanhToan?.trangThai ?? "CHUA_THANH_TOAN",
                                        order.thanhToan?.maGiaoDich
                                    )}
                                </Badge>
                            </div>
                            {order.thanhToan?.maGiaoDich && (
                                <p className="text-xs font-mono text-slate-600">
                                    Mã GD: {order.thanhToan.maGiaoDich}
                                </p>
                            )}
                            {order.thanhToan?.trangThai === "CHUA_THANH_TOAN" &&
                                order.thanhToan?.maGiaoDich && (
                                    <div className="pt-1">
                                        <Button
                                            type="button"
                                            size="xs"
                                            loading={dangCapNhat}
                                            leftIcon={<CheckCircle2 size={14} />}
                                            onClick={handleConfirmPaymentQuick}
                                        >
                                            Xác nhận đã nhận tiền CK
                                        </Button>
                                    </div>
                                )}
                        </div>
                    </div>

                    {/* Order items */}
                    <div className="space-y-3">
                        <h3 className="text-sm font-semibold text-slate-900">
                            Sản phẩm trong đơn ({order.chiTiet?.length ?? 0})
                        </h3>
                        <div className="divide-y divide-slate-100 rounded-2xl border border-slate-200">
                            {order.chiTiet?.map((line) => {
                                const thumb =
                                    line.bienThe?.anhBienThe ?? line.bienThe?.sanPham?.anhDaiDien;
                                return (
                                    <div
                                        key={line.id}
                                        className="flex flex-wrap items-center justify-between gap-4 p-4"
                                    >
                                        <div className="flex items-center gap-3 min-w-0">
                                            <span className="relative flex h-14 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                                                {thumb ? (
                                                    <Image
                                                        src={thumb}
                                                        alt={line.bienThe?.sanPham?.ten ?? "Sản phẩm"}
                                                        fill
                                                        sizes="56px"
                                                        unoptimized={!isConfiguredImageHost(thumb)}
                                                        className="object-cover"
                                                    />
                                                ) : (
                                                    <Package size={18} className="text-slate-400" />
                                                )}
                                            </span>
                                            <div className="min-w-0">
                                                <p className="font-semibold text-slate-900">
                                                    {line.bienThe?.sanPham?.ten ?? "Sản phẩm thể thao"}
                                                </p>
                                                <p className="mt-0.5 text-xs text-slate-600">
                                                    SKU: {line.bienThe?.sku} · Màu: {line.bienThe?.mauSac}{" "}
                                                    · Cỡ: {line.bienThe?.kichCo}
                                                </p>
                                                <p className="mt-0.5 text-xs text-slate-600">
                                                    Đơn giá: {formatVND(line.gia)} × {line.soLuong}
                                                </p>
                                            </div>
                                        </div>
                                        <p className="font-bold text-slate-900">
                                            {formatVND(line.gia * line.soLuong)}
                                        </p>
                                    </div>
                                );
                            })}
                        </div>

                        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-2 text-sm">
                            <div className="flex justify-between text-slate-700">
                                <span>Tạm tính</span>
                                <span>{formatVND(order.tongTien)}</span>
                            </div>
                            <div className="flex justify-between text-slate-700">
                                <span>Giảm giá khuyến mãi</span>
                                <span>-{formatVND(order.giamGia)}</span>
                            </div>
                            <div className="flex justify-between text-slate-700">
                                <span>Phí vận chuyển</span>
                                <span>
                                    {order.phiVanChuyen === 0
                                        ? "Miễn phí"
                                        : formatVND(order.phiVanChuyen)}
                                </span>
                            </div>
                            <div className="flex justify-between border-t border-slate-200 pt-2 text-base font-bold text-slate-900">
                                <span>Tổng thanh toán</span>
                                <span className="text-primary">
                                    {formatVND(order.thanhTien)}
                                </span>
                            </div>
                        </div>
                    </div>

                    <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
                        <div
                            className={
                                allowedNextStatuses.length > 0
                                    ? "space-y-3 lg:col-span-6"
                                    : "space-y-3 lg:col-span-12"
                            }
                        >
                            <h3 className="text-sm font-semibold text-slate-900">
                                Lịch sử trạng thái đơn hàng
                            </h3>
                            <ol className="space-y-3 rounded-2xl border border-slate-200 p-4">
                                {order.lichSu?.map((entry, idx) => {
                                    const isLatest = idx === (order.lichSu?.length ?? 0) - 1;
                                    const ghiChuSach = (entry.ghiChu ?? "")
                                        .replace("[YEU_CAU_HUY] ", "")
                                        .replace("[TU_CHOI_HUY] ", "")
                                        .replace("[CHAP_NHAN_HUY] ", "");

                                    return (
                                        <li key={entry.id} className="flex items-start gap-3">
                                            <span
                                                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full ${isLatest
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
                                                        {getTrangThaiDonLabel(entry.trangThai)}
                                                    </span>
                                                    <span className="text-xs text-slate-600">
                                                        {formatDateTime(entry.thoiDiem)}
                                                    </span>
                                                </div>
                                                {ghiChuSach && (
                                                    <p className="mt-1 text-xs text-slate-600">
                                                        Ghi chú: {ghiChuSach}
                                                    </p>
                                                )}
                                            </div>
                                        </li>
                                    );
                                })}
                            </ol>
                        </div>

                        {allowedNextStatuses.length > 0 && (
                            <div className="lg:col-span-6">
                                <form
                                    onSubmit={handleUpdateStatus}
                                    className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/70 p-4 sm:p-6"
                                >
                                    <h3 className="text-sm font-semibold text-slate-900">
                                        Cập nhật trạng thái xử lý
                                    </h3>
                                    <Select
                                        label="Trạng thái tiếp theo"
                                        value={nextStatus}
                                        onChange={(e) =>
                                            setNextStatus(e.target.value as TrangThaiDon)
                                        }
                                        options={allowedNextStatuses.map((st) => ({
                                            value: st,
                                            label: getTrangThaiDonLabel(st),
                                        }))}
                                    />
                                    <Textarea
                                        label={
                                            nextStatus === "DA_HUY"
                                                ? "Lý do hủy đơn (bắt buộc để hiển thị cho khách hàng)"
                                                : "Ghi chú xử lý (tùy chọn)"
                                        }
                                        required={nextStatus === "DA_HUY"}
                                        rows={3}
                                        value={note}
                                        onChange={(e) => setNote(e.target.value)}
                                        placeholder={
                                            nextStatus === "DA_HUY"
                                                ? "Ví dụ: Sản phẩm phát hiện lỗi khi kiểm tra đóng gói, cửa hàng xin phép hủy đơn và hoàn tiền..."
                                                : "Ví dụ: Đã xác nhận đơn hàng, đang tiến hành đóng gói..."
                                        }
                                    />
                                    <div className="flex justify-end">
                                        <Button
                                            type="submit"
                                            variant={nextStatus === "DA_HUY" ? "danger" : "primary"}
                                            loading={dangCapNhat}
                                        >
                                            {nextStatus === "DA_HUY"
                                                ? "Xác nhận hủy đơn"
                                                : "Xác nhận cập nhật"}
                                        </Button>
                                    </div>
                                </form>
                            </div>
                        )}
                    </div>
                </div>
            )}
        </Modal>
    );
}
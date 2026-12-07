"use client";

import { useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import { huyDonHangBoiKhachApi } from "@/features/order/services/orders.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { getTrangThaiDonLabel } from "@/lib/utils";
import type { DonHang } from "@/types";

interface OrderCancelModalProps {
    open: boolean;
    order: DonHang;
    onClose: () => void;
    onOrderUpdated: (updatedOrder: DonHang) => void;
}

export function OrderCancelModal({
    open,
    order,
    onClose,
    onOrderUpdated,
}: OrderCancelModalProps) {
    const [lyDoXinHuy, setLyDoXinHuy] = useState<string>(
        "Muốn thay đổi địa chỉ nhận hàng hoặc sản phẩm trong đơn"
    );
    const [dangHuyDon, setDangHuyDon] = useState<boolean>(false);

    const laHuyNgay = order.trangThai === "CHO_XAC_NHAN";
    const daThanhToanTruoc = order.thanhToan?.trangThai === "DA_THANH_TOAN";

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!laHuyNgay && lyDoXinHuy.trim().length < 5) {
            toast.error("Vui lòng nhập lý do yêu cầu hủy đơn (tối thiểu 5 ký tự).");
            return;
        }

        setDangHuyDon(true);
        try {
            const ketQua = await huyDonHangBoiKhachApi(order.id, lyDoXinHuy.trim());
            onOrderUpdated(ketQua.duLieu);
            onClose();
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangHuyDon(false);
        }
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            title={
                laHuyNgay
                    ? `Hủy ngay đơn hàng ${order.maDonHang}`
                    : `Gửi yêu cầu hủy đơn hàng ${order.maDonHang}`
            }
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="rounded-xl border border-slate-200 bg-slate-50 p-3.5 text-xs leading-relaxed text-slate-700">
                    {laHuyNgay ? (
                        <p>
                            Đơn hàng đang ở trạng thái <strong>Chờ xác nhận</strong> nên sẽ
                            được <strong>hủy ngay lập tức</strong>. Số lượng tồn kho sẽ được
                            hoàn trả lại hệ thống.
                            {daThanhToanTruoc
                                ? " Khoản thanh toán trực tuyến của bạn sẽ tự động chuyển sang trạng thái Hoàn tiền."
                                : ""}
                        </p>
                    ) : (
                        <p>
                            Đơn hàng đang ở trạng thái{" "}
                            <strong>{getTrangThaiDonLabel(order.trangThai)}</strong> (Hủy có
                            điều kiện). Yêu cầu của bạn sẽ được gửi đến Người bán để kiểm tra
                            tình trạng đóng gói / vận chuyển trước khi chấp nhận hủy.
                        </p>
                    )}
                </div>

                <Textarea
                    label="Lý do hủy đơn hàng"
                    rows={3}
                    required
                    value={lyDoXinHuy}
                    onChange={(e) => setLyDoXinHuy(e.target.value)}
                    placeholder="Nhập lý do bạn muốn hủy đơn hàng này..."
                />

                <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" variant="ghost" onClick={onClose}>
                        Đóng
                    </Button>
                    <Button type="submit" variant="danger" loading={dangHuyDon}>
                        {laHuyNgay ? "Xác nhận hủy ngay" : "Gửi yêu cầu hủy chờ duyệt"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
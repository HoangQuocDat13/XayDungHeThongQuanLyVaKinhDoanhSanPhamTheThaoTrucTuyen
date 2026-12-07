"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
    capNhatKhuyenMaiApi,
    taoKhuyenMaiMoiApi,
    type DuLieuKhuyenMaiAdmin,
} from "@/features/promotions/services/promotions.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatVND } from "@/lib/utils";
import type { LoaiKhuyenMai, SanPham } from "@/types";

function toDateInputValue(isoString: string): string {
    const date = new Date(isoString);
    if (Number.isNaN(date.getTime())) {
        return new Date().toISOString().slice(0, 10);
    }
    return date.toISOString().slice(0, 10);
}

interface AdminPromotionModalProps {
    open: boolean;
    editingPromotion: DuLieuKhuyenMaiAdmin | null;
    productsList: SanPham[];
    onClose: () => void;
    onSaved: (promotion: DuLieuKhuyenMaiAdmin, isEdit: boolean) => void;
}

export function AdminPromotionModal({
    open,
    editingPromotion,
    productsList,
    onClose,
    onSaved,
}: AdminPromotionModalProps) {
    const [dangLuuDuLieu, setDangLuuDuLieu] = useState<boolean>(false);
    const [form, setForm] = useState({
        ten: "",
        maGiamGia: "",
        loai: "PHAN_TRAM" as LoaiKhuyenMai,
        giaTri: "",
        giaTriDonToiThieu: "",
        giamToiDa: "",
        soLuotToiDa: "",
        thoiGianBatDau: "",
        thoiGianKetThuc: "",
        kichHoat: true,
        selectedProductIds: [] as string[],
    });

    useEffect(() => {
        if (!open) return;

        if (editingPromotion) {
            setForm({
                ten: editingPromotion.ten,
                maGiamGia: editingPromotion.maGiamGia ?? "",
                loai: editingPromotion.loai,
                giaTri: String(editingPromotion.giaTri),
                giaTriDonToiThieu:
                    editingPromotion.giaTriDonToiThieu && editingPromotion.giaTriDonToiThieu > 0
                        ? String(editingPromotion.giaTriDonToiThieu)
                        : "",
                giamToiDa:
                    editingPromotion.giamToiDa && editingPromotion.giamToiDa > 0
                        ? String(editingPromotion.giamToiDa)
                        : "",
                soLuotToiDa:
                    editingPromotion.soLuotToiDa && editingPromotion.soLuotToiDa > 0
                        ? String(editingPromotion.soLuotToiDa)
                        : "",
                thoiGianBatDau: toDateInputValue(editingPromotion.thoiGianBatDau),
                thoiGianKetThuc: toDateInputValue(editingPromotion.thoiGianKetThuc),
                kichHoat: editingPromotion.kichHoat,
                selectedProductIds: editingPromotion.sanPhamIds,
            });
        } else {
            const homNay = new Date().toISOString().slice(0, 10);
            setForm({
                ten: "",
                maGiamGia: "",
                loai: "PHAN_TRAM",
                giaTri: "",
                giaTriDonToiThieu: "",
                giamToiDa: "",
                soLuotToiDa: "",
                thoiGianBatDau: homNay,
                thoiGianKetThuc: homNay,
                kichHoat: true,
                selectedProductIds: [],
            });
        }
    }, [open, editingPromotion]);

    function toggleProductSelection(productId: string) {
        setForm((prev) => ({
            ...prev,
            selectedProductIds: prev.selectedProductIds.includes(productId)
                ? prev.selectedProductIds.filter((id) => id !== productId)
                : [...prev.selectedProductIds, productId],
        }));
    }

    async function handleSave(event: React.FormEvent) {
        event.preventDefault();
        const cleanName = form.ten.trim();
        const cleanCode = form.maGiamGia.trim().toUpperCase();
        const numericValue = Number(form.giaTri);

        if (!cleanName) {
            toast.error("Vui lòng nhập tên chương trình khuyến mãi.");
            return;
        }
        if (!Number.isFinite(numericValue) || numericValue <= 0) {
            toast.error("Giá trị khuyến mãi phải lớn hơn 0.");
            return;
        }
        if (form.loai === "PHAN_TRAM" && numericValue > 90) {
            toast.error("Mức giảm theo phần trăm không được vượt quá 90%.");
            return;
        }
        if (new Date(form.thoiGianKetThuc) < new Date(form.thoiGianBatDau)) {
            toast.error("Ngày kết thúc phải sau hoặc bằng ngày bắt đầu.");
            return;
        }

        const payload = {
            ten: cleanName,
            maGiamGia: cleanCode !== "" ? cleanCode : null,
            loai: form.loai,
            giaTri: numericValue,
            giaTriDonToiThieu:
                form.giaTriDonToiThieu.trim() !== "" && Number(form.giaTriDonToiThieu) > 0
                    ? Number(form.giaTriDonToiThieu)
                    : null,
            giamToiDa:
                form.loai === "PHAN_TRAM" &&
                form.giamToiDa.trim() !== "" &&
                Number(form.giamToiDa) > 0
                    ? Number(form.giamToiDa)
                    : null,
            soLuotToiDa:
                form.soLuotToiDa.trim() !== "" && Number(form.soLuotToiDa) > 0
                    ? Number(form.soLuotToiDa)
                    : null,
            thoiGianBatDau: form.thoiGianBatDau + "T00:00:00.000Z",
            thoiGianKetThuc: form.thoiGianKetThuc + "T23:59:59.999Z",
            kichHoat: form.kichHoat,
            sanPhamIds: form.selectedProductIds,
        };

        setDangLuuDuLieu(true);
        try {
            if (editingPromotion) {
                const ketQua = await capNhatKhuyenMaiApi(editingPromotion.id, payload);
                toast.success(ketQua.thongBao);
                onSaved(ketQua.duLieu, true);
            } else {
                const ketQua = await taoKhuyenMaiMoiApi(payload);
                toast.success(ketQua.thongBao);
                onSaved(ketQua.duLieu, false);
            }
            onClose();
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangLuuDuLieu(false);
        }
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={
                editingPromotion
                    ? "Chỉnh sửa chương trình khuyến mãi"
                    : "Tạo chương trình khuyến mãi mới"
            }
            description="Áp dụng cho toàn đơn hàng bằng mã giảm giá hoặc chọn sản phẩm cụ thể để giảm trực tiếp."
        >
            <form onSubmit={handleSave} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                        label="Tên chương trình"
                        required
                        value={form.ten}
                        onChange={(e) => setForm({ ...form, ten: e.target.value })}
                        placeholder="Ví dụ: Ưu đãi mùa giải Marathon"
                    />
                    <Input
                        label="Mã giảm giá (không bắt buộc)"
                        value={form.maGiamGia}
                        onChange={(e) =>
                            setForm({ ...form, maGiamGia: e.target.value.toUpperCase() })
                        }
                        placeholder="Ví dụ: RUN2026"
                        hint="Để trống nếu muốn giảm tự động không cần nhập mã."
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Select
                        label="Loại khuyến mãi"
                        value={form.loai}
                        onChange={(e) =>
                            setForm({ ...form, loai: e.target.value as LoaiKhuyenMai })
                        }
                        options={[
                            { value: "PHAN_TRAM", label: "Phần trăm (%)" },
                            { value: "SO_TIEN", label: "Số tiền cố định (VND)" },
                        ]}
                    />
                    <Input
                        label={
                            form.loai === "PHAN_TRAM"
                                ? "Phần trăm giảm (%)"
                                : "Số tiền giảm (VND)"
                        }
                        type="number"
                        min={1}
                        max={form.loai === "PHAN_TRAM" ? 90 : undefined}
                        required
                        value={form.giaTri}
                        onChange={(e) => setForm({ ...form, giaTri: e.target.value })}
                        placeholder={form.loai === "PHAN_TRAM" ? "15" : "50000"}
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Input
                        label="Đơn tối thiểu (VND)"
                        type="number"
                        min={0}
                        value={form.giaTriDonToiThieu}
                        onChange={(e) =>
                            setForm({ ...form, giaTriDonToiThieu: e.target.value })
                        }
                        placeholder="Không giới hạn"
                    />
                    <Input
                        label="Giảm tối đa (VND)"
                        type="number"
                        min={0}
                        disabled={form.loai !== "PHAN_TRAM"}
                        value={form.giamToiDa}
                        onChange={(e) =>
                            setForm({ ...form, giamToiDa: e.target.value })
                        }
                        placeholder="Không giới hạn"
                    />
                    <Input
                        label="Số lượt dùng tối đa"
                        type="number"
                        min={1}
                        value={form.soLuotToiDa}
                        onChange={(e) =>
                            setForm({ ...form, soLuotToiDa: e.target.value })
                        }
                        placeholder="Không giới hạn"
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                        label="Ngày bắt đầu"
                        type="date"
                        required
                        value={form.thoiGianBatDau}
                        onChange={(e) =>
                            setForm({ ...form, thoiGianBatDau: e.target.value })
                        }
                    />
                    <Input
                        label="Ngày kết thúc"
                        type="date"
                        required
                        value={form.thoiGianKetThuc}
                        onChange={(e) =>
                            setForm({ ...form, thoiGianKetThuc: e.target.value })
                        }
                    />
                </div>

                <div className="space-y-2">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <span className="text-sm font-medium text-slate-800">
                            Sản phẩm áp dụng ({form.selectedProductIds.length} đã chọn)
                        </span>
                        {form.selectedProductIds.length > 0 && (
                            <button
                                type="button"
                                onClick={() => setForm({ ...form, selectedProductIds: [] })}
                                className="text-xs font-medium text-primary hover:underline"
                            >
                                Bỏ chọn tất cả (áp dụng toàn đơn)
                            </button>
                        )}
                    </div>
                    <div className="max-h-52 space-y-2 overflow-y-auto rounded-xl border border-slate-200 bg-slate-50/70 p-4">
                        {productsList.length === 0 ? (
                            <p className="text-xs text-slate-500">
                                Chưa có sản phẩm nào trong hệ thống.
                            </p>
                        ) : (
                            productsList.map((product) => {
                                const tenHang = product.thuongHieu?.ten ?? "Chưa gắn hãng";
                                const giaHienThiSp =
                                    product.giaGoc && product.giaGoc > 0
                                        ? product.giaGoc
                                        : (product.giaHienThi ?? 0);

                                return (
                                    <Checkbox
                                        key={product.id}
                                        checked={form.selectedProductIds.includes(product.id)}
                                        onChange={() => toggleProductSelection(product.id)}
                                        label={
                                            <span>
                                                <strong className="font-medium text-slate-900">
                                                    {product.ten}
                                                </strong>{" "}
                                                <span className="text-xs text-slate-600">
                                                    ({tenHang} · {formatVND(giaHienThiSp)})
                                                </span>
                                            </span>
                                        }
                                    />
                                );
                            })
                        )}
                    </div>
                </div>

                <Checkbox
                    checked={form.kichHoat}
                    onChange={(e) => setForm({ ...form, kichHoat: e.target.checked })}
                    label="Kích hoạt chương trình ngay sau khi lưu"
                />

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Hủy
                    </Button>
                    <Button type="submit" loading={dangLuuDuLieu}>
                        {editingPromotion ? "Lưu thay đổi" : "Tạo khuyến mãi"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
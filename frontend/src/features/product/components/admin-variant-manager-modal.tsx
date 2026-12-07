"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, History, Package, Pencil, PlusCircle, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
    capNhatBienTheSanPhamApi,
    dieuChinhTonKhoBienTheApi,
    themBienTheSanPhamApi,
    xoaBienTheSanPhamApi,
} from "@/features/product/services/products.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
    formatVND,
    getGoiYKichCoTheoLoaiSanPham,
    getLoaiSanPhamLabel,
} from "@/lib/utils";
import type { BienTheSanPham, LoaiBienDongKho, SanPham } from "@/types";

interface AdminVariantManagerModalProps {
    product: SanPham | null;
    onClose: () => void;
    onProductUpdated: (updatedProduct: SanPham) => void;
}

const INITIAL_VARIANT_FORM = {
    sku: "",
    kichCo: "",
    mauSac: "",
    gia: "",
    soLuongTon: "",
    anhBienThe: "",
};

export function AdminVariantManagerModal({
    product,
    onClose,
    onProductUpdated,
}: AdminVariantManagerModalProps) {
    const [editingVariantId, setEditingVariantId] = useState<string | null>(null);
    const [form, setForm] = useState(INITIAL_VARIANT_FORM);
    const [fileAnhBienThe, setFileAnhBienThe] = useState<File | null>(null);
    const [anhXemTruoc, setAnhXemTruoc] = useState<string | null>(null);
    const [deletingVariant, setDeletingVariant] =
        useState<BienTheSanPham | null>(null);
    const [stockVariant, setStockVariant] =
        useState<BienTheSanPham | null>(null);
    const [stockForm, setStockForm] = useState<{
        loai: LoaiBienDongKho;
        soLuong: string;
        ghiChu: string;
    }>({
        loai: "NHAP_KHO",
        soLuong: "10",
        ghiChu: "",
    });
    const [dangLuu, setDangLuu] = useState<boolean>(false);

    const oChonFileRef = useRef<HTMLInputElement | null>(null);

    function resetVariantForm(defaultImage?: string | null) {
        setEditingVariantId(null);
        setForm({
            ...INITIAL_VARIANT_FORM,
            anhBienThe: defaultImage ?? "",
        });
        setFileAnhBienThe(null);
        setAnhXemTruoc(defaultImage ?? null);
        if (oChonFileRef.current) {
            oChonFileRef.current.value = "";
        }
    }

    useEffect(() => {
        if (product) {
            resetVariantForm(product.anhDaiDien);
        }
    }, [product?.id]);

    function handleEditVariantClick(variant: BienTheSanPham) {
        setEditingVariantId(variant.id);
        setForm({
            sku: variant.sku,
            kichCo: variant.kichCo,
            mauSac: variant.mauSac,
            gia: String(variant.gia),
            soLuongTon: String(variant.soLuongTon),
            anhBienThe: variant.anhBienThe ?? "",
        });
        setFileAnhBienThe(null);
        setAnhXemTruoc(variant.anhBienThe ?? null);
    }

    function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
        const fileChon = e.target.files?.[0];
        if (!fileChon) return;
        setFileAnhBienThe(fileChon);
        setAnhXemTruoc(URL.createObjectURL(fileChon));
    }

    async function handleSaveVariant(e: React.FormEvent) {
        e.preventDefault();
        if (!product) return;

        const cleanSku = form.sku.trim().toUpperCase();
        const cleanSize = form.kichCo.trim();
        const cleanColor = form.mauSac.trim();
        const parsedPrice = Number(form.gia);
        const parsedStock = Number(form.soLuongTon);

        if (!cleanSku || !cleanSize || !cleanColor) {
            toast.error("Vui lòng nhập đầy đủ mã SKU, kích cỡ và màu sắc.");
            return;
        }
        if (!Number.isFinite(parsedPrice) || parsedPrice <= 0) {
            toast.error("Giá bán biến thể phải lớn hơn 0.");
            return;
        }
        if (!Number.isInteger(parsedStock) || parsedStock < 0) {
            toast.error("Số lượng tồn kho phải là số nguyên không âm.");
            return;
        }

        const payload = {
            sku: cleanSku,
            kichCo: cleanSize,
            mauSac: cleanColor,
            gia: parsedPrice,
            soLuongTon: parsedStock,
            anhBienThe: form.anhBienThe.trim(),
            fileAnhBienThe,
        };

        setDangLuu(true);
        try {
            const ketQua = editingVariantId
                ? await capNhatBienTheSanPhamApi(product.id, editingVariantId, payload)
                : await themBienTheSanPhamApi(product.id, payload);

            onProductUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
            resetVariantForm(product.anhDaiDien);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangLuu(false);
        }
    }

    async function handleConfirmDeleteVariant() {
        if (!product || !deletingVariant) return;

        setDangLuu(true);
        try {
            const ketQua = await xoaBienTheSanPhamApi(
                product.id,
                deletingVariant.id
            );
            onProductUpdated(ketQua.duLieu);
            if (editingVariantId === deletingVariant.id) {
                resetVariantForm(product.anhDaiDien);
            }
            toast.info(ketQua.thongBao);
            setDeletingVariant(null);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangLuu(false);
        }
    }

    function openAdjustStock(variant: BienTheSanPham) {
        setStockVariant(variant);
        setStockForm({
            loai: "NHAP_KHO",
            soLuong: "10",
            ghiChu: "",
        });
    }

    async function handleAdjustStockSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!product || !stockVariant) return;

        const qty = Number(stockForm.soLuong);
        if (!Number.isInteger(qty) || qty < 0) {
            toast.error("Số lượng phải là số nguyên không âm.");
            return;
        }
        if (stockForm.loai === "NHAP_KHO" && qty <= 0) {
            toast.error("Số lượng nhập thêm vào kho phải lớn hơn 0.");
            return;
        }

        setDangLuu(true);
        try {
            const ketQua = await dieuChinhTonKhoBienTheApi(
                product.id,
                stockVariant.id,
                {
                    loai: stockForm.loai,
                    soLuong: qty,
                    ghiChu: stockForm.ghiChu.trim() || undefined,
                }
            );
            onProductUpdated(ketQua.duLieu);
            toast.success(ketQua.thongBao);
            setStockVariant(null);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangLuu(false);
        }
    }

    return (
        <>
            <Modal
                open={Boolean(product)}
                onClose={onClose}
                size="xl"
                title={
                    product ? `Quản lý biến thể: ${product.ten}` : "Quản lý biến thể"
                }
                description="Mỗi biến thể đại diện cho một tổ hợp mã SKU, kích cỡ, màu sắc, giá bán và số lượng tồn kho riêng."
            >
                {product && (
                    <div className="space-y-6">
                        <div className="space-y-2">
                            <div className="flex flex-wrap items-center justify-between gap-2">
                                <h3 className="text-sm font-semibold text-slate-900">
                                    Danh sách biến thể hiện có ({product.bienThe?.length ?? 0})
                                </h3>
                                {editingVariantId && (
                                    <Button
                                        size="xs"
                                        variant="ghost"
                                        onClick={() => resetVariantForm(product.anhDaiDien)}
                                    >
                                        + Chuyển sang thêm biến thể mới
                                    </Button>
                                )}
                            </div>

                            {(product.bienThe?.length ?? 0) === 0 ? (
                                <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
                                    Sản phẩm này chưa có biến thể nào. Hãy thêm biến thể đầu tiên ở biểu mẫu bên dưới.
                                </div>
                            ) : (
                                <div className="overflow-x-auto rounded-xl border border-slate-200">
                                    <table className="w-full min-w-[560px] text-left text-sm">
                                        <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold uppercase text-slate-600">
                                            <tr>
                                                <th className="px-4 py-3">Mã SKU</th>
                                                <th className="px-4 py-3">Màu sắc / Kích cỡ</th>
                                                <th className="px-4 py-3">Giá bán</th>
                                                <th className="px-4 py-3">Tồn kho</th>
                                                <th className="px-4 py-3">Thao tác</th>
                                            </tr>
                                        </thead>
                                        <tbody className="divide-y divide-slate-100">
                                            {product.bienThe?.map((variant) => (
                                                <tr
                                                    key={variant.id}
                                                    className="hover:bg-slate-50/70 transition-colors"
                                                >
                                                    <td className="px-4 py-3 font-mono text-xs font-semibold text-slate-900">
                                                        {variant.sku}
                                                    </td>
                                                    <td className="px-4 py-3 text-slate-700">
                                                        {variant.mauSac} · Cỡ {variant.kichCo}
                                                    </td>
                                                    <td className="px-4 py-3 font-medium text-slate-900">
                                                        {formatVND(variant.gia)}
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <Badge
                                                            variant={
                                                                variant.soLuongTon > 0 ? "success" : "danger"
                                                            }
                                                            size="sm"
                                                        >
                                                            {variant.soLuongTon > 0
                                                                ? `Còn ${variant.soLuongTon}`
                                                                : "Hết hàng"}
                                                        </Badge>
                                                    </td>
                                                    <td className="px-4 py-3">
                                                        <div className="flex flex-wrap items-center gap-2">
                                                            <Button
                                                                size="xs"
                                                                variant="outline"
                                                                leftIcon={<PlusCircle size={13} />}
                                                                onClick={() => openAdjustStock(variant)}
                                                            >
                                                                Nhập / Kiểm kho
                                                            </Button>
                                                            <Button
                                                                size="xs"
                                                                variant="secondary"
                                                                leftIcon={<Pencil size={13} />}
                                                                onClick={() => handleEditVariantClick(variant)}
                                                            >
                                                                Sửa
                                                            </Button>
                                                            <Button
                                                                size="xs"
                                                                variant="ghost"
                                                                className="text-danger hover:bg-red-50 hover:text-danger"
                                                                leftIcon={<Trash2 size={13} />}
                                                                onClick={() => setDeletingVariant(variant)}
                                                            >
                                                                Xóa
                                                            </Button>
                                                        </div>
                                                    </td>
                                                </tr>
                                            ))}
                                        </tbody>
                                    </table>
                                </div>
                            )}
                        </div>

                        <form
                            onSubmit={handleSaveVariant}
                            className="space-y-4 rounded-2xl border border-slate-200 bg-slate-50/60 p-4 sm:p-6"
                        >
                            <h3 className="text-sm font-semibold text-slate-900">
                                {editingVariantId
                                    ? "Chỉnh sửa biến thể đang chọn"
                                    : "Thêm biến thể mới"}
                            </h3>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                                <Input
                                    label="Mã SKU"
                                    required
                                    value={form.sku}
                                    onChange={(e) => setForm({ ...form, sku: e.target.value })}
                                    placeholder="VD: NKZ-BLK-43"
                                />
                                <div className="space-y-1.5">
                                    <Input
                                        label="Kích cỡ"
                                        required
                                        value={form.kichCo}
                                        onChange={(e) => setForm({ ...form, kichCo: e.target.value })}
                                        placeholder="VD: 42, M, L,Size 5, Freesize"
                                    />
                                    <div className="flex flex-wrap items-center gap-1">
                                        <span className="text-[11px] text-slate-500">
                                            Gợi ý ({getLoaiSanPhamLabel(product.loaiSanPham)}):
                                        </span>
                                        {getGoiYKichCoTheoLoaiSanPham(product.loaiSanPham).map((sz) => (
                                            <button
                                                key={sz}
                                                type="button"
                                                onClick={() => setForm({ ...form, kichCo: sz })}
                                                className="rounded-md border border-slate-200 bg-white px-1.5 py-0.5 text-[11px] font-medium text-slate-700 hover:border-primary hover:text-primary"
                                            >
                                                {sz}
                                            </button>
                                        ))}
                                    </div>
                                </div>
                                <Input
                                    label="Màu sắc"
                                    required
                                    value={form.mauSac}
                                    onChange={(e) => setForm({ ...form, mauSac: e.target.value })}
                                    placeholder="VD: Đen, Trắng/Xanh"
                                />
                            </div>

                            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                                <Input
                                    label="Giá bán (VND)"
                                    type="number"
                                    min={1000}
                                    step={1000}
                                    required
                                    value={form.gia}
                                    onChange={(e) => setForm({ ...form, gia: e.target.value })}
                                    placeholder="1890000"
                                />
                                <Input
                                    label="Số lượng tồn kho"
                                    type="number"
                                    min={0}
                                    step={1}
                                    required
                                    value={form.soLuongTon}
                                    onChange={(e) =>
                                        setForm({ ...form, soLuongTon: e.target.value })
                                    }
                                    placeholder="10"
                                />
                            </div>

                            <div className="space-y-2">
                                <p className="text-sm font-medium text-slate-800">
                                    Ảnh riêng cho biến thể màu sắc này (Tùy chọn)
                                </p>
                                <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-white p-3">
                                    <div className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-slate-50">
                                        {anhXemTruoc ? (
                                            // eslint-disable-next-line @next/next/no-img-element
                                            <img
                                                src={anhXemTruoc}
                                                alt="Xem trước biến thể"
                                                className="h-full w-full object-cover"
                                            />
                                        ) : (
                                            <Package size={18} className="text-slate-400" />
                                        )}
                                    </div>
                                    <div className="space-y-1">
                                        <input
                                            ref={oChonFileRef}
                                            type="file"
                                            accept="image/jpeg,image/png,image/webp"
                                            onChange={handleFileChange}
                                            className="hidden"
                                        />
                                        <Button
                                            type="button"
                                            size="xs"
                                            variant="outline"
                                            leftIcon={<Camera size={14} />}
                                            onClick={() => oChonFileRef.current?.click()}
                                        >
                                            Chọn ảnh biến thể
                                        </Button>
                                        <p className="text-xs text-slate-500">
                                            Nếu không chọn, hệ thống sẽ tự lấy ảnh đại diện của sản phẩm.
                                        </p>
                                    </div>
                                </div>
                            </div>

                            <div className="flex flex-wrap justify-end gap-2 pt-2">
                                {editingVariantId && (
                                    <Button
                                        type="button"
                                        variant="secondary"
                                        onClick={() => resetVariantForm(product.anhDaiDien)}
                                    >
                                        Hủy chỉnh sửa
                                    </Button>
                                )}
                                <Button type="submit" loading={dangLuu}>
                                    {editingVariantId ? "Cập nhật biến thể" : "Thêm biến thể"}
                                </Button>
                            </div>
                        </form>
                    </div>
                )}
            </Modal>

            <ConfirmDialog
                open={Boolean(deletingVariant)}
                onClose={() => setDeletingVariant(null)}
                onConfirm={handleConfirmDeleteVariant}
                title={`Xóa biến thể "${deletingVariant?.sku ?? ""}"?`}
                description="Biến thể này sẽ bị xóa khỏi sản phẩm."
            />

            <Modal
                open={Boolean(stockVariant)}
                onClose={() => setStockVariant(null)}
                title={
                    stockVariant
                        ? `Nhập / Điều chỉnh tồn kho: ${stockVariant.sku}`
                        : "Điều chỉnh tồn kho"
                }
                description={
                    stockVariant
                        ? `Màu ${stockVariant.mauSac} · Cỡ ${stockVariant.kichCo} · Tồn kho hiện tại: ${stockVariant.soLuongTon}`
                        : undefined
                }
            >
                {stockVariant && (
                    <form onSubmit={handleAdjustStockSubmit} className="space-y-4">
                        <Select
                            label="Nghiệp vụ kho"
                            value={stockForm.loai}
                            onChange={(e) => {
                                const loaiMoi = e.target.value as LoaiBienDongKho;
                                setStockForm({
                                    ...stockForm,
                                    loai: loaiMoi,
                                    soLuong:
                                        loaiMoi === "NHAP_KHO"
                                            ? "10"
                                            : String(stockVariant.soLuongTon),
                                });
                            }}
                            options={[
                                {
                                    value: "NHAP_KHO",
                                    label: "Nhập thêm hàng mới vào kho (+)",
                                },
                                {
                                    value: "DIEU_CHINH",
                                    label: "Kiểm kê / Đặt lại số lượng tồn thực tế",
                                },
                            ]}
                        />
                        <Input
                            label={
                                stockForm.loai === "NHAP_KHO"
                                    ? "Số lượng nhập thêm (+)"
                                    : "Số lượng tồn kho thực tế sau kiểm kê"
                            }
                            type="number"
                            min={stockForm.loai === "NHAP_KHO" ? 1 : 0}
                            step={1}
                            required
                            value={stockForm.soLuong}
                            onChange={(e) =>
                                setStockForm({ ...stockForm, soLuong: e.target.value })
                            }
                        />
                        <Input
                            label="Lý do / Ghi chú phiếu kho"
                            value={stockForm.ghiChu}
                            onChange={(e) =>
                                setStockForm({ ...stockForm, ghiChu: e.target.value })
                            }
                            placeholder={
                                stockForm.loai === "NHAP_KHO"
                                    ? "VD: Nhập lô hàng mới đợt tháng 11..."
                                    : "VD: Kiểm kê cuối tuần, điều chỉnh lệch tồn..."
                            }
                        />
                        <div className="flex justify-end gap-2 pt-2">
                            <Button
                                type="button"
                                variant="secondary"
                                onClick={() => setStockVariant(null)}
                            >
                                Hủy
                            </Button>
                            <Button type="submit" loading={dangLuu}>
                                Lưu biến động kho
                            </Button>
                        </div>
                    </form>
                )}
            </Modal>
        </>
    );
}
"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, Package, Star, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
    capNhatSanPhamApi,
    taoSanPhamMoiApi,
} from "@/features/product/services/products.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { cn, slugifyVi } from "@/lib/utils";
import type {
    LoaiSanPham,
    MonTheThao,
    NhaCungCap,
    SanPham,
    ThuongHieu,
} from "@/types";

interface AdminProductFormModalProps {
    open: boolean;
    editingProduct: SanPham | null;
    sportsList: MonTheThao[];
    brandsList: ThuongHieu[];
    suppliersList?: NhaCungCap[];
    onClose: () => void;
    onSaved: (savedProduct: SanPham, isEdit: boolean) => void;
}

interface MucHinhAnhForm {
    id: string;
    previewUrl: string;
    existingUrl: string | null;
    file: File | null;
    laAnhChinh: boolean;
}

const MAX_PRODUCT_IMAGES = 6;

const INITIAL_FORM = {
    ten: "",
    duongDanNgan: "",
    loaiSanPham: "GIAY" as LoaiSanPham,
    thuongHieuId: "",
    monTheThaoId: "",
    nhaCungCapId: "",
    moTa: "",
    anHien: true,
};

export function AdminProductFormModal({
    open,
    editingProduct,
    sportsList,
    brandsList,
    suppliersList = [],
    onClose,
    onSaved,
}: AdminProductFormModalProps) {
    const [form, setForm] = useState(INITIAL_FORM);
    const [danhSachAnh, setDanhSachAnh] = useState<MucHinhAnhForm[]>([]);
    const [dangLuu, setDangLuu] = useState<boolean>(false);

    const oChonFileRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (!open) return;

        if (editingProduct) {
            setForm({
                ten: editingProduct.ten,
                duongDanNgan: editingProduct.duongDanNgan,
                loaiSanPham: editingProduct.loaiSanPham ?? "GIAY",
                thuongHieuId: editingProduct.thuongHieuId,
                monTheThaoId: editingProduct.monTheThaoId,
                nhaCungCapId: editingProduct.nhaCungCapId ?? "",
                moTa: editingProduct.moTa,
                anHien: editingProduct.anHien,
            });

            const khoiTaoAnh: MucHinhAnhForm[] = [];
            if (editingProduct.anhDaiDien) {
                khoiTaoAnh.push({
                    id: "existing-main",
                    previewUrl: editingProduct.anhDaiDien,
                    existingUrl: editingProduct.anhDaiDien,
                    file: null,
                    laAnhChinh: true,
                });
            }

            if (Array.isArray(editingProduct.hinhAnh)) {
                for (let i = 0; i < editingProduct.hinhAnh.length; i = i + 1) {
                    const ha = editingProduct.hinhAnh[i];
                    if (
                        ha.duongDan &&
                        !khoiTaoAnh.some((item) => item.existingUrl === ha.duongDan)
                    ) {
                        khoiTaoAnh.push({
                            id: `existing-sub-${ha.id || i}`,
                            previewUrl: ha.duongDan,
                            existingUrl: ha.duongDan,
                            file: null,
                            laAnhChinh: khoiTaoAnh.length === 0,
                        });
                    }
                }
            }

            setDanhSachAnh(khoiTaoAnh);
        } else {
            setForm({
                ...INITIAL_FORM,
                thuongHieuId: brandsList[0]?.id ?? "",
                monTheThaoId: sportsList[0]?.id ?? "",
            });
            setDanhSachAnh([]);
        }
    }, [open, editingProduct, brandsList, sportsList]);

    function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
        const tapFileChon = e.target.files;
        if (!tapFileChon || tapFileChon.length === 0) return;

        const soChoConLai = MAX_PRODUCT_IMAGES - danhSachAnh.length;
        if (soChoConLai <= 0) {
            toast.warning(
                `Mỗi sản phẩm tối đa ${MAX_PRODUCT_IMAGES} ảnh (1 ảnh đại diện chính và 5 ảnh phụ).`
            );
            e.target.value = "";
            return;
        }

        const mangFile = Array.from(tapFileChon).slice(0, soChoConLai);
        if (tapFileChon.length > soChoConLai) {
            toast.info(
                `Chỉ thêm ${soChoConLai} ảnh do giới hạn tối đa ${MAX_PRODUCT_IMAGES} ảnh/sản phẩm.`
            );
        }

        const mucMoi: MucHinhAnhForm[] = [];
        for (let i = 0; i < mangFile.length; i = i + 1) {
            const file = mangFile[i];
            if (file.size > 5 * 1024 * 1024) {
                toast.error(`Ảnh "${file.name}" vượt quá dung lượng 5MB.`);
                continue;
            }
            mucMoi.push({
                id: `new-${Date.now()}-${i}`,
                previewUrl: URL.createObjectURL(file),
                existingUrl: null,
                file: file,
                laAnhChinh: false,
            });
        }

        setDanhSachAnh((prev) => {
            const ketHop = [...prev, ...mucMoi];
            // Nếu chưa có ảnh nào được đánh dấu là ảnh chính thì tự động chọn ảnh đầu tiên làm ảnh chính
            if (
                ketHop.length > 0 &&
                !ketHop.some((item) => item.laAnhChinh)
            ) {
                ketHop[0].laAnhChinh = true;
            }
            return ketHop;
        });

        e.target.value = "";
    }

    function datLamAnhChinh(idAnh: string) {
        setDanhSachAnh((prev) =>
            prev.map((item) => ({
                ...item,
                laAnhChinh: item.id === idAnh,
            }))
        );
    }

    function xoaMotAnh(idAnh: string) {
        setDanhSachAnh((prev) => {
            const conLai = prev.filter((item) => item.id !== idAnh);
            if (
                conLai.length > 0 &&
                !conLai.some((item) => item.laAnhChinh)
            ) {
                conLai[0] = { ...conLai[0], laAnhChinh: true };
            }
            return conLai;
        });
    }

    async function handleSubmit(e: React.FormEvent) {
        e.preventDefault();
        const tenSach = form.ten.trim();
        const finalSlug = slugifyVi(form.duongDanNgan.trim() || tenSach);

        if (!tenSach) {
            toast.error("Vui lòng nhập tên sản phẩm.");
            return;
        }
        if (!finalSlug) {
            toast.error("Đường dẫn ngắn của sản phẩm không hợp lệ.");
            return;
        }

        const mucAnhChinh =
            danhSachAnh.find((item) => item.laAnhChinh) ??
            danhSachAnh[0] ??
            null;
        const cacMucAnhPhu = mucAnhChinh
            ? danhSachAnh.filter((item) => item.id !== mucAnhChinh.id)
            : [];

        const hinhAnhPhuUrlGiuLai: string[] = [];
        const danhSachFileAnhPhu: File[] = [];

        for (let i = 0; i < cacMucAnhPhu.length; i = i + 1) {
            const muc = cacMucAnhPhu[i];
            if (muc.file !== null) {
                danhSachFileAnhPhu.push(muc.file);
            } else if (muc.existingUrl !== null && muc.existingUrl !== "") {
                hinhAnhPhuUrlGiuLai.push(muc.existingUrl);
            }
        }

        const payload = {
            ...form,
            ten: tenSach,
            duongDanNgan: finalSlug,
            moTa: form.moTa.trim(),
            anhDaiDien:
                mucAnhChinh && mucAnhChinh.file === null
                    ? (mucAnhChinh.existingUrl ?? "")
                    : "",
            fileAnhDaiDien: mucAnhChinh ? mucAnhChinh.file : null,
            hinhAnhPhuUrlGiuLai,
            danhSachFileAnhPhu,
        };

        setDangLuu(true);
        try {
            if (editingProduct) {
                const ketQua = await capNhatSanPhamApi(editingProduct.id, payload);
                toast.success(ketQua.thongBao);
                onSaved(ketQua.duLieu, true);
            } else {
                const ketQua = await taoSanPhamMoiApi(payload);
                toast.success(ketQua.thongBao);
                onSaved(ketQua.duLieu, false);
            }
            onClose();
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangLuu(false);
        }
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="lg"
            title={
                editingProduct ? "Chỉnh sửa thông tin sản phẩm" : "Thêm sản phẩm mới"
            }
            description="Tải lên nhiều hình ảnh sản phẩm và chọn ảnh đại diện chính (hình lớn nhất) cùng các ảnh phụ."
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <Input
                        label="Tên sản phẩm"
                        required
                        value={form.ten}
                        onChange={(e) => {
                            const nextName = e.target.value;
                            setForm({
                                ...form,
                                ten: nextName,
                                duongDanNgan: editingProduct
                                    ? form.duongDanNgan
                                    : slugifyVi(nextName),
                            });
                        }}
                        placeholder="Ví dụ: Giày chạy bộ Pegasus 41"
                    />
                    <Input
                        label="Đường dẫn ngắn"
                        required
                        value={form.duongDanNgan}
                        onChange={(e) =>
                            setForm({ ...form, duongDanNgan: e.target.value })
                        }
                        placeholder="giay-chay-bo-pegasus-41"
                    />
                </div>

                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                    <Select
                        label="Môn thể thao"
                        required
                        value={form.monTheThaoId}
                        onChange={(e) =>
                            setForm({ ...form, monTheThaoId: e.target.value })
                        }
                        options={sportsList.map((s) => ({ value: s.id, label: s.ten }))}
                    />
                    <Select
                        label="Loại sản phẩm"
                        required
                        value={form.loaiSanPham}
                        onChange={(e) =>
                            setForm({
                                ...form,
                                loaiSanPham: e.target.value as LoaiSanPham,
                            })
                        }
                        options={[
                            { value: "GIAY", label: "Giày thể thao" },
                            { value: "QUAN_AO", label: "Quần áo thể thao" },
                            { value: "DUNG_CU", label: "Dụng cụ thi đấu" },
                            { value: "PHU_KIEN", label: "Tất & Phụ kiện bảo hộ" },
                        ]}
                    />
                    <Select
                        label="Thương hiệu"
                        required
                        value={form.thuongHieuId}
                        onChange={(e) =>
                            setForm({ ...form, thuongHieuId: e.target.value })
                        }
                        options={brandsList.map((b) => ({ value: b.id, label: b.ten }))}
                    />
                </div>

                {suppliersList.length > 0 && (
                    <Select
                        label="Nhà cung cấp / Nhà phân phối"
                        value={form.nhaCungCapId}
                        onChange={(e) =>
                            setForm({ ...form, nhaCungCapId: e.target.value })
                        }
                        options={[
                            { value: "", label: "-- Chưa gán nhà cung cấp --" },
                            ...suppliersList.map((s) => ({
                                value: s.id,
                                label: s.maSoThue ? `${s.ten} (MST: ${s.maSoThue})` : s.ten,
                            })),
                        ]}
                    />
                )}

                <div className="space-y-2.5">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                            <p className="text-sm font-medium text-slate-800">
                                Bộ sưu tập ảnh sản phẩm ({danhSachAnh.length}/{MAX_PRODUCT_IMAGES})
                            </p>
                            <p className="text-xs text-slate-500">
                                Bấm vào nút <strong>&ldquo;Đặt làm ảnh chính&rdquo;</strong> trên tấm ảnh bạn muốn hiển thị bự nhất làm ảnh đại diện. Các ảnh còn lại sẽ là ảnh phụ.
                            </p>
                        </div>

                        <div>
                            <input
                                ref={oChonFileRef}
                                type="file"
                                multiple
                                accept="image/jpeg,image/png,image/webp"
                                onChange={handleFilesChange}
                                className="hidden"
                            />
                            <Button
                                type="button"
                                size="xs"
                                variant="outline"
                                disabled={danhSachAnh.length >= MAX_PRODUCT_IMAGES}
                                leftIcon={<Camera size={14} />}
                                onClick={() => oChonFileRef.current?.click()}
                            >
                                Thêm ảnh từ máy
                            </Button>
                        </div>
                    </div>

                    {danhSachAnh.length === 0 ? (
                        <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-slate-300 bg-slate-50 py-6 text-center">
                            <Package size={26} className="text-slate-400" />
                            <p className="text-xs text-slate-600">
                                Chưa có hình ảnh nào. Bạn có thể chọn nhiều ảnh cùng lúc (tối đa {MAX_PRODUCT_IMAGES} ảnh, mỗi ảnh &le; 5MB).
                            </p>
                        </div>
                    ) : (
                        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3">
                            {danhSachAnh.map((muc, index) => (
                                <div
                                    key={muc.id}
                                    className={cn(
                                        "group relative overflow-hidden rounded-2xl border-2 bg-white p-2 transition-all",
                                        muc.laAnhChinh
                                            ? "border-primary bg-primary-50/30 ring-2 ring-primary/20"
                                            : "border-slate-200"
                                    )}
                                >
                                    <div className="relative aspect-square w-full overflow-hidden rounded-xl bg-slate-100">
                                        {/* eslint-disable-next-line @next/next/no-img-element */}
                                        <img
                                            src={muc.previewUrl}
                                            alt={`Ảnh sản phẩm ${index + 1}`}
                                            className="h-full w-full object-cover"
                                        />
                                        <span
                                            className={cn(
                                                "absolute left-2 top-2 inline-flex items-center gap-1 rounded-lg px-2 py-0.5 text-[11px] font-semibold shadow-xs",
                                                muc.laAnhChinh
                                                    ? "bg-primary text-white"
                                                    : "bg-slate-900/75 text-white"
                                            )}
                                        >
                                            {muc.laAnhChinh ? (
                                                <>
                                                    <Star size={11} className="fill-current" />
                                                    <span>Ảnh đại diện (Hình lớn)</span>
                                                </>
                                            ) : (
                                                <span>Ảnh phụ</span>
                                            )}
                                        </span>
                                    </div>

                                    <div className="mt-2 flex items-center justify-between gap-1.5">
                                        {muc.laAnhChinh ? (
                                            <span className="text-xs font-semibold text-primary">
                                                Đang là ảnh chính
                                            </span>
                                        ) : (
                                            <button
                                                type="button"
                                                onClick={() => datLamAnhChinh(muc.id)}
                                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-primary hover:text-white transition-colors"
                                            >
                                                <Star size={12} />
                                                <span>Đặt làm ảnh chính</span>
                                            </button>
                                        )}

                                        <button
                                            type="button"
                                            onClick={() => xoaMotAnh(muc.id)}
                                            aria-label="Xóa ảnh này"
                                            className="inline-flex h-7 w-7 items-center justify-center rounded-lg text-slate-500 hover:bg-red-50 hover:text-danger transition-colors"
                                        >
                                            <Trash2 size={14} />
                                        </button>
                                    </div>
                                </div>
                            ))}
                        </div>
                    )}
                </div>

                <Textarea
                    label="Mô tả chi tiết sản phẩm"
                    rows={4}
                    value={form.moTa}
                    onChange={(e) => setForm({ ...form, moTa: e.target.value })}
                    placeholder="Mô tả chất liệu, công nghệ nổi bật và đối tượng sử dụng phù hợp..."
                />

                <Checkbox
                    checked={form.anHien}
                    onChange={(e) => setForm({ ...form, anHien: e.target.checked })}
                    label="Hiển thị sản phẩm công khai trên cửa hàng"
                />

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Hủy
                    </Button>
                    <Button type="submit" loading={dangLuu}>
                        {editingProduct ? "Lưu thay đổi" : "Tạo sản phẩm"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

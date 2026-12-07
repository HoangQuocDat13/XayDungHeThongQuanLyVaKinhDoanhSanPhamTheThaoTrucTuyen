"use client";

import { useRef, useState } from "react";
import { Camera, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import { StarRating } from "@/components/ui/star-rating";
import { Textarea } from "@/components/ui/textarea";
import { taoDanhGiaMoiApi } from "@/features/review/services/reviews.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import type { SanPham } from "@/types";

interface OrderReviewModalProps {
    product: SanPham | null;
    onClose: () => void;
    onReviewed: (productId: string) => void;
}

const MAX_REVIEW_IMAGES = 3;

export function OrderReviewModal({
    product,
    onClose,
    onReviewed,
}: OrderReviewModalProps) {
    const [soSao, setSoSao] = useState<number>(5);
    const [binhLuan, setBinhLuan] = useState<string>("");
    const [danhSachFileAnh, setDanhSachFileAnh] = useState<File[]>([]);
    const [danhSachPreviewUrl, setDanhSachPreviewUrl] = useState<string[]>([]);
    const [dangGui, setDangGui] = useState<boolean>(false);

    const oChonFileRef = useRef<HTMLInputElement | null>(null);

    function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
        const tapFile = e.target.files;
        if (!tapFile || tapFile.length === 0) return;

        const soChoConLai = MAX_REVIEW_IMAGES - danhSachFileAnh.length;
        if (soChoConLai <= 0) {
            toast.warning(`Mỗi đánh giá chỉ được đính kèm tối đa ${MAX_REVIEW_IMAGES} hình ảnh.`);
            e.target.value = "";
            return;
        }

        const mangFile = Array.from(tapFile).slice(0, soChoConLai);
        if (tapFile.length > soChoConLai) {
            toast.info(`Chỉ chọn thêm ${soChoConLai} ảnh do giới hạn tối đa ${MAX_REVIEW_IMAGES} ảnh.`);
        }

        const fileHopLe: File[] = [];
        const previewHopLe: string[] = [];
        for (let i = 0; i < mangFile.length; i = i + 1) {
            const file = mangFile[i];
            if (file.size > 5 * 1024 * 1024) {
                toast.error(`Ảnh "${file.name}" vượt quá dung lượng 5MB.`);
                continue;
            }
            fileHopLe.push(file);
            previewHopLe.push(URL.createObjectURL(file));
        }

        setDanhSachFileAnh((prev) => [...prev, ...fileHopLe]);
        setDanhSachPreviewUrl((prev) => [...prev, ...previewHopLe]);
        e.target.value = "";
    }

    function xoaAnhChon(indexCanXoa: number) {
        setDanhSachFileAnh((prev) => prev.filter((_, idx) => idx !== indexCanXoa));
        setDanhSachPreviewUrl((prev) => prev.filter((_, idx) => idx !== indexCanXoa));
    }

    async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        if (!product) return;

        setDangGui(true);
        try {
            const ketQua = await taoDanhGiaMoiApi({
                sanPhamId: product.id,
                soSao,
                binhLuan: binhLuan.trim(),
                danhSachFileAnh,
            });

            onReviewed(product.id);
            setSoSao(5);
            setBinhLuan("");
            setDanhSachFileAnh([]);
            setDanhSachPreviewUrl([]);
            onClose();
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangGui(false);
        }
    }

    return (
        <Modal
            open={Boolean(product)}
            onClose={onClose}
            title={`Đánh giá sản phẩm: ${product?.ten ?? ""}`}
        >
            <form onSubmit={handleSubmit} className="space-y-4">
                <div>
                    <p className="text-xs font-semibold text-slate-700 mb-2">
                        Mức độ hài lòng của bạn (1 – 5 sao)
                    </p>
                    <StarRating
                        value={soSao}
                        interactive
                        onChange={setSoSao}
                        size="lg"
                    />
                </div>

                <Textarea
                    label="Nhận xét thực tế về sản phẩm"
                    rows={4}
                    required
                    value={binhLuan}
                    onChange={(e) => setBinhLuan(e.target.value)}
                    placeholder="Chia sẻ cảm nhận về chất liệu, kích cỡ, độ êm ái khi vận động..."
                />

                <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-semibold text-slate-700">
                            Hình ảnh thực tế ({danhSachFileAnh.length}/{MAX_REVIEW_IMAGES})
                        </p>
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
                            disabled={danhSachFileAnh.length >= MAX_REVIEW_IMAGES}
                            leftIcon={<Camera size={14} />}
                            onClick={() => oChonFileRef.current?.click()}
                        >
                            Chọn ảnh từ máy
                        </Button>
                    </div>

                    {danhSachPreviewUrl.length > 0 && (
                        <div className="flex flex-wrap gap-3 pt-1">
                            {danhSachPreviewUrl.map((previewUrl, idx) => (
                                <div
                                    key={`${previewUrl}-${idx}`}
                                    className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                                >
                                    {/* eslint-disable-next-line @next/next/no-img-element */}
                                    <img
                                        src={previewUrl}
                                        alt={`Xem trước ảnh đánh giá ${idx + 1}`}
                                        className="h-full w-full object-cover"
                                    />
                                    <button
                                        type="button"
                                        onClick={() => xoaAnhChon(idx)}
                                        aria-label={`Xóa ảnh đánh giá ${idx + 1}`}
                                        className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-md bg-slate-900/75 text-white hover:bg-danger transition-colors"
                                    >
                                        <Trash2 size={12} />
                                    </button>
                                </div>
                            ))}
                        </div>
                    )}
                    <p className="text-[11px] text-slate-500">
                        Tối đa {MAX_REVIEW_IMAGES} ảnh định dạng JPG, PNG hoặc WEBP (mỗi ảnh &le; 5MB).
                    </p>
                </div>

                <div className="flex justify-end gap-3 pt-2">
                    <Button type="button" variant="ghost" onClick={onClose}>
                        Đóng
                    </Button>
                    <Button type="submit" loading={dangGui}>
                        Gửi đánh giá
                    </Button>
                </div>
            </form>
        </Modal>
    );
}

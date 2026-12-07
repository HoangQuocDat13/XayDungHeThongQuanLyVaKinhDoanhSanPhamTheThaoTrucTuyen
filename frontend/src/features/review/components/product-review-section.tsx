"use client";

import Image from "next/image";
import { useMemo, useRef, useState } from "react";
import { Camera, MessageSquarePlus, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { StarRating } from "@/components/ui/star-rating";
import { Textarea } from "@/components/ui/textarea";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { taoDanhGiaMoiApi } from "@/features/review/services/reviews.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { cn, formatDate, isConfiguredImageHost } from "@/lib/utils";
import type { DanhGia } from "@/types";

interface ProductReviewSectionProps {
    productId: string;
    initialReviews: DanhGia[];
    onReviewsChange?: (nextReviews: DanhGia[]) => void;
}

const MAX_REVIEW_IMAGES = 3;

const INITIAL_REVIEW_FORM = {
    soSao: 5,
    binhLuan: "",
};

export function ProductReviewSection({
    productId,
    initialReviews,
    onReviewsChange,
}: ProductReviewSectionProps) {
    const user = useAuthStore((s) => s.user);

    const [reviews, setReviews] = useState<DanhGia[]>(initialReviews);
    const [starFilter, setStarFilter] = useState<number>(0);
    const [showReviewForm, setShowReviewForm] = useState<boolean>(false);
    const [dangGui, setDangGui] = useState<boolean>(false);
    const [form, setForm] = useState(INITIAL_REVIEW_FORM);
    const [danhSachFileAnh, setDanhSachFileAnh] = useState<File[]>([]);
    const [danhSachPreviewUrl, setDanhSachPreviewUrl] = useState<string[]>([]);

    const oChonFileRef = useRef<HTMLInputElement | null>(null);

    const filteredReviews = useMemo(
        () =>
            starFilter === 0
                ? reviews
                : reviews.filter((r) => r.soSao === starFilter),
        [reviews, starFilter]
    );

    const avgStars = useMemo(() => {
        if (reviews.length === 0) return 0;
        const sum = reviews.reduce((acc, r) => acc + r.soSao, 0);
        return sum / reviews.length;
    }, [reviews]);

    function handleFilesChange(e: React.ChangeEvent<HTMLInputElement>) {
        const tapFile = e.target.files;
        if (!tapFile || tapFile.length === 0) return;

        const soChoConLai = MAX_REVIEW_IMAGES - danhSachFileAnh.length;
        if (soChoConLai <= 0) {
            toast.warning(
                `Mỗi đánh giá chỉ được đính kèm tối đa ${MAX_REVIEW_IMAGES} hình ảnh.`
            );
            e.target.value = "";
            return;
        }

        const mangFile = Array.from(tapFile).slice(0, soChoConLai);
        if (tapFile.length > soChoConLai) {
            toast.info(
                `Chỉ chọn thêm ${soChoConLai} ảnh do giới hạn tối đa ${MAX_REVIEW_IMAGES} ảnh.`
            );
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

    async function handleReviewSubmit(e: React.FormEvent) {
        e.preventDefault();
        if (!user) {
            toast.warning("Vui lòng đăng nhập để gửi đánh giá sản phẩm!");
            return;
        }
        if (!form.binhLuan.trim()) {
            toast.error("Vui lòng chia sẻ cảm nhận của bạn về sản phẩm.");
            return;
        }

        setDangGui(true);
        try {
            const ketQua = await taoDanhGiaMoiApi({
                sanPhamId: productId,
                soSao: form.soSao,
                binhLuan: form.binhLuan.trim(),
                danhSachFileAnh,
            });

            const nextReviews = [ketQua.duLieu, ...reviews];
            setReviews(nextReviews);
            onReviewsChange?.(nextReviews);
            setForm(INITIAL_REVIEW_FORM);
            setDanhSachFileAnh([]);
            setDanhSachPreviewUrl([]);
            setShowReviewForm(false);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangGui(false);
        }
    }

    return (
        <section
            className="mt-12 rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs"
            aria-labelledby="product-reviews"
        >
            <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 pb-6">
                <div>
                    <h2
                        id="product-reviews"
                        className="text-xl font-bold text-slate-900 sm:text-2xl"
                    >
                        Đánh giá từ khách hàng
                    </h2>
                    <div className="mt-2 flex flex-wrap items-center gap-3">
                        <StarRating value={avgStars} size="md" />
                        <span className="text-sm font-semibold text-slate-900">
                            {avgStars.toFixed(1)} trên 5 sao
                        </span>
                        <span className="text-sm text-slate-600">
                            ({reviews.length} nhận xét hiển thị)
                        </span>
                    </div>
                </div>

                <Button
                    variant={showReviewForm ? "secondary" : "outline"}
                    leftIcon={<MessageSquarePlus size={17} />}
                    onClick={() => setShowReviewForm((v) => !v)}
                >
                    {showReviewForm ? "Đóng biểu mẫu" : "Viết đánh giá"}
                </Button>
            </div>

            {showReviewForm && (
                <form
                    onSubmit={handleReviewSubmit}
                    className="mt-6 rounded-2xl border border-teal-200/70 bg-primary-50/40 p-6 space-y-4"
                >
                    <h3 className="text-base font-semibold text-slate-900">
                        Chia sẻ trải nghiệm sử dụng sản phẩm
                    </h3>
                    <div>
                        <p className="mb-2 text-sm font-medium text-slate-800">
                            Mức độ hài lòng của bạn *
                        </p>
                        <StarRating
                            interactive
                            size="lg"
                            value={form.soSao}
                            onChange={(soSao) => setForm({ ...form, soSao })}
                        />
                    </div>
                    <Textarea
                        label="Nhận xét chi tiết"
                        required
                        value={form.binhLuan}
                        onChange={(e) => setForm({ ...form, binhLuan: e.target.value })}
                        placeholder="Cảm nhận của bạn về chất liệu, độ êm ái, kích cỡ sản phẩm..."
                    />
                    <div className="space-y-2">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                            <p className="text-sm font-medium text-slate-800">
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
                                        className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-white"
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
                        <p className="text-xs text-slate-500">
                            Đính kèm tối đa {MAX_REVIEW_IMAGES} ảnh định dạng JPG, PNG hoặc WEBP (mỗi ảnh &le; 5MB).
                        </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                        <Button type="submit" loading={dangGui}>
                            Gửi đánh giá
                        </Button>
                        <Button
                            type="button"
                            variant="ghost"
                            onClick={() => setShowReviewForm(false)}
                        >
                            Hủy
                        </Button>
                    </div>
                </form>
            )}

            <div className="mt-6 flex flex-wrap gap-2">
                {[0, 5, 4, 3, 2, 1].map((star) => (
                    <button
                        key={star}
                        type="button"
                        onClick={() => setStarFilter(star)}
                        aria-pressed={starFilter === star}
                        className={cn(
                            "min-h-9 rounded-full px-4 py-1.5 text-xs font-medium transition-colors",
                            starFilter === star
                                ? "bg-primary text-white"
                                : "bg-slate-100 text-slate-700 hover:bg-slate-200"
                        )}
                    >
                        {star === 0 ? "Tất cả" : `${star} sao`}
                    </button>
                ))}
            </div>

            {filteredReviews.length > 0 ? (
                <div className="mt-6 divide-y divide-slate-100">
                    {filteredReviews.map((review) => {
                        const reviewImages =
                            review.hinhAnh
                                ?.split(",")
                                .map((s) => s.trim())
                                .filter(Boolean) ?? [];

                        return (
                            <article key={review.id} className="py-6 first:pt-2 last:pb-0">
                                <div className="flex flex-wrap items-start justify-between gap-4">
                                    <div className="flex items-center gap-3">
                                        <Avatar
                                            src={review.nguoiDung?.anhDaiDien}
                                            name={review.nguoiDung?.hoTen ?? "Khách hàng"}
                                            size="md"
                                        />
                                        <div>
                                            <p className="text-sm font-semibold text-slate-900">
                                                {review.nguoiDung?.hoTen ?? "Khách hàng"}
                                            </p>
                                            <p className="mt-0.5 text-xs text-slate-500">
                                                {formatDate(review.ngayTao)}
                                            </p>
                                        </div>
                                    </div>
                                    <StarRating value={review.soSao} size="sm" />
                                </div>

                                {review.binhLuan && (
                                    <p className="mt-3 text-sm leading-relaxed text-slate-700">
                                        {review.binhLuan}
                                    </p>
                                )}

                                {reviewImages.length > 0 && (
                                    <div className="mt-4 flex flex-wrap gap-3">
                                        {reviewImages.map((src, i) => (
                                            <a
                                                key={`${src}-${i}`}
                                                href={src}
                                                target="_blank"
                                                rel="noreferrer"
                                                className="relative h-20 w-20 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                                            >
                                                <Image
                                                    src={src}
                                                    alt="Ảnh thực tế từ khách hàng"
                                                    fill
                                                    sizes="80px"
                                                    unoptimized={!isConfiguredImageHost(src)}
                                                    className="object-cover"
                                                />
                                            </a>
                                        ))}
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </div>
            ) : (
                <div className="mt-6">
                    <EmptyState
                        title="Chưa có đánh giá phù hợp"
                        description={
                            starFilter === 0
                                ? "Hãy là người đầu tiên chia sẻ cảm nhận về sản phẩm này."
                                : `Hiện chưa có nhận xét nào ở mức ${starFilter} sao.`
                        }
                    />
                </div>
            )}
        </section>
    );
}

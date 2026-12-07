"use client";

import Link from "next/link";
import { Star } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { StarRating } from "@/components/ui/star-rating";
import { formatDate } from "@/lib/utils";
import type { DanhGia } from "@/types";

export function ProfileReviewsTab({ reviews }: { reviews: DanhGia[] }) {
    return (
        <div>
            <h2 className="text-lg font-bold text-slate-900">
                Đánh giá sản phẩm đã gửi ({reviews.length})
            </h2>
            <p className="mt-1 text-sm text-slate-600">
                Lịch sử nhận xét của bạn về các sản phẩm đã trải nghiệm.
            </p>

            {reviews.length === 0 ? (
                <div className="mt-6">
                    <EmptyState
                        icon={Star}
                        title="Chưa có đánh giá nào"
                        description="Bạn chưa gửi nhận xét cho sản phẩm nào."
                    />
                </div>
            ) : (
                <div className="mt-6 space-y-4">
                    {reviews.map((review) => {
                        const prod = review.sanPham;
                        return (
                            <article
                                key={review.id}
                                className="rounded-2xl border border-slate-200 p-4 sm:p-6"
                            >
                                <div className="flex flex-wrap items-center justify-between gap-2">
                                    {prod ? (
                                        <Link
                                            href={`/products/${prod.duongDanNgan}`}
                                            className="text-sm font-bold text-primary hover:underline"
                                        >
                                            {prod.ten}
                                        </Link>
                                    ) : (
                                        <span className="text-sm font-bold text-slate-900">
                                            Sản phẩm thể thao
                                        </span>
                                    )}
                                    <span className="text-xs text-slate-500">
                                        {formatDate(review.ngayTao)}
                                    </span>
                                </div>
                                <div className="mt-2">
                                    <StarRating value={review.soSao} size="sm" />
                                </div>
                                {review.binhLuan && (
                                    <p className="mt-2 text-sm text-slate-700 leading-relaxed">
                                        {review.binhLuan}
                                    </p>
                                )}
                            </article>
                        );
                    })}
                </div>
            )}
        </div>
    );
}
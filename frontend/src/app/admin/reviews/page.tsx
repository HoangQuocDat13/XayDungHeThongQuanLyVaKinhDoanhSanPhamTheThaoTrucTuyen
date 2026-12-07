"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { ExternalLink, Eye, RefreshCw, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { StarRating } from "@/components/ui/star-rating";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import {
  layTatCaDanhGiaAdminApi,
  xoaDanhGiaAdminApi,
} from "@/features/review/services/reviews.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
  formatDate,
  formatDateTime,
  isConfiguredImageHost,
} from "@/lib/utils";
import type { DanhGia } from "@/types";

export default function AdminReviewsPage() {
  const [reviews, setReviews] = useState<DanhGia[]>([]);
  const [dangTaiDuLieu, setDangTaiDuLieu] = useState<boolean>(true);
  const [dangXoa, setDangXoa] = useState<boolean>(false);

  const [ratingFilter, setRatingFilter] = useState<string>("ALL");
  const [productFilter, setProductFilter] = useState<string>("ALL");

  const [selectedReview, setSelectedReview] = useState<DanhGia | null>(null);
  const [deletingReview, setDeletingReview] = useState<DanhGia | null>(null);

  async function taiDanhSachDanhGia() {
    setDangTaiDuLieu(true);
    try {
      const duLieu = await layTatCaDanhGiaAdminApi();
      setReviews(duLieu);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangTaiDuLieu(false);
    }
  }

  useEffect(function () {
    taiDanhSachDanhGia();
  }, []);

  async function handleDelete() {
    if (deletingReview === null) {
      return;
    }

    setDangXoa(true);
    try {
      const ketQua = await xoaDanhGiaAdminApi(deletingReview.id);

      setReviews(function (danhSachCu) {
        const danhSachConLai: DanhGia[] = [];
        for (let i = 0; i < danhSachCu.length; i = i + 1) {
          if (danhSachCu[i].id !== deletingReview.id) {
            danhSachConLai.push(danhSachCu[i]);
          }
        }
        return danhSachConLai;
      });

      if (selectedReview !== null && selectedReview.id === deletingReview.id) {
        setSelectedReview(null);
      }

      toast.info(ketQua.thongBao);
      setDeletingReview(null);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangXoa(false);
    }
  }

  const productOptions = useMemo(
    function () {
      const luaChon = [{ value: "ALL", label: "Tất cả sản phẩm" }];
      const daCo: string[] = [];
      for (let i = 0; i < reviews.length; i = i + 1) {
        const sp = reviews[i].sanPham;
        if (
          sp !== undefined &&
          sp !== null &&
          daCo.includes(sp.id) === false
        ) {
          daCo.push(sp.id);
          luaChon.push({ value: sp.id, label: sp.ten });
        }
      }
      return luaChon;
    },
    [reviews]
  );

  const filteredReviews = useMemo(
    function () {
      const ketQua: DanhGia[] = [];
      for (let i = 0; i < reviews.length; i = i + 1) {
        const review = reviews[i];
        if (
          ratingFilter !== "ALL" &&
          review.soSao !== Number(ratingFilter)
        ) {
          continue;
        }
        if (productFilter !== "ALL" && review.sanPhamId !== productFilter) {
          continue;
        }
        ketQua.push(review);
      }
      return ketQua;
    },
    [reviews, ratingFilter, productFilter]
  );

  const rows = useMemo<AdminTableRow[]>(
    function () {
      const danhSachHang: AdminTableRow[] = [];
      for (let i = 0; i < filteredReviews.length; i = i + 1) {
        const review = filteredReviews[i];
        const product = review.sanPham;
        const images = review.hinhAnh
          ? review.hinhAnh
            .split(",")
            .map(function (s) {
              return s.trim();
            })
            .filter(Boolean)
          : [];
        const reviewerName = review.nguoiDung?.hoTen ?? "Khách hàng";

        danhSachHang.push({
          id: review.id,
          searchable:
            (product?.ten ?? "") +
            " " +
            reviewerName +
            " " +
            (review.binhLuan ?? ""),
          cells: [
            <span
              key="product"
              className="block max-w-52 truncate font-semibold text-slate-900"
              title={product?.ten}
            >
              {product?.ten ?? "Sản phẩm"}
            </span>,
            <div key="reviewer" className="flex items-center gap-2.5">
              <Avatar
                src={review.nguoiDung?.anhDaiDien}
                name={reviewerName}
                size="sm"
              />
              <span className="font-medium text-slate-800">{reviewerName}</span>
            </div>,
            <div key="rating" className="flex items-center gap-2">
              <StarRating value={review.soSao} size="sm" />
              <span className="text-xs font-semibold text-slate-700">
                {review.soSao}/5
              </span>
            </div>,
            <p
              key="comment"
              className="max-w-72 truncate text-slate-700"
              title={review.binhLuan ?? ""}
            >
              {review.binhLuan || "Không có nhận xét văn bản"}
            </p>,
            images.length > 0 ? (
              <div key="images" className="flex items-center gap-2">
                <span className="relative block h-10 w-10 overflow-hidden rounded-lg border border-slate-200 bg-slate-50">
                  <Image
                    src={images[0]}
                    alt={"Ảnh đánh giá từ " + reviewerName}
                    fill
                    sizes="40px"
                    unoptimized={!isConfiguredImageHost(images[0])}
                    className="object-cover"
                  />
                </span>
                {images.length > 1 && (
                  <Badge size="sm" variant="muted">
                    +{images.length - 1}
                  </Badge>
                )}
              </div>
            ) : (
              <span key="images" className="text-xs text-slate-500">
                Không kèm ảnh
              </span>
            ),
            <span key="date" className="text-slate-700">
              {formatDate(review.ngayTao)}
            </span>,
            <div key="actions" className="flex flex-wrap items-center gap-2">
              <Button
                size="xs"
                variant="secondary"
                leftIcon={<Eye size={13} />}
                onClick={function () {
                  setSelectedReview(review);
                }}
              >
                Chi tiết
              </Button>
              <Button
                size="xs"
                variant="ghost"
                className="text-danger hover:bg-red-50 hover:text-danger"
                leftIcon={<Trash2 size={13} />}
                onClick={function () {
                  setDeletingReview(review);
                }}
              >
                Gỡ
              </Button>
            </div>,
          ],
        });
      }
      return danhSachHang;
    },
    [filteredReviews]
  );

  const modalProduct = selectedReview?.sanPham ?? null;
  const modalImages = selectedReview?.hinhAnh
    ? selectedReview.hinhAnh
      .split(",")
      .map(function (s) {
        return s.trim();
      })
      .filter(Boolean)
    : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Đánh giá sản phẩm
            </h2>
            <Badge variant="primary" size="sm">
              Tổng số: {reviews.length} đánh giá
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Theo dõi phản hồi thực tế, mức điểm sao và hình ảnh trải nghiệm sản phẩm từ khách hàng.
          </p>
        </div>
        <Button
          variant="outline"
          loading={dangTaiDuLieu}
          leftIcon={<RefreshCw size={15} />}
          onClick={taiDanhSachDanhGia}
        >
          Làm mới
        </Button>
      </div>

      <AdminDataTable
        columns={[
          "Sản phẩm",
          "Khách hàng",
          "Mức sao",
          "Nội dung bình luận",
          "Hình ảnh",
          "Ngày gửi",
          "Thao tác",
        ]}
        rows={rows}
        searchPlaceholder="Tìm tên sản phẩm, khách hàng hoặc nội dung đánh giá..."
        toolbar={
          <>
            <Select
              aria-label="Lọc theo số sao"
              value={ratingFilter}
              onChange={function (e) {
                setRatingFilter(e.target.value);
              }}
              options={[
                { value: "ALL", label: "Tất cả mức sao" },
                { value: "5", label: "5 sao (Tuyệt vời)" },
                { value: "4", label: "4 sao (Hài lòng)" },
                { value: "3", label: "3 sao (Bình thường)" },
                { value: "2", label: "2 sao (Chưa tốt)" },
                { value: "1", label: "1 sao (Rất tệ)" },
              ]}
            />
            <Select
              aria-label="Lọc theo sản phẩm"
              value={productFilter}
              onChange={function (e) {
                setProductFilter(e.target.value);
              }}
              options={productOptions}
            />
          </>
        }
      />

      <Modal
        open={Boolean(selectedReview)}
        onClose={function () {
          setSelectedReview(null);
        }}
        size="lg"
        title="Chi tiết đánh giá sản phẩm"
      >
        {selectedReview !== null && (
          <div className="space-y-6">
            {modalProduct !== null && (
              <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50/80 p-4">
                {modalProduct.anhDaiDien && (
                  <span className="relative h-14 w-14 shrink-0 overflow-hidden rounded-xl border border-slate-200 bg-white">
                    <Image
                      src={modalProduct.anhDaiDien}
                      alt={modalProduct.ten}
                      fill
                      sizes="56px"
                      unoptimized={
                        !isConfiguredImageHost(modalProduct.anhDaiDien)
                      }
                      className="object-cover"
                    />
                  </span>
                )}
                <div className="min-w-0">
                  <p className="text-xs font-medium text-slate-600">
                    Sản phẩm được đánh giá
                  </p>
                  <p className="font-semibold text-slate-900">
                    {modalProduct.ten}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex items-center gap-3">
                <Avatar
                  src={selectedReview.nguoiDung?.anhDaiDien}
                  name={selectedReview.nguoiDung?.hoTen ?? "Khách hàng"}
                  size="md"
                />
                <div>
                  <p className="font-semibold text-slate-900">
                    {selectedReview.nguoiDung?.hoTen ?? "Khách hàng"}
                  </p>
                  <p className="text-xs text-slate-600">
                    Đăng lúc {formatDateTime(selectedReview.ngayTao)}
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <StarRating value={selectedReview.soSao} size="md" />
                <Badge variant="primary">{selectedReview.soSao}/5 sao</Badge>
              </div>
            </div>

            <div className="rounded-2xl border border-slate-200 p-4">
              <p className="text-sm text-slate-800 leading-relaxed">
                {selectedReview.binhLuan ||
                  "Khách hàng chỉ chấm sao, không để lại bình luận văn bản."}
              </p>
            </div>

            {modalImages.length > 0 && (
              <div className="space-y-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  Ảnh thực tế từ khách hàng ({modalImages.length})
                </h3>
                <div className="flex flex-wrap gap-3">
                  {modalImages.map(function (imgUrl, idx) {
                    return (
                      <a
                        key={imgUrl + "-" + idx}
                        href={imgUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="group relative h-28 w-28 overflow-hidden rounded-2xl border border-slate-200 bg-slate-50"
                      >
                        <Image
                          src={imgUrl}
                          alt={"Ảnh đánh giá " + (idx + 1)}
                          fill
                          sizes="112px"
                          unoptimized={!isConfiguredImageHost(imgUrl)}
                          className="object-cover transition-transform group-hover:scale-105"
                        />
                        <span className="absolute right-1.5 top-1.5 flex h-6 w-6 items-center justify-center rounded-md bg-slate-900/70 text-white opacity-0 transition-opacity group-hover:opacity-100">
                          <ExternalLink size={12} aria-hidden="true" />
                        </span>
                      </a>
                    );
                  })}
                </div>
              </div>
            )}

            <div className="flex flex-wrap justify-between gap-2 border-t border-slate-100 pt-4">
              <Button
                variant="ghost"
                className="text-danger hover:bg-red-50 hover:text-danger"
                leftIcon={<Trash2 size={15} />}
                onClick={function () {
                  setDeletingReview(selectedReview);
                }}
              >
                Gỡ đánh giá vi phạm
              </Button>
              <Button
                variant="secondary"
                onClick={function () {
                  setSelectedReview(null);
                }}
              >
                Đóng
              </Button>
            </div>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingReview)}
        onClose={function () {
          setDeletingReview(null);
        }}
        onConfirm={handleDelete}
        title="Gỡ đánh giá này khỏi hệ thống?"
        description="Đánh giá và hình ảnh đính kèm trên Cloudinary sẽ bị xóa vĩnh viễn."
        confirmLabel="Xác nhận gỡ"
      />
    </div>
  );
}
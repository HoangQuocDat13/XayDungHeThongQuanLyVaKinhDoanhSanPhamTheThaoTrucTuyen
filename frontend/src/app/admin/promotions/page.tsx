"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Pencil,
  Plus,
  Power,
  RefreshCw,
  TicketPercent,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select } from "@/components/ui/select";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import { layDanhSachSanPhamAdminApi } from "@/features/product/services/products.service";
import { AdminPromotionModal } from "@/features/promotions/components/admin-promotion-modal";
import {
  doiTrangThaiKichHoatKhuyenMaiApi,
  layDanhSachKhuyenMaiAdminApi,
  xoaKhuyenMaiApi,
  type DuLieuKhuyenMaiAdmin,
} from "@/features/promotions/services/promotions.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatDate, formatVND, getLoaiKhuyenMaiLabel } from "@/lib/utils";
import type { SanPham } from "@/types";

export default function AdminPromotionsPage() {
  const [promotions, setPromotions] = useState<DuLieuKhuyenMaiAdmin[]>([]);
  const [productsList, setProductsList] = useState<SanPham[]>([]);
  const [dangTaiDuLieu, setDangTaiDuLieu] = useState<boolean>(true);
  const [dangXoaDuLieu, setDangXoaDuLieu] = useState<boolean>(false);

  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [typeFilter, setTypeFilter] = useState<string>("ALL");

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingPromotion, setEditingPromotion] =
    useState<DuLieuKhuyenMaiAdmin | null>(null);
  const [deletingPromotion, setDeletingPromotion] =
    useState<DuLieuKhuyenMaiAdmin | null>(null);

  async function taiDuLieuKhuyenMai() {
    setDangTaiDuLieu(true);
    try {
      const [dsKhuyenMai, dsSanPham] = await Promise.all([
        layDanhSachKhuyenMaiAdminApi(),
        layDanhSachSanPhamAdminApi(),
      ]);
      setPromotions(dsKhuyenMai);
      setProductsList(dsSanPham);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangTaiDuLieu(false);
    }
  }

  useEffect(() => {
    taiDuLieuKhuyenMai();
  }, []);

  function openCreate() {
    setEditingPromotion(null);
    setModalOpen(true);
  }

  function openEdit(promotion: DuLieuKhuyenMaiAdmin) {
    setEditingPromotion(promotion);
    setModalOpen(true);
  }

  function handleSavedPromotion(
    savedPromotion: DuLieuKhuyenMaiAdmin,
    isEdit: boolean
  ) {
    setPromotions((prev) =>
      isEdit
        ? prev.map((item) =>
          item.id === savedPromotion.id ? savedPromotion : item
        )
        : [savedPromotion, ...prev]
    );
  }

  async function handleToggleActive(promotion: DuLieuKhuyenMaiAdmin) {
    try {
      const ketQua = await doiTrangThaiKichHoatKhuyenMaiApi(
        promotion.id,
        !promotion.kichHoat
      );
      setPromotions((prev) =>
        prev.map((item) =>
          item.id === promotion.id ? ketQua.duLieu : item
        )
      );
      toast.info(ketQua.thongBao);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    }
  }

  async function handleDelete() {
    if (!deletingPromotion) return;

    setDangXoaDuLieu(true);
    try {
      const ketQua = await xoaKhuyenMaiApi(deletingPromotion.id);
      setPromotions((prev) =>
        prev.filter((item) => item.id !== deletingPromotion.id)
      );
      toast.info(ketQua.thongBao);
      setDeletingPromotion(null);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangXoaDuLieu(false);
    }
  }

  const filteredPromotions = useMemo(() => {
    return promotions.filter((item) => {
      if (statusFilter === "ACTIVE" && !item.kichHoat) return false;
      if (statusFilter === "INACTIVE" && item.kichHoat) return false;
      if (typeFilter !== "ALL" && item.loai !== typeFilter) return false;
      return true;
    });
  }, [promotions, statusFilter, typeFilter]);

  const rows = useMemo<AdminTableRow[]>(() => {
    return filteredPromotions.map((promotion) => ({
      id: promotion.id,
      searchable: `${promotion.ten} ${promotion.maGiamGia ?? "tự động"}`,
      cells: [
        <div key="name" className="flex items-start gap-3">
          <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-primary">
            <TicketPercent size={17} aria-hidden="true" />
          </span>
          <div className="min-w-0">
            <p className="font-semibold text-slate-900">{promotion.ten}</p>
            {promotion.maGiamGia ? (
              <p className="mt-1 inline-flex items-center rounded-md bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                Mã: {promotion.maGiamGia}
              </p>
            ) : (
              <p className="mt-1 text-xs text-slate-600">
                Giảm tự động không cần mã
              </p>
            )}
          </div>
        </div>,
        <span key="type" className="text-slate-700">
          {getLoaiKhuyenMaiLabel(promotion.loai)}
        </span>,
        <span key="value" className="font-bold text-primary">
          {promotion.loai === "PHAN_TRAM"
            ? `${promotion.giaTri}%`
            : formatVND(promotion.giaTri)}
        </span>,
        <div key="date" className="space-y-0.5 text-xs text-slate-700">
          <p>Từ: {formatDate(promotion.thoiGianBatDau)}</p>
          <p>Đến: {formatDate(promotion.thoiGianKetThuc)}</p>
        </div>,
        <div key="scope" className="space-y-0.5">
          <p className="font-medium text-slate-800">
            {promotion.soSanPhamApDung > 0
              ? `${promotion.soSanPhamApDung} sản phẩm chọn lọc`
              : "Toàn bộ đơn hàng"}
          </p>
          <p className="text-xs text-slate-600">
            Đã dùng: {promotion.soDonSuDung}
            {promotion.soLuotToiDa ? ` / ${promotion.soLuotToiDa}` : ""} đơn
          </p>
          {promotion.giaTriDonToiThieu && promotion.giaTriDonToiThieu > 0 ? (
            <p className="text-[11px] text-slate-500">
              Đơn tối thiểu: {formatVND(promotion.giaTriDonToiThieu)}
            </p>
          ) : null}
        </div>,
        <Badge
          key="status"
          variant={promotion.kichHoat ? "success" : "muted"}
          dot
        >
          {promotion.kichHoat ? "Đang bật" : "Đã tắt"}
        </Badge>,
        <div key="actions" className="flex flex-wrap items-center gap-2">
          <Button
            size="xs"
            variant="outline"
            leftIcon={<Power size={13} />}
            onClick={() => handleToggleActive(promotion)}
          >
            {promotion.kichHoat ? "Tắt" : "Bật"}
          </Button>
          <Button
            size="xs"
            variant="secondary"
            leftIcon={<Pencil size={13} />}
            onClick={() => openEdit(promotion)}
          >
            Sửa
          </Button>
          <Button
            size="xs"
            variant="ghost"
            className="text-danger hover:bg-red-50 hover:text-danger"
            leftIcon={<Trash2 size={13} />}
            onClick={() => setDeletingPromotion(promotion)}
          >
            Xóa
          </Button>
        </div>,
      ],
    }));
  }, [filteredPromotions]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Khuyến mãi</h2>
            <Badge variant="primary" size="sm">
              Tổng số: {promotions.length} chương trình
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Thiết lập mã giảm giá hoặc chương trình giảm tự động theo phần trăm, số tiền và danh sách sản phẩm áp dụng.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            loading={dangTaiDuLieu}
            leftIcon={<RefreshCw size={15} />}
            onClick={taiDuLieuKhuyenMai}
          >
            Làm mới
          </Button>
          <Button leftIcon={<Plus size={17} />} onClick={openCreate}>
            Tạo khuyến mãi
          </Button>
        </div>
      </div>

      <AdminDataTable
        columns={[
          "Chương trình",
          "Hình thức",
          "Mức giảm",
          "Thời gian hiệu lực",
          "Phạm vi áp dụng",
          "Trạng thái",
          "Thao tác",
        ]}
        rows={rows}
        searchPlaceholder="Tìm tên chương trình hoặc mã giảm giá..."
        toolbar={
          <>
            <Select
              aria-label="Lọc theo trạng thái khuyến mãi"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              options={[
                { value: "ALL", label: "Tất cả trạng thái" },
                { value: "ACTIVE", label: "Đang bật" },
                { value: "INACTIVE", label: "Đã tắt" },
              ]}
            />
            <Select
              aria-label="Lọc theo hình thức giảm"
              value={typeFilter}
              onChange={(e) => setTypeFilter(e.target.value)}
              options={[
                { value: "ALL", label: "Tất cả hình thức" },
                { value: "PHAN_TRAM", label: "Giảm theo phần trăm" },
                { value: "SO_TIEN", label: "Giảm theo số tiền" },
              ]}
            />
          </>
        }
      />

      <AdminPromotionModal
        open={modalOpen}
        editingPromotion={editingPromotion}
        productsList={productsList}
        onClose={() => setModalOpen(false)}
        onSaved={handleSavedPromotion}
      />

      <ConfirmDialog
        open={Boolean(deletingPromotion)}
        onClose={() => setDeletingPromotion(null)}
        onConfirm={handleDelete}
        loading={dangXoaDuLieu}
        title={`Xóa chương trình "${deletingPromotion?.ten ?? ""}"?`}
        description="Chương trình khuyến mãi này sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu."
      />
    </div>
  );
}
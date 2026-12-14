"use client";

import { useEffect, useMemo, useState } from "react";
import {
  Building2,
  Eye,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Tabs } from "@/components/ui/tabs";
import { AdminImportReceiptModal } from "@/features/inventory/components/admin-import-receipt-modal";
import { AdminReceiptDetailModal } from "@/features/inventory/components/admin-receipt-detail-modal";
import { AdminSupplierModal } from "@/features/inventory/components/admin-supplier-modal";
import {
  layDanhSachNhaCungCapApi,
  layDanhSachPhieuNhapKhoApi,
  xoaNhaCungCapApi,
} from "@/features/inventory/services/inventory.service";
import { layDanhSachSanPhamAdminApi } from "@/features/product/services/products.service";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatDateTime, formatVND } from "@/lib/utils";
import type { NhaCungCap, PhieuNhapKho, SanPham } from "@/types";

export default function AdminInventoryPage() {
  const { user } = useAuthStore();
  const isAdmin = user?.vaiTro === "QUAN_TRI_VIEN";

  const [activeTab, setActiveTab] = useState<string>("RECEIPTS");
  const [receipts, setReceipts] = useState<PhieuNhapKho[]>([]);
  const [suppliers, setSuppliers] = useState<NhaCungCap[]>([]);
  const [products, setProducts] = useState<SanPham[]>([]);
  const [dangTai, setDangTai] = useState<boolean>(true);

  const [importModalOpen, setImportModalOpen] = useState<boolean>(false);
  const [selectedReceipt, setSelectedReceipt] = useState<PhieuNhapKho | null>(
    null
  );
  const [supplierModalOpen, setSupplierModalOpen] = useState<boolean>(false);
  const [editingSupplier, setEditingSupplier] = useState<NhaCungCap | null>(
    null
  );
  const [deletingSupplier, setDeletingSupplier] = useState<NhaCungCap | null>(
    null
  );

  async function taiDuLieuKho() {
    setDangTai(true);
    try {
      const [dsPhieu, dsNcc, dsSp] = await Promise.all([
        layDanhSachPhieuNhapKhoApi(),
        layDanhSachNhaCungCapApi(),
        layDanhSachSanPhamAdminApi(),
      ]);
      setReceipts(dsPhieu);
      setSuppliers(dsNcc);
      setProducts(dsSp);
    } catch (error: unknown) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangTai(false);
    }
  }

  useEffect(() => {
    taiDuLieuKho();
  }, []);

  async function handleConfirmDeleteSupplier() {
    if (!deletingSupplier) return;
    try {
      const res = await xoaNhaCungCapApi(deletingSupplier.id);
      setSuppliers((prev) => prev.filter((s) => s.id !== deletingSupplier.id));
      toast.success(res.thongBao);
    } catch (error: unknown) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDeletingSupplier(null);
    }
  }

  const receiptRows: AdminTableRow[] = useMemo(
    () =>
      receipts.map((phieu) => ({
        id: phieu.id,
        searchable: [
          phieu.maPhieuNhap,
          phieu.soHoaDon ?? "",
          phieu.nhaCungCap?.ten ?? "",
          phieu.nhaCungCap?.maSoThue ?? "",
        ].join(" "),
        cells: [
          <div key="code">
            <button
              type="button"
              onClick={() => setSelectedReceipt(phieu)}
              className="font-mono text-sm font-semibold text-primary hover:underline"
            >
              {phieu.maPhieuNhap}
            </button>
            <p className="mt-0.5 text-xs text-slate-600">
              {phieu.chiTiet?.length ?? 0} biến thể
            </p>
          </div>,
          <div key="supplier">
            <p className="font-medium text-slate-900">
              {phieu.nhaCungCap?.ten ?? "—"}
            </p>
            {phieu.nhaCungCap?.maSoThue && (
              <p className="mt-0.5 font-mono text-xs text-slate-600">
                MST: {phieu.nhaCungCap.maSoThue}
              </p>
            )}
          </div>,
          <div key="invoice" className="space-y-1">
            <p className="font-mono text-xs font-semibold text-slate-800">
              {phieu.soHoaDon ?? "—"}
            </p>
            {phieu.anhChungTu ? (
              <Badge size="sm" variant="success">
                Có ảnh chứng từ
              </Badge>
            ) : (
              <Badge size="sm" variant="default">
                Chưa đính kèm ảnh
              </Badge>
            )}
          </div>,
          <span key="total" className="font-bold text-slate-900">
            {formatVND(phieu.tongTienNhap)}
          </span>,
          <span key="date" className="text-xs text-slate-600">
            {formatDateTime(phieu.ngayNhap)}
          </span>,
          <Button
            key="action"
            size="xs"
            variant="secondary"
            leftIcon={<Eye size={14} />}
            onClick={() => setSelectedReceipt(phieu)}
          >
            Xem chi tiết
          </Button>,
        ],
      })),
    [receipts]
  );

  const supplierRows: AdminTableRow[] = useMemo(
    () =>
      suppliers.map((ncc) => ({
        id: ncc.id,
        searchable: [
          ncc.ten,
          ncc.maSoThue ?? "",
          ncc.soDienThoai ?? "",
          ncc.email ?? "",
          ncc.diaChi ?? "",
        ].join(" "),
        cells: [
          <div key="name">
            <p className="font-semibold text-slate-900">{ncc.ten}</p>
            {ncc.diaChi && (
              <p className="mt-0.5 text-xs text-slate-600 line-clamp-1">
                {ncc.diaChi}
              </p>
            )}
          </div>,
          <span key="tax" className="font-mono text-xs text-slate-700">
            {ncc.maSoThue ?? "—"}
          </span>,
          <div key="contact" className="text-xs text-slate-700">
            <p>{ncc.soDienThoai ?? "—"}</p>
            {ncc.email && <p className="text-slate-500">{ncc.email}</p>}
          </div>,
          <span key="count" className="font-semibold text-slate-800">
            {ncc._count?.phieuNhap ?? 0} phiếu
          </span>,
          <Badge
            key="status"
            size="sm"
            variant={ncc.kichHoat ? "success" : "default"}
          >
            {ncc.kichHoat ? "Đang hợp tác" : "Ngừng hợp tác"}
          </Badge>,
          <div key="actions" className="flex items-center gap-2">
            <Button
              size="xs"
              variant="secondary"
              leftIcon={<Pencil size={13} />}
              onClick={() => {
                setEditingSupplier(ncc);
                setSupplierModalOpen(true);
              }}
            >
              Sửa
            </Button>
            {isAdmin && (
              <Button
                size="xs"
                variant="outline"
                leftIcon={<Trash2 size={13} />}
                onClick={() => setDeletingSupplier(ncc)}
                className="border-red-200 text-danger hover:bg-red-50"
              >
                Xóa
              </Button>
            )}
          </div>,
        ],
      })),
    [suppliers, isAdmin]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Kho &amp; Nhập hàng
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý danh mục nhà cung cấp và lập phiếu nhập kho kèm hóa đơn chứng từ nguồn gốc hàng hóa.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            loading={dangTai}
            leftIcon={<RefreshCw size={15} />}
            onClick={taiDuLieuKho}
          >
            Làm mới
          </Button>
          <Button
            variant="secondary"
            leftIcon={<Building2 size={15} />}
            onClick={() => {
              setEditingSupplier(null);
              setSupplierModalOpen(true);
            }}
          >
            Thêm nhà cung cấp
          </Button>
          <Button
            leftIcon={<Plus size={15} />}
            onClick={() => setImportModalOpen(true)}
          >
            Lập phiếu nhập kho
          </Button>
        </div>
      </div>

      <Tabs
        items={[
          {
            key: "RECEIPTS",
            label: "Phiếu nhập kho",
            count: receipts.length,
          },
          {
            key: "SUPPLIERS",
            label: "Nhà cung cấp",
            count: suppliers.length,
          },
        ]}
        activeKey={activeTab}
        onChange={setActiveTab}
        variant="pills"
        ariaLabel="Chuyển giữa Phiếu nhập kho và Nhà cung cấp"
      />

      {activeTab === "RECEIPTS" ? (
        <AdminDataTable
          columns={[
            "Mã phiếu",
            "Nhà cung cấp",
            "Hóa đơn / Chứng từ",
            "Tổng tiền nhập",
            "Ngày nhập",
            "Thao tác",
          ]}
          rows={receiptRows}
          searchPlaceholder="Tìm theo mã phiếu, số hóa đơn, tên hoặc MST nhà cung cấp..."
        />
      ) : (
        <AdminDataTable
          columns={[
            "Nhà cung cấp",
            "Mã số thuế",
            "Liên hệ",
            "Số phiếu nhập",
            "Trạng thái",
            "Thao tác",
          ]}
          rows={supplierRows}
          searchPlaceholder="Tìm theo tên nhà cung cấp, mã số thuế, số điện thoại..."
        />
      )}

      <AdminImportReceiptModal
        open={importModalOpen}
        suppliers={suppliers}
        products={products}
        onClose={() => setImportModalOpen(false)}
        onCreated={(newReceipt) => {
          setReceipts((prev) => [newReceipt, ...prev]);
          // Tải lại danh sách sản phẩm & nhà cung cấp để cập nhật số tồn và số phiếu
          void taiDuLieuKho();
        }}
      />

      <AdminReceiptDetailModal
        receipt={selectedReceipt}
        onClose={() => setSelectedReceipt(null)}
      />

      <AdminSupplierModal
        open={supplierModalOpen}
        editingSupplier={editingSupplier}
        onClose={() => setSupplierModalOpen(false)}
        onSaved={(saved, isEdit) => {
          if (isEdit) {
            setSuppliers((prev) =>
              prev.map((s) => (s.id === saved.id ? saved : s))
            );
          } else {
            setSuppliers((prev) => [saved, ...prev]);
          }
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingSupplier)}
        onClose={() => setDeletingSupplier(null)}
        onConfirm={handleConfirmDeleteSupplier}
        variant="danger"
        title={`Xóa nhà cung cấp "${deletingSupplier?.ten ?? ""}"?`}
        description="Thao tác này chỉ thực hiện được khi nhà cung cấp chưa phát sinh phiếu nhập kho nào."
        confirmLabel="Xác nhận xóa"
      />
    </div>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import {
  Eye,
  EyeOff,
  History,
  Layers,
  Package,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import { AdminProductFormModal } from "@/features/product/components/admin-product-form-modal";
import { AdminVariantManagerModal } from "@/features/product/components/admin-variant-manager-modal";
import {
  doiTrangThaiAnHienSanPhamApi,
  layDanhSachSanPhamAdminApi,
  layLichSuBienDongKhoAdminApi,
  xoaSanPhamApi,
} from "@/features/product/services/products.service";
import { layDanhSachMonTheThaoApi } from "@/features/sport/services/sports.service";
import { layDanhSachThuongHieuApi } from "@/features/brand/services/brands.service";
import { layDanhSachNhaCungCapApi } from "@/features/inventory/services/inventory.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
  formatDateTime,
  formatVND,
  getLoaiSanPhamLabel,
  isConfiguredImageHost,
} from "@/lib/utils";
import type {
  LichSuTonKho,
  MonTheThao,
  NhaCungCap,
  SanPham,
  ThuongHieu,
} from "@/types";

export default function AdminProductsPage() {
  const [products, setProducts] = useState<SanPham[]>([]);
  const [sportsList, setSportsList] = useState<MonTheThao[]>([]);
  const [brandsList, setBrandsList] = useState<ThuongHieu[]>([]);
  const [suppliersList, setSuppliersList] = useState<NhaCungCap[]>([]);
  const [dangTaiDuLieu, setDangTaiDuLieu] = useState<boolean>(true);

  const [sportFilter, setSportFilter] = useState<string>("ALL");
  const [brandFilter, setBrandFilter] = useState<string>("ALL");
  const [visibilityFilter, setVisibilityFilter] = useState<string>("ALL");

  const [productModalOpen, setProductModalOpen] = useState<boolean>(false);
  const [editingProduct, setEditingProduct] = useState<SanPham | null>(null);
  const [deletingProduct, setDeletingProduct] = useState<SanPham | null>(null);
  const [variantProductId, setVariantProductId] = useState<string | null>(null);
  const [inventoryLogsOpen, setInventoryLogsOpen] = useState<boolean>(false);
  const [inventoryLogs, setInventoryLogs] = useState<LichSuTonKho[]>([]);
  const [dangTaiLogKho, setDangTaiLogKho] = useState<boolean>(false);

  async function moModalLichSuKho() {
    setInventoryLogsOpen(true);
    setDangTaiLogKho(true);
    try {
      const dsLog = await layLichSuBienDongKhoAdminApi();
      setInventoryLogs(dsLog);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangTaiLogKho(false);
    }
  }

  async function taiToanBoDuLieu() {
    setDangTaiDuLieu(true);
    try {
      const [dsSanPham, dsMonTheThao, dsThuongHieu, dsNhaCungCap] =
        await Promise.all([
          layDanhSachSanPhamAdminApi(),
          layDanhSachMonTheThaoApi(),
          layDanhSachThuongHieuApi(),
          layDanhSachNhaCungCapApi().catch(() => []),
        ]);
      setProducts(dsSanPham);
      setSportsList(dsMonTheThao);
      setBrandsList(dsThuongHieu);
      setSuppliersList(dsNhaCungCap);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangTaiDuLieu(false);
    }
  }

  useEffect(() => {
    taiToanBoDuLieu();
  }, []);

  const activeVariantProduct = useMemo(
    () => products.find((p) => p.id === variantProductId) ?? null,
    [products, variantProductId]
  );

  function openAddProduct() {
    if (sportsList.length === 0 || brandsList.length === 0) {
      toast.warning(
        "Vui lòng tạo ít nhất 1 Môn thể thao và 1 Thương hiệu trước khi thêm sản phẩm!"
      );
      return;
    }
    setEditingProduct(null);
    setProductModalOpen(true);
  }

  async function handleToggleVisibility(product: SanPham) {
    try {
      const ketQua = await doiTrangThaiAnHienSanPhamApi(
        product.id,
        !product.anHien
      );
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? ketQua.duLieu : p))
      );
      toast.info(ketQua.thongBao);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    }
  }

  async function handleConfirmDeleteProduct() {
    if (!deletingProduct) return;
    try {
      const ketQua = await xoaSanPhamApi(deletingProduct.id);
      setProducts((prev) => prev.filter((p) => p.id !== deletingProduct.id));
      toast.info(ketQua.thongBao);
      setDeletingProduct(null);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    }
  }

  const filteredProducts = useMemo(
    () =>
      products.filter((product) => {
        if (sportFilter !== "ALL" && product.monTheThaoId !== sportFilter)
          return false;
        if (brandFilter !== "ALL" && product.thuongHieuId !== brandFilter)
          return false;
        if (visibilityFilter === "VISIBLE" && !product.anHien) return false;
        if (visibilityFilter === "HIDDEN" && product.anHien) return false;
        return true;
      }),
    [products, sportFilter, brandFilter, visibilityFilter]
  );

  const rows = useMemo<AdminTableRow[]>(
    () =>
      filteredProducts.map((product) => {
        const variants = product.bienThe ?? [];
        const totalStock = variants.reduce((sum, v) => sum + v.soLuongTon, 0);
        const displayPrice = product.giaHienThi || variants[0]?.gia || 0;
        const tenThuongHieu = product.thuongHieu?.ten ?? "Chưa gắn hãng";
        const tenMonTheThao = product.monTheThao?.ten ?? "Chưa phân loại";

        return {
          id: product.id,
          searchable: [
            product.ten,
            product.duongDanNgan,
            tenThuongHieu,
            tenMonTheThao,
            ...variants.map((v) => v.sku),
          ].join(" "),
          cells: [
            <div key="product" className="flex items-center gap-3 min-w-0">
              <span className="relative flex h-12 w-12 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                {product.anhDaiDien ? (
                  <Image
                    src={product.anhDaiDien}
                    alt={product.ten}
                    fill
                    sizes="48px"
                    unoptimized={!isConfiguredImageHost(product.anhDaiDien)}
                    className="object-cover"
                  />
                ) : (
                  <Package size={18} className="text-slate-400" />
                )}
              </span>
              <div className="min-w-0">
                <p className="max-w-60 truncate font-semibold text-slate-900">
                  {product.ten}
                </p>
                <p className="mt-0.5 text-xs text-slate-600">
                  {tenThuongHieu} · /{product.duongDanNgan}
                </p>
              </div>
            </div>,
            <div key="sport" className="space-y-1">
              <Badge variant="info">{tenMonTheThao}</Badge>
              <p className="text-xs text-slate-600">
                {getLoaiSanPhamLabel(product.loaiSanPham)}
              </p>
            </div>,
            <div key="variants" className="space-y-1">
              <p className="font-medium text-slate-800">
                {variants.length} biến thể
              </p>
              {variants.length === 0 ? (
                <Badge variant="warning" size="sm">
                  Chưa có SKU
                </Badge>
              ) : totalStock === 0 ? (
                <Badge variant="danger" size="sm">
                  Hết hàng
                </Badge>
              ) : (
                <p className="text-xs text-slate-600">Tồn kho: {totalStock}</p>
              )}
            </div>,
            <span key="price" className="font-semibold text-slate-900">
              {displayPrice > 0 ? formatVND(displayPrice) : "Chưa định giá"}
            </span>,
            <Badge
              key="visible"
              variant={product.anHien ? "success" : "muted"}
              dot
            >
              {product.anHien ? "Đang hiển thị" : "Đang ẩn"}
            </Badge>,
            <div key="actions" className="flex flex-wrap items-center gap-2">
              <Button
                size="xs"
                variant="outline"
                leftIcon={<Layers size={14} />}
                onClick={() => setVariantProductId(product.id)}
              >
                Biến thể ({variants.length})
              </Button>
              <Button
                size="xs"
                variant="secondary"
                leftIcon={<Pencil size={14} />}
                onClick={() => {
                  setEditingProduct(product);
                  setProductModalOpen(true);
                }}
              >
                Sửa
              </Button>
              <Button
                size="xs"
                variant="ghost"
                leftIcon={
                  product.anHien ? <EyeOff size={14} /> : <Eye size={14} />
                }
                onClick={() => handleToggleVisibility(product)}
              >
                {product.anHien ? "Ẩn" : "Hiện"}
              </Button>
              <Button
                size="xs"
                variant="ghost"
                className="text-danger hover:bg-red-50 hover:text-danger"
                leftIcon={<Trash2 size={14} />}
                onClick={() => setDeletingProduct(product)}
              >
                Xóa
              </Button>
            </div>,
          ],
        };
      }),
    [filteredProducts]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Sản phẩm &amp; Biến thể
            </h2>
            <Badge variant="primary" size="sm">
              Tổng số: {products.length} sản phẩm
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý thông tin sản phẩm, thương hiệu, môn thể thao, trạng thái hiển thị và danh mục biến thể SKU.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="outline"
            leftIcon={<History size={15} />}
            onClick={moModalLichSuKho}
          >
            Lịch sử biến động kho
          </Button>
          <Button
            variant="outline"
            loading={dangTaiDuLieu}
            leftIcon={<RefreshCw size={15} />}
            onClick={taiToanBoDuLieu}
          >
            Làm mới
          </Button>
          <Button leftIcon={<Plus size={17} />} onClick={openAddProduct}>
            Thêm sản phẩm mới
          </Button>
        </div>
      </div>

      <AdminDataTable
        columns={[
          "Sản phẩm",
          "Môn thể thao",
          "Biến thể & Tồn kho",
          "Giá hiển thị",
          "Trạng thái",
          "Thao tác",
        ]}
        rows={rows}
        searchPlaceholder="Tìm tên sản phẩm, mã SKU, thương hiệu..."
        toolbar={
          <>
            <Select
              aria-label="Lọc theo môn thể thao"
              value={sportFilter}
              onChange={(e) => setSportFilter(e.target.value)}
              options={[
                { value: "ALL", label: "Tất cả môn thể thao" },
                ...sportsList.map((s) => ({ value: s.id, label: s.ten })),
              ]}
            />
            <Select
              aria-label="Lọc theo thương hiệu"
              value={brandFilter}
              onChange={(e) => setBrandFilter(e.target.value)}
              options={[
                { value: "ALL", label: "Tất cả thương hiệu" },
                ...brandsList.map((b) => ({ value: b.id, label: b.ten })),
              ]}
            />
            <Select
              aria-label="Lọc theo trạng thái hiển thị"
              value={visibilityFilter}
              onChange={(e) => setVisibilityFilter(e.target.value)}
              options={[
                { value: "ALL", label: "Tất cả trạng thái" },
                { value: "VISIBLE", label: "Đang hiển thị" },
                { value: "HIDDEN", label: "Đang ẩn" },
              ]}
            />
          </>
        }
      />

      <AdminProductFormModal
        open={productModalOpen}
        editingProduct={editingProduct}
        sportsList={sportsList}
        brandsList={brandsList}
        suppliersList={suppliersList}
        onClose={() => setProductModalOpen(false)}
        onSaved={(savedProduct, isEdit) => {
          setProducts((prev) =>
            isEdit
              ? prev.map((p) => (p.id === savedProduct.id ? savedProduct : p))
              : [savedProduct, ...prev]
          );
        }}
      />

      <AdminVariantManagerModal
        product={activeVariantProduct}
        onClose={() => setVariantProductId(null)}
        onProductUpdated={(updatedProduct) => {
          setProducts((prev) =>
            prev.map((p) => (p.id === updatedProduct.id ? updatedProduct : p))
          );
        }}
      />

      <ConfirmDialog
        open={Boolean(deletingProduct)}
        onClose={() => setDeletingProduct(null)}
        onConfirm={handleConfirmDeleteProduct}
        title={`Xóa sản phẩm "${deletingProduct?.ten ?? ""}"?`}
        description="Sản phẩm cùng toàn bộ biến thể và hình ảnh trên Cloudinary sẽ bị xóa vĩnh viễn."
      />

      <Modal
        open={inventoryLogsOpen}
        onClose={() => setInventoryLogsOpen(false)}
        size="xl"
        title="Nhật ký biến động tồn kho"
        description="Theo dõi lịch sử Nhập kho, Xuất bán đơn hàng, Hoàn hủy, Đổi trả và Điều chỉnh kiểm kê của từng SKU."
      >
        {dangTaiLogKho ? (
          <div className="py-12 text-center text-sm text-slate-600">
            Đang tải lịch sử biến động tồn kho...
          </div>
        ) : inventoryLogs.length === 0 ? (
          <div className="py-12 text-center text-sm text-slate-600">
            Chưa có bản ghi biến động tồn kho nào.
          </div>
        ) : (
          <div className="max-h-[480px] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[720px] text-left text-xs">
              <thead className="sticky top-0 border-b border-slate-200 bg-slate-50 font-semibold uppercase text-slate-600">
                <tr>
                  <th className="px-3.5 py-3">Thời điểm</th>
                  <th className="px-3.5 py-3">SKU / Sản phẩm</th>
                  <th className="px-3.5 py-3">Loại</th>
                  <th className="px-3.5 py-3">Thay đổi</th>
                  <th className="px-3.5 py-3">Tồn sau</th>
                  <th className="px-3.5 py-3">Ghi chú / Người thực hiện</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {inventoryLogs.map((log) => {
                  const isPositive = log.soLuongThayDoi > 0;
                  const loaiLabels: Record<string, string> = {
                    NHAP_KHO: "Nhập kho",
                    XUAT_BAN: "Xuất bán",
                    HOAN_HUY: "Hoàn hủy đơn",
                    DOI_TRA: "Đổi / Trả hàng",
                    DIEU_CHINH: "Kiểm kê / Điều chỉnh",
                  };
                  return (
                    <tr key={log.id} className="hover:bg-slate-50/70">
                      <td className="px-3.5 py-3 whitespace-nowrap text-slate-600">
                        {formatDateTime(log.thoiDiem)}
                      </td>
                      <td className="px-3.5 py-3">
                        <p className="font-mono font-semibold text-slate-900">
                          {log.bienThe?.sku ?? "—"}
                        </p>
                        <p className="text-slate-600 truncate max-w-52">
                          {log.bienThe?.sanPham?.ten ?? ""} ({log.bienThe?.mauSac} · Cỡ{" "}
                          {log.bienThe?.kichCo})
                        </p>
                      </td>
                      <td className="px-3.5 py-3">
                        <Badge
                          size="sm"
                          variant={
                            log.loai === "NHAP_KHO" || log.loai === "HOAN_HUY"
                              ? "success"
                              : log.loai === "XUAT_BAN"
                                ? "info"
                                : "warning"
                          }
                        >
                          {loaiLabels[log.loai] ?? log.loai}
                        </Badge>
                      </td>
                      <td
                        className={`px-3.5 py-3 font-bold ${
                          isPositive ? "text-emerald-700" : "text-danger"
                        }`}
                      >
                        {isPositive
                          ? `+${log.soLuongThayDoi}`
                          : log.soLuongThayDoi}
                      </td>
                      <td className="px-3.5 py-3 font-semibold text-slate-900">
                        {log.tonSauKhiDoi}
                      </td>
                      <td className="px-3.5 py-3 text-slate-700">
                        <p>{log.ghiChu ?? "—"}</p>
                        {log.nhanVien && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            NV: {log.nhanVien.hoTen}
                          </p>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Modal>
    </div>
  );
}
"use client";

import Image from "next/image";
import { useEffect, useMemo, useRef, useState } from "react";
import { Camera, Pencil, Plus, RefreshCw, Tag, Trash2 } from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import {
  capNhatThuongHieuApi,
  layDanhSachThuongHieuApi,
  taoThuongHieuApi,
  xoaThuongHieuApi,
} from "@/features/brand/services/brands.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { isConfiguredImageHost } from "@/lib/utils";
import type { ThuongHieu } from "@/types";

export default function AdminBrandsPage() {
  const [brands, setBrands] = useState<ThuongHieu[]>([]);
  const [dangTaiDanhSach, setDangTaiDanhSach] = useState<boolean>(true);
  const [dangLuuDuLieu, setDangLuuDuLieu] = useState<boolean>(false);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingBrand, setEditingBrand] = useState<ThuongHieu | null>(null);
  const [deletingBrand, setDeletingBrand] = useState<ThuongHieu | null>(null);

  const [ten, setTen] = useState<string>("");
  const [anhLogo, setAnhLogo] = useState<string>("");
  const [fileLogoMoi, setFileLogoMoi] = useState<File | null>(null);
  const [anhXemTruoc, setAnhXemTruoc] = useState<string | null>(null);

  const oChonFileLogoRef = useRef<HTMLInputElement | null>(null);

  // Hàm tải danh sách thương hiệu từ Database
  async function taiDanhSachThuongHieu() {
    setDangTaiDanhSach(true);
    try {
      const duLieu = await layDanhSachThuongHieuApi();
      setBrands(duLieu);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangTaiDanhSach(false);
    }
  }

  useEffect(function () {
    taiDanhSachThuongHieu();
  }, []);

  function openAdd() {
    setEditingBrand(null);
    setTen("");
    setAnhLogo("");
    setFileLogoMoi(null);
    setAnhXemTruoc(null);
    setModalOpen(true);
  }

  function openEdit(brand: ThuongHieu) {
    setEditingBrand(brand);
    setTen(brand.ten);
    if (brand.anhLogo !== undefined && brand.anhLogo !== null) {
      setAnhLogo(brand.anhLogo);
      setAnhXemTruoc(brand.anhLogo);
    } else {
      setAnhLogo("");
      setAnhXemTruoc(null);
    }
    setFileLogoMoi(null);
    setModalOpen(true);
  }

  // Xử lý khi chọn file ảnh logo từ máy tính
  function xuLyChonFileLogo(event: React.ChangeEvent<HTMLInputElement>) {
    const danhSachFile = event.target.files;
    if (danhSachFile === null || danhSachFile.length === 0) {
      return;
    }

    const fileChon: File = danhSachFile[0];
    setFileLogoMoi(fileChon);

    const duongDanTam: string = URL.createObjectURL(fileChon);
    setAnhXemTruoc(duongDanTam);
  }

  // Xử lý Tạo mới hoặc Cập nhật thương hiệu
  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const tenDaCat: string = ten.trim();
    if (tenDaCat === "") {
      toast.error("Vui lòng nhập tên thương hiệu.");
      return;
    }

    setDangLuuDuLieu(true);
    try {
      if (editingBrand !== null) {
        const ketQuaCapNhat = await capNhatThuongHieuApi(editingBrand.id, {
          ten: tenDaCat,
          anhLogo: anhLogo.trim(),
          fileLogo: fileLogoMoi,
        });

        setBrands(function (danhSachCu) {
          const danhSachMoi: ThuongHieu[] = [];
          for (let i = 0; i < danhSachCu.length; i = i + 1) {
            const item = danhSachCu[i];
            if (item.id === editingBrand.id) {
              danhSachMoi.push(ketQuaCapNhat.duLieu);
            } else {
              danhSachMoi.push(item);
            }
          }
          return danhSachMoi;
        });

        toast.success(ketQuaCapNhat.thongBao);
      } else {
        const ketQuaTaoMoi = await taoThuongHieuApi({
          ten: tenDaCat,
          anhLogo: anhLogo.trim(),
          fileLogo: fileLogoMoi,
        });

        setBrands(function (danhSachCu) {
          return [ketQuaTaoMoi.duLieu, ...danhSachCu];
        });

        toast.success(ketQuaTaoMoi.thongBao);
      }

      setModalOpen(false);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangLuuDuLieu(false);
    }
  }

  // Xử lý Xóa thương hiệu
  async function handleDelete() {
    if (deletingBrand === null) {
      return;
    }

    setDangLuuDuLieu(true);
    try {
      const ketQua = await xoaThuongHieuApi(deletingBrand.id);

      setBrands(function (danhSachCu) {
        const danhSachConLai: ThuongHieu[] = [];
        for (let i = 0; i < danhSachCu.length; i = i + 1) {
          if (danhSachCu[i].id !== deletingBrand.id) {
            danhSachConLai.push(danhSachCu[i]);
          }
        }
        return danhSachConLai;
      });

      toast.info(ketQua.thongBao);
      setDeletingBrand(null);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangLuuDuLieu(false);
    }
  }

  const rows = useMemo<AdminTableRow[]>(
    function () {
      const danhSachHang: AdminTableRow[] = [];

      for (let i = 0; i < brands.length; i = i + 1) {
        const brand = brands[i];

        let soLuongSanPham: number = 0;
        if (brand._count !== undefined && brand._count.sanPham !== undefined) {
          soLuongSanPham = brand._count.sanPham;
        }

        danhSachHang.push({
          id: brand.id,
          searchable: brand.ten,
          cells: [
            <div key="brand" className="flex items-center gap-3">
              <span className="relative flex h-11 w-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
                {brand.anhLogo ? (
                  <Image
                    src={brand.anhLogo}
                    alt={brand.ten}
                    fill
                    sizes="56px"
                    unoptimized={!isConfiguredImageHost(brand.anhLogo)}
                    className="object-contain p-1.5"
                  />
                ) : (
                  <Tag size={18} className="text-primary" aria-hidden="true" />
                )}
              </span>
              <span className="font-semibold text-slate-900">{brand.ten}</span>
            </div>,
            <span key="count" className="font-medium text-slate-800">
              {soLuongSanPham} sản phẩm
            </span>,
            <Badge key="status" variant="success" dot>
              Đang hợp tác
            </Badge>,
            <div key="actions" className="flex items-center gap-2">
              <Button
                size="xs"
                variant="secondary"
                leftIcon={<Pencil size={14} />}
                onClick={function () {
                  openEdit(brand);
                }}
              >
                Sửa
              </Button>
              <Button
                size="xs"
                variant="ghost"
                className="text-danger hover:bg-red-50 hover:text-danger"
                leftIcon={<Trash2 size={14} />}
                onClick={function () {
                  setDeletingBrand(brand);
                }}
              >
                Xóa
              </Button>
            </div>,
          ],
        });
      }

      return danhSachHang;
    },
    [brands]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Thương hiệu</h2>
            <Badge variant="primary" size="sm">
              Tổng số: {brands.length} thương hiệu
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Thêm mới, chỉnh sửa thông tin thương hiệu và tải ảnh Logo lên Cloudinary.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            loading={dangTaiDanhSach}
            leftIcon={<RefreshCw size={15} />}
            onClick={taiDanhSachThuongHieu}
          >
            Làm mới
          </Button>
          <Button leftIcon={<Plus size={17} />} onClick={openAdd}>
            Thêm thương hiệu
          </Button>
        </div>
      </div>

      <AdminDataTable
        columns={["Thương hiệu", "Số lượng sản phẩm", "Trạng thái", "Thao tác"]}
        rows={rows}
        searchPlaceholder="Tìm kiếm tên thương hiệu..."
      />

      <Modal
        open={modalOpen}
        onClose={function () {
          setModalOpen(false);
        }}
        title={
          editingBrand !== null
            ? "Chỉnh sửa thương hiệu"
            : "Thêm thương hiệu mới"
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Tên thương hiệu"
            required
            value={ten}
            onChange={function (e) {
              setTen(e.target.value);
            }}
            placeholder="Ví dụ: Nike, Adidas, Mizuno..."
          />

          {/* Khu vực tải ảnh Logo lên Cloudinary */}
          <div className="space-y-2">
            <p className="text-sm font-medium text-slate-800">
              Ảnh biểu trưng (Logo thương hiệu)
            </p>
            <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
              <div className="relative flex h-14 w-20 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                {anhXemTruoc !== null && anhXemTruoc !== "" ? (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img
                    src={anhXemTruoc}
                    alt="Xem trước logo"
                    className="h-full w-full object-contain p-1.5"
                  />
                ) : (
                  <Tag size={20} className="text-slate-400" />
                )}
              </div>
              <div className="space-y-1.5">
                <input
                  ref={oChonFileLogoRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={xuLyChonFileLogo}
                  className="hidden"
                />
                <div className="flex flex-wrap items-center gap-2">
                  <Button
                    type="button"
                    size="xs"
                    variant="outline"
                    leftIcon={<Camera size={14} />}
                    onClick={function () {
                      if (oChonFileLogoRef.current !== null) {
                        oChonFileLogoRef.current.click();
                      }
                    }}
                  >
                    Chọn ảnh từ máy
                  </Button>
                  {anhXemTruoc !== null && (
                    <Button
                      type="button"
                      size="xs"
                      variant="ghost"
                      className="text-danger"
                      onClick={function () {
                        setFileLogoMoi(null);
                        setAnhLogo("");
                        setAnhXemTruoc(null);
                        if (oChonFileLogoRef.current !== null) {
                          oChonFileLogoRef.current.value = "";
                        }
                      }}
                    >
                      Gỡ ảnh
                    </Button>
                  )}
                </div>
                <p className="text-xs text-slate-500">
                  Tự động tải lên Cloudinary (JPG, PNG, WEBP tối đa 5MB).
                </p>
              </div>
            </div>
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={function () {
                setModalOpen(false);
              }}
            >
              Hủy
            </Button>
            <Button type="submit" loading={dangLuuDuLieu}>
              {editingBrand !== null ? "Lưu thay đổi" : "Tạo thương hiệu"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingBrand)}
        onClose={function () {
          setDeletingBrand(null);
        }}
        onConfirm={handleDelete}
        title={"Xóa thương hiệu \"" + (deletingBrand?.ten ?? "") + "\"?"}
        description="Thương hiệu và ảnh Logo trên Cloudinary sẽ bị xóa vĩnh viễn (chỉ xóa được khi chưa có sản phẩm nào thuộc thương hiệu này)."
      />
    </div>
  );
}
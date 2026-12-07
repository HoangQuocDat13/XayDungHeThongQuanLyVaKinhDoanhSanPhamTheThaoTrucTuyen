"use client";

import { useEffect, useMemo, useState } from "react";
import { Pencil, Plus, RefreshCw, Trash2 } from "lucide-react";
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
  capNhatMonTheThaoApi,
  layDanhSachMonTheThaoApi,
  taoMonTheThaoApi,
  xoaMonTheThaoApi,
} from "@/features/sport/services/sports.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import type { MonTheThao } from "@/types";

function slugifyVi(str: string): string {
  return str
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function AdminSportsPage() {
  const [sports, setSports] = useState<MonTheThao[]>([]);
  const [dangTaiDanhSach, setDangTaiDanhSach] = useState<boolean>(true);
  const [dangLuuDuLieu, setDangLuuDuLieu] = useState<boolean>(false);

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingSport, setEditingSport] = useState<MonTheThao | null>(null);
  const [deletingSport, setDeletingSport] = useState<MonTheThao | null>(null);

  const [ten, setTen] = useState<string>("");
  const [slug, setSlug] = useState<string>("");

  // Hàm tải danh sách môn thể thao từ Database
  async function taiDanhSachMonTheThao() {
    setDangTaiDanhSach(true);
    try {
      const duLieu = await layDanhSachMonTheThaoApi();
      setSports(duLieu);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangTaiDanhSach(false);
    }
  }

  useEffect(function () {
    taiDanhSachMonTheThao();
  }, []);

  function openAdd() {
    setEditingSport(null);
    setTen("");
    setSlug("");
    setModalOpen(true);
  }

  function openEdit(sport: MonTheThao) {
    setEditingSport(sport);
    setTen(sport.ten);
    setSlug(sport.duongDanNgan);
    setModalOpen(true);
  }

  // Xử lý Tạo mới hoặc Cập nhật môn thể thao
  async function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const tenDaCat: string = ten.trim();
    if (tenDaCat === "") {
      toast.error("Vui lòng nhập tên môn thể thao.");
      return;
    }

    let finalSlug: string = slug.trim();
    if (finalSlug === "") {
      finalSlug = slugifyVi(tenDaCat);
    } else {
      finalSlug = slugifyVi(finalSlug);
    }

    setDangLuuDuLieu(true);
    try {
      if (editingSport !== null) {
        const ketQuaCapNhat = await capNhatMonTheThaoApi(editingSport.id, {
          ten: tenDaCat,
          duongDanNgan: finalSlug,
        });

        setSports(function (danhSachCu) {
          const danhSachMoi: MonTheThao[] = [];
          for (let i = 0; i < danhSachCu.length; i = i + 1) {
            const item = danhSachCu[i];
            if (item.id === editingSport.id) {
              danhSachMoi.push(ketQuaCapNhat.duLieu);
            } else {
              danhSachMoi.push(item);
            }
          }
          return danhSachMoi;
        });

        toast.success(ketQuaCapNhat.thongBao);
      } else {
        const ketQuaTaoMoi = await taoMonTheThaoApi({
          ten: tenDaCat,
          duongDanNgan: finalSlug,
        });

        setSports(function (danhSachCu) {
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

  // Xử lý Xóa môn thể thao
  async function handleDelete() {
    if (deletingSport === null) {
      return;
    }

    setDangLuuDuLieu(true);
    try {
      const ketQua = await xoaMonTheThaoApi(deletingSport.id);

      setSports(function (danhSachCu) {
        const danhSachConLai: MonTheThao[] = [];
        for (let i = 0; i < danhSachCu.length; i = i + 1) {
          if (danhSachCu[i].id !== deletingSport.id) {
            danhSachConLai.push(danhSachCu[i]);
          }
        }
        return danhSachConLai;
      });

      toast.info(ketQua.thongBao);
      setDeletingSport(null);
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

      for (let i = 0; i < sports.length; i = i + 1) {
        const sport = sports[i];

        let soLuongSanPham: number = 0;
        if (sport._count !== undefined && sport._count.sanPham !== undefined) {
          soLuongSanPham = sport._count.sanPham;
        }

        danhSachHang.push({
          id: sport.id,
          searchable: sport.ten + " " + sport.duongDanNgan,
          cells: [
            <span key="name" className="font-semibold text-slate-900">
              {sport.ten}
            </span>,
            <code
              key="slug"
              className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-medium text-slate-700"
            >
              /sports/{sport.duongDanNgan}
            </code>,
            <span key="count" className="font-medium text-slate-800">
              {soLuongSanPham} sản phẩm
            </span>,
            <div key="actions" className="flex items-center gap-2">
              <Button
                size="xs"
                variant="secondary"
                leftIcon={<Pencil size={14} />}
                onClick={function () {
                  openEdit(sport);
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
                  setDeletingSport(sport);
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
    [sports]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">Môn thể thao</h2>
            <Badge variant="primary" size="sm">
              Tổng số: {sports.length} bộ môn
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Quản lý các bộ môn thể thao đóng vai trò phân loại sản phẩm trên cửa hàng.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            loading={dangTaiDanhSach}
            leftIcon={<RefreshCw size={15} />}
            onClick={taiDanhSachMonTheThao}
          >
            Làm mới
          </Button>
          <Button leftIcon={<Plus size={17} />} onClick={openAdd}>
            Thêm môn thể thao
          </Button>
        </div>
      </div>

      <AdminDataTable
        columns={["Tên môn thể thao", "Đường dẫn ngắn", "Số sản phẩm", "Thao tác"]}
        rows={rows}
        searchPlaceholder="Tìm tên môn thể thao hoặc đường dẫn..."
      />

      <Modal
        open={modalOpen}
        onClose={function () {
          setModalOpen(false);
        }}
        title={
          editingSport !== null
            ? "Chỉnh sửa môn thể thao"
            : "Thêm môn thể thao mới"
        }
      >
        <form onSubmit={handleSave} className="space-y-4">
          <Input
            label="Tên môn thể thao"
            required
            value={ten}
            onChange={function (e) {
              const giaTriMoi: string = e.target.value;
              setTen(giaTriMoi);
              if (editingSport === null) {
                setSlug(slugifyVi(giaTriMoi));
              }
            }}
            placeholder="Ví dụ: Cầu lông, Đạp xe..."
          />
          <Input
            label="Đường dẫn ngắn (slug)"
            required
            value={slug}
            onChange={function (e) {
              setSlug(slugifyVi(e.target.value));
            }}
            placeholder="cau-long"
          />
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
              {editingSport !== null ? "Lưu thay đổi" : "Tạo môn thể thao"}
            </Button>
          </div>
        </form>
      </Modal>

      <ConfirmDialog
        open={Boolean(deletingSport)}
        onClose={function () {
          setDeletingSport(null);
        }}
        onConfirm={handleDelete}
        title={"Xóa môn thể thao \"" + (deletingSport?.ten ?? "") + "\"?"}
        description="Môn thể thao này sẽ bị xóa vĩnh viễn khỏi cơ sở dữ liệu (chỉ xóa được khi chưa có sản phẩm nào thuộc môn này)."
      />
    </div>
  );
}
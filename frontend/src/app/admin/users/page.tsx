"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, Lock, Plus, RefreshCw, Unlock } from "lucide-react";
import { toast } from "react-toastify";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import {
  capNhatTrangThaiTaiKhoanAdminApi,
  capNhatVaiTroTaiKhoanAdminApi,
  layDanhSachNguoiDungAdminApi,
  taoTaiKhoanAdminApi,
  type NguoiDungAdmin,
} from "@/features/user/services/users.service";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatDate, getVaiTroLabel, getVaiTroVariant } from "@/lib/utils";
import type { VaiTro } from "@/types";

export default function AdminUsersPage() {
  const currentUser = useAuthStore(function (state) {
    return state.user;
  });

  const [users, setUsers] = useState<NguoiDungAdmin[]>([]);
  const [dangTaiDanhSach, setDangTaiDanhSach] = useState<boolean>(true);
  const [dangXuLyCapNhat, setDangXuLyCapNhat] = useState<boolean>(false);

  const [roleFilter, setRoleFilter] = useState<string>("ALL");
  const [statusFilter, setStatusFilter] = useState<string>("ALL");
  const [viewingUser, setViewingUser] = useState<NguoiDungAdmin | null>(null);
  const [togglingUser, setTogglingUser] = useState<NguoiDungAdmin | null>(null);
  const [createModalOpen, setCreateModalOpen] = useState<boolean>(false);
  const [createForm, setCreateForm] = useState<{
    hoTen: string;
    email: string;
    matKhau: string;
    soDienThoai: string;
    vaiTro: VaiTro;
  }>({
    hoTen: "",
    email: "",
    matKhau: "",
    soDienThoai: "",
    vaiTro: "NHAN_VIEN",
  });

  async function xuLyTaoTaiKhoanMoi(e: React.FormEvent) {
    e.preventDefault();
    if (!createForm.hoTen.trim() || !createForm.email.trim() || !createForm.matKhau.trim()) {
      toast.error("Vui lòng nhập đầy đủ họ tên, email và mật khẩu.");
      return;
    }
    setDangXuLyCapNhat(true);
    try {
      const ketQua = await taoTaiKhoanAdminApi({
        hoTen: createForm.hoTen.trim(),
        email: createForm.email.trim(),
        matKhau: createForm.matKhau,
        soDienThoai: createForm.soDienThoai.trim() || null,
        vaiTro: createForm.vaiTro,
      });
      setUsers((prev) => [ketQua.duLieu, ...prev]);
      toast.success(ketQua.thongBao);
      setCreateModalOpen(false);
      setCreateForm({
        hoTen: "",
        email: "",
        matKhau: "",
        soDienThoai: "",
        vaiTro: "NHAN_VIEN",
      });
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangXuLyCapNhat(false);
    }
  }

  // Hàm tải danh sách người dùng từ Backend
  async function taiDanhSachNguoiDung() {
    setDangTaiDanhSach(true);
    try {
      const duLieu = await layDanhSachNguoiDungAdminApi();
      setUsers(duLieu);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangTaiDanhSach(false);
    }
  }

  useEffect(function () {
    taiDanhSachNguoiDung();
  }, []);

  // Xử lý Khóa / Mở khóa tài khoản
  async function handleConfirmToggle() {
    if (togglingUser === null) {
      return;
    }

    let trangThaiTiepTheo: boolean = true;
    if (togglingUser.trangThai === true) {
      trangThaiTiepTheo = false;
    }

    setDangXuLyCapNhat(true);
    try {
      const ketQua = await capNhatTrangThaiTaiKhoanAdminApi(
        togglingUser.id,
        trangThaiTiepTheo
      );

      // Cập nhật lại danh sách trên giao diện
      setUsers(function (danhSachHienTai) {
        const danhSachMoi: NguoiDungAdmin[] = [];
        for (let i = 0; i < danhSachHienTai.length; i = i + 1) {
          const item = danhSachHienTai[i];
          if (item.id === togglingUser.id) {
            danhSachMoi.push({
              ...item,
              trangThai: ketQua.trangThai,
            });
          } else {
            danhSachMoi.push(item);
          }
        }
        return danhSachMoi;
      });

      toast.success(ketQua.thongBao);
      setTogglingUser(null);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangXuLyCapNhat(false);
    }
  }

  // Xử lý thay đổi vai trò tài khoản trong Modal chi tiết
  async function xuLyDoiVaiTro(taiKhoanId: string, vaiTroMoi: VaiTro) {
    setDangXuLyCapNhat(true);
    try {
      const ketQua = await capNhatVaiTroTaiKhoanAdminApi(taiKhoanId, vaiTroMoi);

      setUsers(function (danhSachHienTai) {
        const danhSachMoi: NguoiDungAdmin[] = [];
        for (let i = 0; i < danhSachHienTai.length; i = i + 1) {
          const item = danhSachHienTai[i];
          if (item.id === taiKhoanId) {
            danhSachMoi.push({
              ...item,
              vaiTro: ketQua.vaiTro,
            });
          } else {
            danhSachMoi.push(item);
          }
        }
        return danhSachMoi;
      });

      if (viewingUser !== null && viewingUser.id === taiKhoanId) {
        setViewingUser({
          ...viewingUser,
          vaiTro: ketQua.vaiTro,
        });
      }

      toast.success(ketQua.thongBao);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangXuLyCapNhat(false);
    }
  }

  const rows = useMemo<AdminTableRow[]>(
    function () {
      const danhSachDaLoc: NguoiDungAdmin[] = [];

      for (let i = 0; i < users.length; i = i + 1) {
        const userItem = users[i];

        // 1. Kiểm tra bộ lọc vai trò
        let thoaManVaiTro: boolean = false;
        if (roleFilter === "ALL" || userItem.vaiTro === roleFilter) {
          thoaManVaiTro = true;
        }

        // 2. Kiểm tra bộ lọc trạng thái
        let thoaManTrangThai: boolean = false;
        if (statusFilter === "ALL") {
          thoaManTrangThai = true;
        } else if (statusFilter === "ACTIVE" && userItem.trangThai === true) {
          thoaManTrangThai = true;
        } else if (statusFilter === "LOCKED" && userItem.trangThai === false) {
          thoaManTrangThai = true;
        }

        if (thoaManVaiTro === true && thoaManTrangThai === true) {
          danhSachDaLoc.push(userItem);
        }
      }

      const danhSachHang: AdminTableRow[] = [];
      for (let i = 0; i < danhSachDaLoc.length; i = i + 1) {
        const user = danhSachDaLoc[i];

        let soDienThoaiTimKiem: string = "";
        if (user.soDienThoai !== null) {
          soDienThoaiTimKiem = user.soDienThoai;
        }

        const chuoiTimKiem: string =
          user.hoTen +
          " " +
          user.email +
          " " +
          soDienThoaiTimKiem +
          " " +
          getVaiTroLabel(user.vaiTro);

        let laTaiKhoanDangDangNhap: boolean = false;
        if (currentUser !== null && currentUser.id === user.id) {
          laTaiKhoanDangDangNhap = true;
        }

        danhSachHang.push({
          id: user.id,
          searchable: chuoiTimKiem,
          cells: [
            <div key="user" className="flex items-center gap-3 min-w-0">
              <Avatar src={user.anhDaiDien} name={user.hoTen} size="sm" />
              <div className="min-w-0">
                <p className="truncate font-semibold text-slate-900">
                  {user.hoTen}
                </p>
                <p className="truncate text-xs text-slate-600">{user.email}</p>
              </div>
            </div>,
            <Badge key="role" variant={getVaiTroVariant(user.vaiTro)}>
              {getVaiTroLabel(user.vaiTro)}
            </Badge>,
            <Badge
              key="status"
              variant={user.trangThai ? "success" : "danger"}
              dot
            >
              {user.trangThai ? "Đang hoạt động" : "Đang bị khóa"}
            </Badge>,
            <span key="created" className="text-slate-600">
              {formatDate(user.ngayTao)}
            </span>,
            <div key="actions" className="flex flex-wrap items-center gap-2">
              <Button
                size="xs"
                variant="secondary"
                leftIcon={<Eye size={14} />}
                onClick={function () {
                  setViewingUser(user);
                }}
              >
                Hồ sơ
              </Button>
              <Button
                size="xs"
                disabled={laTaiKhoanDangDangNhap}
                variant={user.trangThai ? "outline" : "primary"}
                leftIcon={
                  user.trangThai ? <Lock size={14} /> : <Unlock size={14} />
                }
                onClick={function () {
                  setTogglingUser(user);
                }}
              >
                {user.trangThai ? "Khóa" : "Mở khóa"}
              </Button>
            </div>,
          ],
        });
      }

      return danhSachHang;
    },
    [roleFilter, statusFilter, users, currentUser]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-bold text-slate-900">
            Tài khoản & Người dùng
          </h2>
          <p className="mt-1 text-sm text-slate-600">
            Tra cứu hồ sơ, lọc theo vai trò và khóa/mở khóa tài khoản truy cập.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <Badge variant="primary">Tổng số: {users.length} tài khoản</Badge>
          <Button
            size="sm"
            variant="outline"
            loading={dangTaiDanhSach}
            leftIcon={<RefreshCw size={14} />}
            onClick={taiDanhSachNguoiDung}
          >
            Làm mới
          </Button>
          <Button
            size="sm"
            leftIcon={<Plus size={16} />}
            onClick={() => setCreateModalOpen(true)}
          >
            Tạo tài khoản mới
          </Button>
        </div>
      </div>

      <AdminDataTable
        columns={[
          "Người dùng",
          "Vai trò",
          "Trạng thái",
          "Ngày đăng ký",
          "Thao tác",
        ]}
        rows={rows}
        searchPlaceholder="Tìm theo họ tên, email hoặc số điện thoại..."
        toolbar={
          <>
            <Select
              aria-label="Lọc theo vai trò"
              value={roleFilter}
              onChange={function (e) {
                setRoleFilter(e.target.value);
              }}
              options={[
                { value: "ALL", label: "Mọi vai trò" },
                { value: "QUAN_TRI_VIEN", label: "Quản trị viên" },
                { value: "NHAN_VIEN", label: "Nhân viên" },
                { value: "KHACH_HANG", label: "Khách hàng" },
              ]}
            />
            <Select
              aria-label="Lọc theo trạng thái tài khoản"
              value={statusFilter}
              onChange={function (e) {
                setStatusFilter(e.target.value);
              }}
              options={[
                { value: "ALL", label: "Mọi trạng thái" },
                { value: "ACTIVE", label: "Đang hoạt động" },
                { value: "LOCKED", label: "Đang bị khóa" },
              ]}
            />
          </>
        }
      />

      {/* Profile Modal */}
      <Modal
        open={Boolean(viewingUser)}
        onClose={function () {
          setViewingUser(null);
        }}
        title="Chi tiết hồ sơ người dùng"
        footer={
          <Button
            variant="secondary"
            onClick={function () {
              setViewingUser(null);
            }}
          >
            Đóng
          </Button>
        }
      >
        {viewingUser !== null && (
          <div className="space-y-4">
            <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
              <Avatar
                src={viewingUser.anhDaiDien}
                name={viewingUser.hoTen}
                size="lg"
              />
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {viewingUser.hoTen}
                </h3>
                <p className="text-sm text-slate-600">{viewingUser.email}</p>
                <div className="mt-2 flex flex-wrap gap-2">
                  <Badge
                    size="sm"
                    variant={getVaiTroVariant(viewingUser.vaiTro)}
                  >
                    {getVaiTroLabel(viewingUser.vaiTro)}
                  </Badge>
                  <Badge
                    size="sm"
                    variant={viewingUser.trangThai ? "success" : "danger"}
                  >
                    {viewingUser.trangThai ? "Đang hoạt động" : "Đã khóa"}
                  </Badge>
                </div>
              </div>
            </div>

            <dl className="grid gap-4 sm:grid-cols-2 text-sm">
              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-xs text-slate-500">Số điện thoại</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {viewingUser.soDienThoai !== null
                    ? viewingUser.soDienThoai
                    : "Chưa cập nhật"}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-4">
                <dt className="text-xs text-slate-500">Ngày tạo tài khoản</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {formatDate(viewingUser.ngayTao)}
                </dd>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 sm:col-span-2">
                <dt className="text-xs text-slate-500">Phương thức đăng nhập</dt>
                <dd className="mt-1 font-semibold text-slate-900">
                  {viewingUser.phuongThuc === "GOOGLE"
                    ? "Đăng nhập nhanh qua Google OAuth"
                    : "Tài khoản hệ thống (Email & Mật khẩu)"}
                </dd>
              </div>
            </dl>

            {/* Khu vực phân quyền Vai trò cho tài khoản */}
            {currentUser !== null && currentUser.id !== viewingUser.id && (
              <div className="border-t border-slate-100 pt-4">
                <Select
                  label="Phân quyền vai trò tài khoản"
                  disabled={dangXuLyCapNhat}
                  value={viewingUser.vaiTro}
                  onChange={function (e) {
                    const vaiTroChon = e.target.value as VaiTro;
                    xuLyDoiVaiTro(viewingUser.id, vaiTroChon);
                  }}
                  options={[
                    { value: "KHACH_HANG", label: "Khách hàng" },
                    { value: "NHAN_VIEN", label: "Nhân viên" },
                    { value: "QUAN_TRI_VIEN", label: "Quản trị viên" },
                  ]}
                />
              </div>
            )}
          </div>
        )}
      </Modal>

      {/* Lock/Unlock Confirm */}
      <ConfirmDialog
        open={Boolean(togglingUser)}
        onClose={function () {
          setTogglingUser(null);
        }}
        onConfirm={handleConfirmToggle}
        variant={togglingUser?.trangThai ? "danger" : "primary"}
        title={
          togglingUser?.trangThai
            ? "Khóa tài khoản " + togglingUser.hoTen + "?"
            : "Mở khóa tài khoản " + (togglingUser?.hoTen ?? "") + "?"
        }
        description={
          togglingUser?.trangThai
            ? "Người dùng sẽ tạm thời không thể đăng nhập hoặc đặt đơn mới cho đến khi được mở khóa lại."
            : "Tài khoản sẽ được khôi phục quyền truy cập bình thường."
        }
        confirmLabel={
          togglingUser?.trangThai ? "Xác nhận khóa" : "Mở khóa ngay"
        }
      />

      {/* Modal tạo tài khoản mới */}
      <Modal
        open={createModalOpen}
        onClose={() => setCreateModalOpen(false)}
        title="Tạo tài khoản nhân viên / người dùng mới"
        description="Cấp tài khoản đăng nhập hệ thống mới cho Nhân viên, Quản trị viên hoặc Khách hàng."
      >
        <form onSubmit={xuLyTaoTaiKhoanMoi} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Họ và tên"
              required
              value={createForm.hoTen}
              onChange={(e) =>
                setCreateForm({ ...createForm, hoTen: e.target.value })
              }
              placeholder="Nguyễn Văn A"
            />
            <Select
              label="Vai trò tài khoản"
              value={createForm.vaiTro}
              onChange={(e) =>
                setCreateForm({
                  ...createForm,
                  vaiTro: e.target.value as VaiTro,
                })
              }
              options={[
                { value: "NHAN_VIEN", label: "Nhân viên" },
                { value: "QUAN_TRI_VIEN", label: "Quản trị viên" },
                { value: "KHACH_HANG", label: "Khách hàng" },
              ]}
            />
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Input
              label="Địa chỉ Email"
              type="email"
              required
              value={createForm.email}
              onChange={(e) =>
                setCreateForm({ ...createForm, email: e.target.value })
              }
              placeholder="nhanvien@sportzone.vn"
            />
            <Input
              label="Số điện thoại (Tùy chọn)"
              type="tel"
              value={createForm.soDienThoai}
              onChange={(e) =>
                setCreateForm({ ...createForm, soDienThoai: e.target.value })
              }
              placeholder="0901234567"
            />
          </div>
          <Input
            label="Mật khẩu khởi tạo"
            type="password"
            required
            value={createForm.matKhau}
            onChange={(e) =>
              setCreateForm({ ...createForm, matKhau: e.target.value })
            }
            placeholder="Tối thiểu 6 ký tự"
          />
          <div className="flex justify-end gap-2 pt-2">
            <Button
              type="button"
              variant="secondary"
              onClick={() => setCreateModalOpen(false)}
            >
              Hủy
            </Button>
            <Button type="submit" loading={dangXuLyCapNhat}>
              Tạo tài khoản
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
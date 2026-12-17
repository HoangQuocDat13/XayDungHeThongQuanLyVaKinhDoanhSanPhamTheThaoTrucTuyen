"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { DiaChi, NguoiDung, PhuongThucDangNhap, VaiTro } from "@/types";
import type { ThongTinNguoiDungPhanHoi } from "../services/auth.service";

export interface AuthUser {
  id: string;
  email: string;
  hoTen: string;
  anhDaiDien?: string | null;
  vaiTro: VaiTro;
  phuongThuc?: PhuongThucDangNhap;
  nguoiDung?: NguoiDung;
}

interface AuthStore {
  user: AuthUser | null;
  accessToken: string | null;
  isAuthenticated: boolean;
  login: (user: AuthUser, token: string) => void;
  logout: () => void;
  updateProfile: (data: Partial<AuthUser>) => void;
  updateAddresses: (addresses: DiaChi[]) => void;
}

// Hàm kiểm tra xem chuỗi JWT Token đã hết hạn (quá 2 tiếng) hay chưa
export function kiemTraTokenDaHetHan(token: string | null): boolean {
  if (token === null || token === "") {
    return true;
  }

  try {
    // Chuỗi JWT gồm 3 phần ngăn cách bởi dấu chấm: Header.Payload.Signature
    const cacPhanToken: string[] = token.split(".");
    if (cacPhanToken.length !== 3) {
      return true;
    }

    // Giải mã phần Payload (phần thứ 2) từ chuẩn Base64
    const chuoiPayloadBase64: string = cacPhanToken[1]
      .replace(/-/g, "+")
      .replace(/_/g, "/");
    const chuoiJsonPayload: string = window.atob(chuoiPayloadBase64);
    const duLieuPayload = JSON.parse(chuoiJsonPayload);

    // Trường exp trong JWT lưu thời điểm hết hạn tính bằng giây
    if (typeof duLieuPayload.exp !== "number") {
      return false;
    }

    const thoiGianHienTaiGiay: number = Math.floor(Date.now() / 1000);
    if (thoiGianHienTaiGiay >= duLieuPayload.exp) {
      // Thời gian hiện tại đã vượt quá thời điểm hết hạn -> Token đã hết hạn
      return true;
    }

    return false;
  } catch (error) {
    return true;
  }
}

// Hàm chuyển đổi dữ liệu từ Backend trả về sang cấu trúc AuthUser của Frontend
export function chuyenDoiDuLieuNguoiDung(
  duLieuBackend: ThongTinNguoiDungPhanHoi
): AuthUser {
  const ngayHienTai: string = new Date().toISOString();

  let idHoSoNguoiDung: string = "nd-" + duLieuBackend.taiKhoanId;
  if (duLieuBackend.nguoiDungId !== null) {
    idHoSoNguoiDung = duLieuBackend.nguoiDungId;
  }

  let anhDaiDienNguoiDung: string | null = null;
  if (
    duLieuBackend.anhDaiDien !== undefined &&
    duLieuBackend.anhDaiDien !== null
  ) {
    anhDaiDienNguoiDung = duLieuBackend.anhDaiDien;
  }

  const hoSoNguoiDung: NguoiDung = {
    id: idHoSoNguoiDung,
    taiKhoanId: duLieuBackend.taiKhoanId,
    hoTen: duLieuBackend.hoTen,
    soDienThoai: duLieuBackend.soDienThoai,
    anhDaiDien: anhDaiDienNguoiDung,
    gioiTinh: null,
    chieuCao: null,
    canNang: null,
    ngayTao: ngayHienTai,
    ngayCapNhat: ngayHienTai,
    diaChi: [],
  };

  const authUser: AuthUser = {
    id: duLieuBackend.taiKhoanId,
    email: duLieuBackend.email,
    hoTen: duLieuBackend.hoTen,
    anhDaiDien: anhDaiDienNguoiDung,
    vaiTro: duLieuBackend.vaiTro,
    phuongThuc: duLieuBackend.phuongThuc,
    nguoiDung: hoSoNguoiDung,
  };

  return authUser;
}

export const useAuthStore = create<AuthStore>()(
  persist(
    function (set) {
      return {
        user: null,
        accessToken: null,
        isAuthenticated: false,

        // Lưu thông tin người dùng và token khi đăng nhập thành công
        login: function (user: AuthUser, token: string) {
          if (typeof window !== "undefined") {
            localStorage.setItem("sportzone_access_token", token);
          }

          set({
            user: user,
            accessToken: token,
            isAuthenticated: true,
          });
        },

        // Xóa thông tin người dùng, token và giỏ hàng tạm khi đăng xuất
        logout: function () {
          if (typeof window !== "undefined") {
            localStorage.removeItem("sportzone_access_token");
            localStorage.removeItem("sportzone-cart");
          }

          set({
            user: null,
            accessToken: null,
            isAuthenticated: false,
          });
        },

        // Cập nhật thông tin hồ sơ
        updateProfile: function (data: Partial<AuthUser>) {
          set(function (state) {
            if (state.user === null) {
              return { user: null };
            }
            const userCapNhat: AuthUser = {
              ...state.user,
              ...data,
            };
            return { user: userCapNhat };
          });
        },

        // Cập nhật sổ địa chỉ
        updateAddresses: function (addresses: DiaChi[]) {
          set(function (state) {
            if (state.user === null) {
              return state;
            }

            let hoSoHienTai: NguoiDung;
            if (state.user.nguoiDung !== undefined) {
              hoSoHienTai = state.user.nguoiDung;
            } else {
              hoSoHienTai = {
                id: "nd-" + state.user.id,
                taiKhoanId: state.user.id,
                hoTen: state.user.hoTen,
                ngayTao: new Date().toISOString(),
                ngayCapNhat: new Date().toISOString(),
              };
            }

            return {
              user: {
                ...state.user,
                nguoiDung: {
                  ...hoSoHienTai,
                  diaChi: addresses,
                },
              },
            };
          });
        },
      };
    },
    {
      name: "sportzone-auth",
      // Tự động chạy ngay khi trình duyệt nạp dữ liệu từ localStorage lên
      onRehydrateStorage: function () {
        return function (state) {
          if (state !== undefined && state.isAuthenticated === true) {
            const daHetHan: boolean = kiemTraTokenDaHetHan(state.accessToken);
            if (daHetHan === true) {
              // Nếu JWT đã quá 2 tiếng thì tự động đăng xuất ngay lập tức
              state.logout();
            }
          }
        };
      },
    }
  )
);
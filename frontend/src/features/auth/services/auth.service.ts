import { axiosClient } from "@/lib/axios-client";
import { PhuongThucDangNhap, VaiTro } from "@/types";


//Kieu du lieu gui len khi dang ky
export interface DuLieuDangKyGuiLen {
    hoTen: string;
    email: string;
    matKhau: string;
    soDienThoai?: string;
}
//Kieu du lieu gui len khi dang nhap
export interface DuLieuDangNhapGuiLen {
    email: string;
    matKhau: string;
}
//Kieu du lieu nguoi dung nhan ve tu backend
export interface ThongTinNguoiDungPhanHoi {
    taiKhoanId: string;
    nguoiDungId: string | null;
    email: string;
    hoTen: string;
    soDienThoai: string | null;
    anhDaiDien?: string | null;
    vaiTro: VaiTro;
    phuongThuc: PhuongThucDangNhap;
}
//Kieu du lieu phan hoi chung cua API Dang ky/Dang nhap/Google
export interface PhanHoiXacThuc {
    thongBao: string;
    accessToken: string;
    nguoiDung: ThongTinNguoiDungPhanHoi;
}
//Goi API dang ky tai khoan
export async function goiApiDangKy(duLieu: DuLieuDangKyGuiLen): Promise<PhanHoiXacThuc> {
    const bodyGuiLen: Record<string, string> = {
        hoTen: duLieu.hoTen,
        email: duLieu.email,
        matKhau: duLieu.matKhau,
    };
    if (duLieu.soDienThoai !== undefined && duLieu.soDienThoai !== "") {
        bodyGuiLen.soDienThoai = duLieu.soDienThoai.trim();
    }
    const response = await axiosClient.post<PhanHoiXacThuc>(
        "/auth/register",
        bodyGuiLen
    );
    return response.data;
}
//Goi API dang nhap
export async function goiApiDangNhap(duLieu: DuLieuDangNhapGuiLen): Promise<PhanHoiXacThuc> {
    const bodyGuiLen = {
        email: duLieu.email,
        matKhau: duLieu.matKhau,
    };
    const response = await axiosClient.post<PhanHoiXacThuc>(
        "/auth/login",
        bodyGuiLen
    );
    return response.data;
}
//Goi API dang nhap/ dang ky bang Google
export async function goiApiDangNhapGoogle(idToken: string): Promise<PhanHoiXacThuc> {
    const bodyGuiLen = {
        idToken: idToken,
    };
    const response = await axiosClient.post<PhanHoiXacThuc>(
        "/auth/google",
        bodyGuiLen
    );
    return response.data;
}
//Goi API dang xuat
export async function goiApiDangXuat(): Promise<{ thongBao: string }> {
    const response = await axiosClient.post<{ thongBao: string }>("/auth/logout");
    return response.data;
}
// Gửi yêu cầu lấy mã OTP khôi phục mật khẩu
export async function goiApiQuenMatKhau(email: string): Promise<{
    thongBao: string;
    email: string;
}> {
    const response = await axiosClient.post<{
        thongBao: string;
        email: string;
    }>("/auth/forgot-password", {
        email: email,
    });
    return response.data;
}
// Xác nhận mã OTP và đặt lại mật khẩu mới
export async function goiApiDatLaiMatKhau(duLieu: {
    email: string;
    maOtp: string;
    matKhauMoi: string;
}): Promise<{ thongBao: string }> {
    const response = await axiosClient.post<{ thongBao: string }>(
        "/auth/reset-password",
        {
            email: duLieu.email,
            maOtp: duLieu.maOtp,
            matKhauMoi: duLieu.matKhauMoi,
        }
    );
    return response.data;
}
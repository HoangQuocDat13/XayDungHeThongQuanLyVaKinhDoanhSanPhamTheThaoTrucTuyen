import { axiosClient } from "@/lib/axios-client";
import type { TrangThaiDon } from "@/types";

export interface DoanhThuNgay {
    ngay: string; // "DD/MM"
    doanhThu: number;
    donHang: number;
}

export interface DonTheoTrangThai {
    trangThai: string;
    soLuong: number;
    color: string;
}

export interface SanPhamBanChay {
    ten: string;
    soLuong: number;
    doanhThu: number;
    anhUrl: string;
}

export interface DonHangMoiNhatSummary {
    id: string;
    maDonHang: string;
    tenNguoiNhan: string;
    thanhTien: number;
    trangThai: TrangThaiDon;
    ngayTao: string;
}

export interface DuLieuThongKeTongHop {
    kpi: {
        doanhThuHomNay: number;
        donHangMoi: number;
        khachHangMoi: number;
        sanPhamHetHang: number;
    };
    doanhThuTheoNgay: DoanhThuNgay[];
    donTheoTrangThai: DonTheoTrangThai[];
    sanPhamBanChay: SanPhamBanChay[];
    donHangMoiNhat: DonHangMoiNhatSummary[];
}

// Lấy toàn bộ dữ liệu thống kê theo số ngày (7, 30 hoặc 90 ngày)
export async function layThongKeTongHopApi(
    soNgay: number = 7
): Promise<DuLieuThongKeTongHop> {
    const phanHoi = await axiosClient.get<DuLieuThongKeTongHop>(
        "/statistics?days=" + soNgay
    );
    return phanHoi.data;
}
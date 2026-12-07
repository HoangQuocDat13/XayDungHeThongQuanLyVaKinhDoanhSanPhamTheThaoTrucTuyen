import { axiosClient } from "@/lib/axios-client";
import type { LoaiKhuyenMai } from "@/types";

export interface DuLieuKhuyenMaiAdmin {
    id: string;
    ten: string;
    maGiamGia: string | null;
    loai: LoaiKhuyenMai;
    giaTri: number;
    giaTriDonToiThieu?: number | null;
    giamToiDa?: number | null;
    soLuotToiDa?: number | null;
    thoiGianBatDau: string;
    thoiGianKetThuc: string;
    kichHoat: boolean;
    sanPhamIds: string[];
    soSanPhamApDung: number;
    soDonSuDung: number;
}

export interface ThamSoLuuKhuyenMai {
    ten: string;
    maGiamGia: string | null;
    loai: LoaiKhuyenMai;
    giaTri: number;
    giaTriDonToiThieu?: number | null;
    giamToiDa?: number | null;
    soLuotToiDa?: number | null;
    thoiGianBatDau: string;
    thoiGianKetThuc: string;
    kichHoat: boolean;
    sanPhamIds: string[];
}

export interface KetQuaKiemTraMaGiamGia {
    thongBao: string;
    khuyenMaiId: string;
    maGiamGia: string;
    ten: string;
    loai: LoaiKhuyenMai;
    giaTri: number;
    soTienGiam: number;
}

// 1. Lấy danh sách toàn bộ chương trình khuyến mãi cho Admin
export async function layDanhSachKhuyenMaiAdminApi(): Promise<
    DuLieuKhuyenMaiAdmin[]
> {
    const phanHoi = await axiosClient.get<DuLieuKhuyenMaiAdmin[]>(
        "/promotions/admin/all"
    );
    return phanHoi.data;
}

// 2. Tạo chương trình khuyến mãi mới
export async function taoKhuyenMaiMoiApi(
    duLieu: ThamSoLuuKhuyenMai
): Promise<{
    thongBao: string;
    duLieu: DuLieuKhuyenMaiAdmin;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: DuLieuKhuyenMaiAdmin;
    }>("/promotions", {
        ten: duLieu.ten,
        maGiamGia: duLieu.maGiamGia,
        loai: duLieu.loai,
        giaTri: duLieu.giaTri,
        giaTriDonToiThieu: duLieu.giaTriDonToiThieu ?? null,
        giamToiDa: duLieu.giamToiDa ?? null,
        soLuotToiDa: duLieu.soLuotToiDa ?? null,
        thoiGianBatDau: duLieu.thoiGianBatDau,
        thoiGianKetThuc: duLieu.thoiGianKetThuc,
        kichHoat: duLieu.kichHoat,
        sanPhamIds: duLieu.sanPhamIds,
    });
    return phanHoi.data;
}

// 3. Cập nhật chương trình khuyến mãi
export async function capNhatKhuyenMaiApi(
    id: string,
    duLieu: ThamSoLuuKhuyenMai
): Promise<{
    thongBao: string;
    duLieu: DuLieuKhuyenMaiAdmin;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DuLieuKhuyenMaiAdmin;
    }>("/promotions/" + id, {
        ten: duLieu.ten,
        maGiamGia: duLieu.maGiamGia,
        loai: duLieu.loai,
        giaTri: duLieu.giaTri,
        giaTriDonToiThieu: duLieu.giaTriDonToiThieu ?? null,
        giamToiDa: duLieu.giamToiDa ?? null,
        soLuotToiDa: duLieu.soLuotToiDa ?? null,
        thoiGianBatDau: duLieu.thoiGianBatDau,
        thoiGianKetThuc: duLieu.thoiGianKetThuc,
        kichHoat: duLieu.kichHoat,
        sanPhamIds: duLieu.sanPhamIds,
    });
    return phanHoi.data;
}

// 4. Bật / Tắt nhanh trạng thái kích hoạt khuyến mãi
export async function doiTrangThaiKichHoatKhuyenMaiApi(
    id: string,
    kichHoatMoi: boolean
): Promise<{
    thongBao: string;
    duLieu: DuLieuKhuyenMaiAdmin;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DuLieuKhuyenMaiAdmin;
    }>("/promotions/" + id + "/toggle", {
        kichHoat: kichHoatMoi,
    });
    return phanHoi.data;
}

// 5. Xóa chương trình khuyến mãi
export async function xoaKhuyenMaiApi(id: string): Promise<{
    thongBao: string;
    idDaXoa: string;
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        idDaXoa: string;
    }>("/promotions/" + id);
    return phanHoi.data;
}

// 6. Kiểm tra mã giảm giá của Khách hàng ở Giỏ hàng / Thanh toán
export async function kiemTraMaGiamGiaApi(
    maGiamGia: string,
    tamTinh: number,
    danhSachSanPham?: { sanPhamId: string; gia: number; soLuong: number }[]
): Promise<KetQuaKiemTraMaGiamGia> {
    const phanHoi = await axiosClient.post<KetQuaKiemTraMaGiamGia>(
        "/promotions/check-coupon",
        {
            maGiamGia: maGiamGia,
            tamTinh: tamTinh,
            danhSachSanPham: danhSachSanPham,
        }
    );
    return phanHoi.data;
}
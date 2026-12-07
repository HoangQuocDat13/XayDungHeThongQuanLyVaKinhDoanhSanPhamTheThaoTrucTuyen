import { axiosClient } from "@/lib/axios-client";
import type {
    LoaiDoiTra,
    TrangThaiDoiTra,
    YeuCauDoiTra,
} from "@/types";

export interface ChiTietDoiTraInput {
    bienTheId: string;
    soLuong: number;
    loai: LoaiDoiTra;
    bienTheMoiId: string | null;
}

export interface ThamSoTaoYeuCauDoiTra {
    donHangId: string;
    lyDo: string;
    fileMinhChung: File | null;
    minhChungUrl?: string;
    chiTiet: ChiTietDoiTraInput[];
    tenNganHang?: string;
    soTaiKhoan?: string;
    chuTaiKhoan?: string;
}

export interface ThamSoCapNhatTrangThaiDoiTra {
    trangThai: TrangThaiDoiTra;
    nhanVienXuLyId?: string | null;
    ghiChu?: string | null;
    daNhapLaiKho?: boolean;
    soTienHoan?: number | null;
}

// 1. Khách hàng gửi yêu cầu đổi/trả mới kèm ảnh minh chứng lên Cloudinary
export async function taoYeuCauDoiTraApi(
    duLieu: ThamSoTaoYeuCauDoiTra
): Promise<{
    thongBao: string;
    duLieu: YeuCauDoiTra;
}> {
    const formData = new FormData();
    formData.append("donHangId", duLieu.donHangId);
    formData.append("lyDo", duLieu.lyDo);
    formData.append("chiTietJson", JSON.stringify(duLieu.chiTiet));

    if (duLieu.tenNganHang && duLieu.tenNganHang.trim() !== "") {
        formData.append("tenNganHang", duLieu.tenNganHang.trim());
    }
    if (duLieu.soTaiKhoan && duLieu.soTaiKhoan.trim() !== "") {
        formData.append("soTaiKhoan", duLieu.soTaiKhoan.trim());
    }
    if (duLieu.chuTaiKhoan && duLieu.chuTaiKhoan.trim() !== "") {
        formData.append("chuTaiKhoan", duLieu.chuTaiKhoan.trim());
    }

    if (duLieu.fileMinhChung !== null) {
        formData.append("file", duLieu.fileMinhChung);
    } else if (duLieu.minhChungUrl !== undefined && duLieu.minhChungUrl !== "") {
        formData.append("minhChung", duLieu.minhChungUrl);
    }

    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: YeuCauDoiTra;
    }>("/returns", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 2. Lấy danh sách yêu cầu đổi/trả của Khách hàng
export async function layDanhSachDoiTraCuaKhachApi(): Promise<YeuCauDoiTra[]> {
    const phanHoi = await axiosClient.get<YeuCauDoiTra[]>("/returns/my-returns");
    return phanHoi.data;
}

// 3. Xem chi tiết 1 yêu cầu đổi/trả
export async function layChiTietDoiTraApi(
    yeuCauId: string
): Promise<YeuCauDoiTra> {
    const phanHoi = await axiosClient.get<YeuCauDoiTra>("/returns/" + yeuCauId);
    return phanHoi.data;
}

// 4. Lấy toàn bộ yêu cầu đổi/trả cho Admin / Nhân viên
export async function layTatCaDoiTraAdminApi(): Promise<YeuCauDoiTra[]> {
    const phanHoi = await axiosClient.get<YeuCauDoiTra[]>("/returns/admin/all");
    return phanHoi.data;
}

// 5. Admin / Nhân viên cập nhật trạng thái xử lý đổi/trả
export async function capNhatTrangThaiDoiTraAdminApi(
    yeuCauId: string,
    duLieu: ThamSoCapNhatTrangThaiDoiTra
): Promise<{
    thongBao: string;
    duLieu: YeuCauDoiTra;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: YeuCauDoiTra;
    }>("/returns/admin/" + yeuCauId + "/status", {
        trangThai: duLieu.trangThai,
        nhanVienXuLyId: duLieu.nhanVienXuLyId,
        ghiChu: duLieu.ghiChu,
        daNhapLaiKho: duLieu.daNhapLaiKho,
        soTienHoan: duLieu.soTienHoan,
    });
    return phanHoi.data;
}

// 6. Admin tạo vận đơn GHN chiều ngược để bưu tá đến lấy hàng hoàn về kho
export async function taoVanDonThuHoiGhnAdminApi(
    yeuCauId: string
): Promise<{
    thongBao: string;
    duLieu: YeuCauDoiTra;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: YeuCauDoiTra;
    }>("/returns/admin/" + yeuCauId + "/ghn-pickup");
    return phanHoi.data;
}

// 7. Admin đồng bộ trạng thái vận đơn thu hồi từ GHN
export async function dongBoTrangThaiThuHoiGhnAdminApi(
    yeuCauId: string
): Promise<{
    thongBao: string;
    duLieu: YeuCauDoiTra;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: YeuCauDoiTra;
    }>("/returns/admin/" + yeuCauId + "/ghn-sync");
    return phanHoi.data;
}
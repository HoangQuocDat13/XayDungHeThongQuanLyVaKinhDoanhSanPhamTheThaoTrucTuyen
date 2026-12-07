import { axiosClient } from "@/lib/axios-client";
import type { DanhGia } from "@/types";

export interface ThamSoTaoDanhGia {
    sanPhamId: string;
    soSao: number;
    binhLuan: string;
    danhSachFileAnh?: File[];
    hinhAnhUrl?: string;
}

// 1. Khách hàng gửi đánh giá sản phẩm kèm tối đa 3 ảnh thực tế lên Cloudinary
export async function taoDanhGiaMoiApi(duLieu: ThamSoTaoDanhGia): Promise<{
    thongBao: string;
    duLieu: DanhGia;
}> {
    const formData = new FormData();
    formData.append("sanPhamId", duLieu.sanPhamId);
    formData.append("soSao", String(duLieu.soSao));
    formData.append("binhLuan", duLieu.binhLuan);

    if (
        Array.isArray(duLieu.danhSachFileAnh) &&
        duLieu.danhSachFileAnh.length > 0
    ) {
        for (let i = 0; i < duLieu.danhSachFileAnh.length; i = i + 1) {
            formData.append("files", duLieu.danhSachFileAnh[i]);
        }
    } else if (duLieu.hinhAnhUrl !== undefined && duLieu.hinhAnhUrl !== "") {
        formData.append("hinhAnh", duLieu.hinhAnhUrl);
    }

    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: DanhGia;
    }>("/reviews", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 2. Lấy danh sách đánh giá mà Khách hàng đã gửi
export async function layDanhGiaCuaKhachApi(): Promise<DanhGia[]> {
    const phanHoi = await axiosClient.get<DanhGia[]>("/reviews/my-reviews");
    return phanHoi.data;
}

// 3. Lấy toàn bộ đánh giá cho Admin
export async function layTatCaDanhGiaAdminApi(): Promise<DanhGia[]> {
    const phanHoi = await axiosClient.get<DanhGia[]>("/reviews/admin/all");
    return phanHoi.data;
}

// 4. Admin gỡ đánh giá vi phạm
export async function xoaDanhGiaAdminApi(id: string): Promise<{
    thongBao: string;
    idDaXoa: string;
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        idDaXoa: string;
    }>("/reviews/admin/" + id);
    return phanHoi.data;
}
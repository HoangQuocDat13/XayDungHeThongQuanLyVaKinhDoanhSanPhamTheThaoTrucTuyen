import { axiosClient } from "@/lib/axios-client";
import type { ThuongHieu } from "@/types";

export interface ThamSoThuongHieu {
    ten: string;
    anhLogo?: string | null;
    fileLogo?: File | null;
}

// 1. Lấy danh sách toàn bộ thương hiệu (Công khai)
export async function layDanhSachThuongHieuApi(): Promise<ThuongHieu[]> {
    const phanHoi = await axiosClient.get<ThuongHieu[]>("/brands");
    return phanHoi.data;
}

// 2. Tạo thương hiệu mới (Hỗ trợ gửi kèm file ảnh Logo lên Cloudinary)
export async function taoThuongHieuApi(duLieu: ThamSoThuongHieu): Promise<{
    thongBao: string;
    duLieu: ThuongHieu;
}> {
    const formData = new FormData();
    formData.append("ten", duLieu.ten);

    if (duLieu.fileLogo !== undefined && duLieu.fileLogo !== null) {
        formData.append("file", duLieu.fileLogo);
    } else if (duLieu.anhLogo !== undefined && duLieu.anhLogo !== null) {
        formData.append("anhLogo", duLieu.anhLogo);
    }

    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: ThuongHieu;
    }>("/brands", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 3. Cập nhật thương hiệu (Hỗ trợ gửi kèm file ảnh Logo mới lên Cloudinary)
export async function capNhatThuongHieuApi(
    id: string,
    duLieu: ThamSoThuongHieu
): Promise<{
    thongBao: string;
    duLieu: ThuongHieu;
}> {
    const formData = new FormData();
    formData.append("ten", duLieu.ten);

    if (duLieu.fileLogo !== undefined && duLieu.fileLogo !== null) {
        formData.append("file", duLieu.fileLogo);
    } else if (duLieu.anhLogo !== undefined && duLieu.anhLogo !== null) {
        formData.append("anhLogo", duLieu.anhLogo);
    } else {
        formData.append("anhLogo", "");
    }

    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: ThuongHieu;
    }>("/brands/" + id, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 4. Xóa thương hiệu (Đồng thời xóa ảnh Logo trên Cloudinary)
export async function xoaThuongHieuApi(id: string): Promise<{
    thongBao: string;
    idDaXoa: string;
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        idDaXoa: string;
    }>("/brands/" + id);
    return phanHoi.data;
}
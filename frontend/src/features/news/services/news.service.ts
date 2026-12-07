import { axiosClient } from "@/lib/axios-client";
import type { TinTuc } from "@/types";

export interface ThamSoLuuBaiViet {
    tieuDe: string;
    duongDanNgan: string;
    noiDung: string;
    tacGiaId?: string;
    anhBia?: string | null;
    fileAnhBia?: File | null;
}

// 1. Lấy danh sách toàn bộ bài viết tin tức (Công khai)
export async function layDanhSachTinTucApi(): Promise<TinTuc[]> {
    const phanHoi = await axiosClient.get<TinTuc[]>("/news");
    return phanHoi.data;
}

// 2. Lấy chi tiết 1 bài viết theo đường dẫn ngắn (slug)
export async function layChiTietTinTucTheoSlugApi(
    slug: string
): Promise<TinTuc> {
    const phanHoi = await axiosClient.get<TinTuc>("/news/slug/" + slug);
    return phanHoi.data;
}

// 3. Đăng bài viết mới kèm upload ảnh bìa lên Cloudinary (Admin / Nhân viên)
export async function taoBaiVietMoiApi(duLieu: ThamSoLuuBaiViet): Promise<{
    thongBao: string;
    duLieu: TinTuc;
}> {
    const formData = new FormData();
    formData.append("tieuDe", duLieu.tieuDe);
    formData.append("duongDanNgan", duLieu.duongDanNgan);
    formData.append("noiDung", duLieu.noiDung);

    if (duLieu.tacGiaId !== undefined && duLieu.tacGiaId !== "") {
        formData.append("tacGiaId", duLieu.tacGiaId);
    }

    if (duLieu.fileAnhBia !== undefined && duLieu.fileAnhBia !== null) {
        formData.append("file", duLieu.fileAnhBia);
    } else if (duLieu.anhBia !== undefined && duLieu.anhBia !== null) {
        formData.append("anhBia", duLieu.anhBia);
    }

    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: TinTuc;
    }>("/news", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 4. Cập nhật bài viết kèm upload ảnh bìa mới (Admin / Nhân viên)
export async function capNhatBaiVietApi(
    id: string,
    duLieu: ThamSoLuuBaiViet
): Promise<{
    thongBao: string;
    duLieu: TinTuc;
}> {
    const formData = new FormData();
    formData.append("tieuDe", duLieu.tieuDe);
    formData.append("duongDanNgan", duLieu.duongDanNgan);
    formData.append("noiDung", duLieu.noiDung);

    if (duLieu.tacGiaId !== undefined && duLieu.tacGiaId !== "") {
        formData.append("tacGiaId", duLieu.tacGiaId);
    }

    if (duLieu.fileAnhBia !== undefined && duLieu.fileAnhBia !== null) {
        formData.append("file", duLieu.fileAnhBia);
    } else if (duLieu.anhBia !== undefined && duLieu.anhBia !== null) {
        formData.append("anhBia", duLieu.anhBia);
    } else {
        formData.append("anhBia", "");
    }

    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: TinTuc;
    }>("/news/" + id, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 5. Xóa bài viết (Đồng thời xóa ảnh bìa trên Cloudinary)
export async function xoaBaiVietApi(id: string): Promise<{
    thongBao: string;
    idDaXoa: string;
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        idDaXoa: string;
    }>("/news/" + id);
    return phanHoi.data;
}
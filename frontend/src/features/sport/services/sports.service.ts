import { axiosClient } from "@/lib/axios-client";
import type { MonTheThao } from "@/types";

export interface ThamSoMonTheThao {
    ten: string;
    duongDanNgan: string;
}

// 1. Lấy danh sách toàn bộ môn thể thao (Công khai)
export async function layDanhSachMonTheThaoApi(): Promise<MonTheThao[]> {
    const phanHoi = await axiosClient.get<MonTheThao[]>("/sports");
    return phanHoi.data;
}

// 2. Lấy chi tiết 1 môn thể thao theo đường dẫn ngắn (slug)
export async function layChiTietMonTheThaoTheoSlugApi(
    slug: string
): Promise<MonTheThao> {
    const phanHoi = await axiosClient.get<MonTheThao>("/sports/" + slug);
    return phanHoi.data;
}

// 3. Tạo môn thể thao mới (Dành cho Admin / Nhân viên)
export async function taoMonTheThaoApi(duLieu: ThamSoMonTheThao): Promise<{
    thongBao: string;
    duLieu: MonTheThao;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: MonTheThao;
    }>("/sports", {
        ten: duLieu.ten,
        duongDanNgan: duLieu.duongDanNgan,
    });
    return phanHoi.data;
}

// 4. Cập nhật môn thể thao (Dành cho Admin / Nhân viên)
export async function capNhatMonTheThaoApi(
    id: string,
    duLieu: ThamSoMonTheThao
): Promise<{
    thongBao: string;
    duLieu: MonTheThao;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: MonTheThao;
    }>("/sports/" + id, {
        ten: duLieu.ten,
        duongDanNgan: duLieu.duongDanNgan,
    });
    return phanHoi.data;
}

// 5. Xóa môn thể thao (Dành cho Admin / Nhân viên)
export async function xoaMonTheThaoApi(id: string): Promise<{
    thongBao: string;
    idDaXoa: string;
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        idDaXoa: string;
    }>("/sports/" + id);
    return phanHoi.data;
}
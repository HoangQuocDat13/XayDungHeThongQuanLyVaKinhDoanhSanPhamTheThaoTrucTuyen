import { axiosClient } from "@/lib/axios-client";
import type { DonHang, ThanhToan, TrangThaiThanhToan } from "@/types";

export interface BanGhiThanhToanAdmin extends ThanhToan {
    order: DonHang;
}

export interface ThamSoCapNhatThanhToan {
    trangThai: TrangThaiThanhToan;
    maGiaoDich?: string | null;
}

// 1. Lấy danh sách toàn bộ giao dịch thanh toán cho Admin
export async function layDanhSachThanhToanAdminApi(): Promise<
    BanGhiThanhToanAdmin[]
> {
    const phanHoi = await axiosClient.get<DonHang[]>("/orders/admin/all");
    const dsDonHang = phanHoi.data;

    const danhSachThanhToan: BanGhiThanhToanAdmin[] = [];
    for (let i = 0; i < dsDonHang.length; i = i + 1) {
        const don = dsDonHang[i];
        if (don.thanhToan !== undefined && don.thanhToan !== null) {
            danhSachThanhToan.push({
                ...don.thanhToan,
                order: don,
            });
        }
    }

    return danhSachThanhToan;
}

// 2. Admin / Nhân viên cập nhật đối soát Thanh toán
export async function capNhatThanhToanAdminApi(
    paymentId: string,
    duLieu: ThamSoCapNhatThanhToan
): Promise<{
    thongBao: string;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DonHang;
    }>("/orders/admin/payments/" + paymentId, {
        trangThai: duLieu.trangThai,
        maGiaoDich: duLieu.maGiaoDich,
    });
    return phanHoi.data;
}
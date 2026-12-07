import { axiosClient } from "@/lib/axios-client";
import type { CartItem } from "@/types";

export interface PhanHoiGioHangServer {
    thongBao: string;
    danhSachGioHang: CartItem[];
}

// 1. Lấy giỏ hàng từ Database của người dùng hiện tại
export async function layGioHangServerApi(): Promise<CartItem[]> {
    const phanHoi = await axiosClient.get<CartItem[]>("/cart");
    return phanHoi.data;
}

// 2. Thêm sản phẩm vào giỏ hàng Database
export async function themVaoGioHangServerApi(duLieu: {
    bienTheId: string;
    soLuong: number;
}): Promise<PhanHoiGioHangServer> {
    const phanHoi = await axiosClient.post<PhanHoiGioHangServer>(
        "/cart/items",
        duLieu
    );
    return phanHoi.data;
}

// 3. Đồng bộ giỏ hàng tạm trên trình duyệt lên Database khi đăng nhập
export async function dongBoGioHangLenServerApi(
    danhSachSanPham: { bienTheId: string; soLuong: number }[]
): Promise<PhanHoiGioHangServer> {
    const phanHoi = await axiosClient.post<PhanHoiGioHangServer>("/cart/sync", {
        danhSachSanPham: danhSachSanPham,
    });
    return phanHoi.data;
}

// 4. Cập nhật số lượng 1 biến thể trong giỏ hàng Database
export async function capNhatSoLuongGioHangServerApi(
    bienTheId: string,
    soLuong: number
): Promise<PhanHoiGioHangServer> {
    const phanHoi = await axiosClient.patch<PhanHoiGioHangServer>(
        "/cart/items/" + bienTheId,
        {
            soLuong: soLuong,
        }
    );
    return phanHoi.data;
}

// 5. Xóa 1 biến thể khỏi giỏ hàng Database
export async function xoaKhoiGioHangServerApi(
    bienTheId: string
): Promise<PhanHoiGioHangServer> {
    const phanHoi = await axiosClient.delete<PhanHoiGioHangServer>(
        "/cart/items/" + bienTheId
    );
    return phanHoi.data;
}

// 6. Làm trống toàn bộ giỏ hàng trong Database
export async function xoaToanBoGioHangServerApi(): Promise<PhanHoiGioHangServer> {
    const phanHoi = await axiosClient.delete<PhanHoiGioHangServer>("/cart");
    return phanHoi.data;
}

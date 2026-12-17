import { axiosClient } from "@/lib/axios-client";
import type {
    LichSuTonKho,
    LoaiBienDongKho,
    LoaiSanPham,
    SanPham,
} from "@/types";

export interface ThamSoLuuSanPham {
    ten: string;
    duongDanNgan: string;
    moTa: string;
    loaiSanPham?: LoaiSanPham;
    monTheThaoId: string;
    thuongHieuId: string;
    nhaCungCapId?: string | null;
    anHien: boolean;
    anhDaiDien?: string | null;
    fileAnhDaiDien?: File | null;
    hinhAnhPhuUrlGiuLai?: string[];
    danhSachFileAnhPhu?: File[];
}

export interface ThamSoLuuBienThe {
    sku: string;
    kichCo: string;
    mauSac: string;
    gia: number;
    soLuongTon: number;
    anhBienThe?: string | null;
    fileAnhBienThe?: File | null;
}

// 1. Lấy danh sách sản phẩm đang hiển thị cho Khách hàng
export async function layDanhSachSanPhamCongKhaiApi(): Promise<SanPham[]> {
    const phanHoi = await axiosClient.get<SanPham[]>("/products");
    return phanHoi.data;
}

// 2. Lấy toàn bộ sản phẩm (cả ẩn và hiện) cho trang Quản trị Admin
export async function layDanhSachSanPhamAdminApi(): Promise<SanPham[]> {
    const phanHoi = await axiosClient.get<SanPham[]>("/products/admin/all");
    return phanHoi.data;
}

// 3. Lấy chi tiết 1 sản phẩm theo đường dẫn ngắn (slug)
export async function layChiTietSanPhamTheoSlugApi(
    slug: string
): Promise<SanPham> {
    const phanHoi = await axiosClient.get<SanPham>("/products/slug/" + slug);
    return phanHoi.data;
}

// 4. Tạo sản phẩm mới kèm upload ảnh đại diện lên Cloudinary
export async function taoSanPhamMoiApi(duLieu: ThamSoLuuSanPham): Promise<{
    thongBao: string;
    duLieu: SanPham;
}> {
    const formData = new FormData();
    formData.append("ten", duLieu.ten);
    formData.append("duongDanNgan", duLieu.duongDanNgan);
    formData.append("moTa", duLieu.moTa);
    if (duLieu.loaiSanPham) {
        formData.append("loaiSanPham", duLieu.loaiSanPham);
    }
    formData.append("monTheThaoId", duLieu.monTheThaoId);
    formData.append("thuongHieuId", duLieu.thuongHieuId);
    if (duLieu.nhaCungCapId !== undefined) {
        formData.append("nhaCungCapId", duLieu.nhaCungCapId ?? "");
    }
    formData.append("anHien", String(duLieu.anHien));

    if (duLieu.fileAnhDaiDien !== undefined && duLieu.fileAnhDaiDien !== null) {
        formData.append("file", duLieu.fileAnhDaiDien);
    } else if (duLieu.anhDaiDien !== undefined && duLieu.anhDaiDien !== null) {
        formData.append("anhDaiDien", duLieu.anhDaiDien);
    }

    if (Array.isArray(duLieu.hinhAnhPhuUrlGiuLai)) {
        formData.append(
            "hinhAnhGiuLaiJson",
            JSON.stringify(duLieu.hinhAnhPhuUrlGiuLai)
        );
    }

    if (Array.isArray(duLieu.danhSachFileAnhPhu)) {
        for (let i = 0; i < duLieu.danhSachFileAnhPhu.length; i = i + 1) {
            formData.append("galleryFiles", duLieu.danhSachFileAnhPhu[i]);
        }
    }

    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: SanPham;
    }>("/products", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 5. Cập nhật thông tin sản phẩm kèm upload ảnh đại diện mới và danh sách ảnh phụ
export async function capNhatSanPhamApi(
    id: string,
    duLieu: ThamSoLuuSanPham
): Promise<{
    thongBao: string;
    duLieu: SanPham;
}> {
    const formData = new FormData();
    formData.append("ten", duLieu.ten);
    formData.append("duongDanNgan", duLieu.duongDanNgan);
    formData.append("moTa", duLieu.moTa);
    if (duLieu.loaiSanPham) {
        formData.append("loaiSanPham", duLieu.loaiSanPham);
    }
    formData.append("monTheThaoId", duLieu.monTheThaoId);
    formData.append("thuongHieuId", duLieu.thuongHieuId);
    if (duLieu.nhaCungCapId !== undefined) {
        formData.append("nhaCungCapId", duLieu.nhaCungCapId ?? "");
    }
    formData.append("anHien", String(duLieu.anHien));

    if (duLieu.fileAnhDaiDien !== undefined && duLieu.fileAnhDaiDien !== null) {
        formData.append("file", duLieu.fileAnhDaiDien);
    } else if (duLieu.anhDaiDien !== undefined && duLieu.anhDaiDien !== null) {
        formData.append("anhDaiDien", duLieu.anhDaiDien);
    } else {
        formData.append("anhDaiDien", "");
    }

    if (Array.isArray(duLieu.hinhAnhPhuUrlGiuLai)) {
        formData.append(
            "hinhAnhGiuLaiJson",
            JSON.stringify(duLieu.hinhAnhPhuUrlGiuLai)
        );
    }

    if (Array.isArray(duLieu.danhSachFileAnhPhu)) {
        for (let i = 0; i < duLieu.danhSachFileAnhPhu.length; i = i + 1) {
            formData.append("galleryFiles", duLieu.danhSachFileAnhPhu[i]);
        }
    }

    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: SanPham;
    }>("/products/" + id, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 6. Bật / Tắt hiển thị nhanh sản phẩm
export async function doiTrangThaiAnHienSanPhamApi(
    id: string,
    anHienMoi: boolean
): Promise<{
    thongBao: string;
    duLieu: SanPham;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: SanPham;
    }>("/products/" + id + "/visibility", {
        anHien: anHienMoi,
    });
    return phanHoi.data;
}

// 7. Xóa sản phẩm (Đồng thời xóa ảnh trên Cloudinary)
export async function xoaSanPhamApi(id: string): Promise<{
    thongBao: string;
    idDaXoa: string;
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        idDaXoa: string;
    }>("/products/" + id);
    return phanHoi.data;
}

// 8. Thêm biến thể mới cho sản phẩm
export async function themBienTheSanPhamApi(
    sanPhamId: string,
    duLieu: ThamSoLuuBienThe
): Promise<{
    thongBao: string;
    duLieu: SanPham;
}> {
    const formData = new FormData();
    formData.append("sku", duLieu.sku);
    formData.append("kichCo", duLieu.kichCo);
    formData.append("mauSac", duLieu.mauSac);
    formData.append("gia", String(duLieu.gia));
    formData.append("soLuongTon", String(duLieu.soLuongTon));

    if (duLieu.fileAnhBienThe !== undefined && duLieu.fileAnhBienThe !== null) {
        formData.append("file", duLieu.fileAnhBienThe);
    } else if (duLieu.anhBienThe !== undefined && duLieu.anhBienThe !== null) {
        formData.append("anhBienThe", duLieu.anhBienThe);
    }

    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: SanPham;
    }>("/products/" + sanPhamId + "/variants", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 9. Cập nhật biến thể sản phẩm
export async function capNhatBienTheSanPhamApi(
    sanPhamId: string,
    bienTheId: string,
    duLieu: ThamSoLuuBienThe
): Promise<{
    thongBao: string;
    duLieu: SanPham;
}> {
    const formData = new FormData();
    formData.append("sku", duLieu.sku);
    formData.append("kichCo", duLieu.kichCo);
    formData.append("mauSac", duLieu.mauSac);
    formData.append("gia", String(duLieu.gia));
    formData.append("soLuongTon", String(duLieu.soLuongTon));

    if (duLieu.fileAnhBienThe !== undefined && duLieu.fileAnhBienThe !== null) {
        formData.append("file", duLieu.fileAnhBienThe);
    } else if (duLieu.anhBienThe !== undefined && duLieu.anhBienThe !== null) {
        formData.append("anhBienThe", duLieu.anhBienThe);
    } else {
        formData.append("anhBienThe", "");
    }

    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: SanPham;
    }>("/products/" + sanPhamId + "/variants/" + bienTheId, formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 10. Xóa biến thể sản phẩm
export async function xoaBienTheSanPhamApi(
    sanPhamId: string,
    bienTheId: string
): Promise<{
    thongBao: string;
    duLieu: SanPham;
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        duLieu: SanPham;
    }>("/products/" + sanPhamId + "/variants/" + bienTheId);
    return phanHoi.data;
}

// 11. Nhập kho / Điều chỉnh kiểm kê tồn kho cho biến thể
export async function dieuChinhTonKhoBienTheApi(
    sanPhamId: string,
    bienTheId: string,
    duLieu: {
        loai: LoaiBienDongKho;
        soLuong: number;
        ghiChu?: string;
    }
): Promise<{
    thongBao: string;
    duLieu: SanPham;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: SanPham;
    }>(
        "/products/" + sanPhamId + "/variants/" + bienTheId + "/stock",
        duLieu
    );
    return phanHoi.data;
}

// 12. Lấy lịch sử biến động tồn kho cho trang Admin
export async function layLichSuBienDongKhoAdminApi(
    bienTheId?: string
): Promise<LichSuTonKho[]> {
    const url =
        bienTheId && bienTheId.trim() !== ""
            ? "/products/admin/inventory-logs?bienTheId=" +
              encodeURIComponent(bienTheId)
            : "/products/admin/inventory-logs";
    const phanHoi = await axiosClient.get<LichSuTonKho[]>(url);
    return phanHoi.data;
}
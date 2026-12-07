import { axiosClient } from "@/lib/axios-client";
import type { DiaChi, GioiTinh, NguoiDung, PhuongThucDangNhap, VaiTro } from "@/types";

export interface DuLieuHoSoBackend {
    taiKhoanId: string;
    email: string;
    vaiTro: VaiTro;
    phuongThuc: PhuongThucDangNhap;
    nguoiDung: NguoiDung;
}

export interface ThamSoCapNhatHoSo {
    hoTen: string;
    soDienThoai: string | null;
    gioiTinh: GioiTinh | null;
    chieuCao: number | null;
    canNang: number | null;
}

export interface ThamSoThemDiaChi {
    tenNguoiNhan: string;
    soDienThoai: string;
    duong: string;
    phuong: string;
    quan: string;
    thanhPho: string;
    maTinhGhn?: number | null;
    maQuanGhn?: number | null;
    maPhuongGhn?: string | null;
    macDinh: boolean;
}

export interface ThamSoDoiMatKhau {
    matKhauHienTai: string;
    matKhauMoi: string;
    xacNhanMatKhauMoi: string;
}

// 1. Lấy thông tin hồ sơ cá nhân và sổ địa chỉ từ Database
export async function layHoSoCaNhanApi(): Promise<DuLieuHoSoBackend> {
    const phanHoi = await axiosClient.get<DuLieuHoSoBackend>("/users/profile");
    return phanHoi.data;
}

// 2. Cập nhật thông tin cá nhân và chỉ số thể chất
export async function capNhatHoSoCaNhanApi(duLieu: ThamSoCapNhatHoSo): Promise<{
    thongBao: string;
    duLieu: DuLieuHoSoBackend;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DuLieuHoSoBackend;
    }>("/users/profile", {
        hoTen: duLieu.hoTen,
        soDienThoai: duLieu.soDienThoai,
        gioiTinh: duLieu.gioiTinh,
        chieuCao: duLieu.chieuCao,
        canNang: duLieu.canNang,
    });
    return phanHoi.data;
}

// 3. Tải file ảnh đại diện lên Cloudinary
export async function taiLenAnhDaiDienApi(fileAnh: File): Promise<{
    thongBao: string;
    anhDaiDien: string;
    duLieu: DuLieuHoSoBackend;
}> {
    const formData = new FormData();
    formData.append("file", fileAnh);

    const phanHoi = await axiosClient.post<{
        thongBao: string;
        anhDaiDien: string;
        duLieu: DuLieuHoSoBackend;
    }>("/users/profile/avatar", formData, {
        headers: {
            "Content-Type": "multipart/form-data",
        },
    });
    return phanHoi.data;
}

// 4. Thêm địa chỉ nhận hàng mới
export async function themDiaChiMoiApi(duLieu: ThamSoThemDiaChi): Promise<{
    thongBao: string;
    danhSachDiaChi: DiaChi[];
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        danhSachDiaChi: DiaChi[];
    }>("/users/addresses", {
        tenNguoiNhan: duLieu.tenNguoiNhan,
        soDienThoai: duLieu.soDienThoai,
        duong: duLieu.duong,
        phuong: duLieu.phuong,
        quan: duLieu.quan,
        thanhPho: duLieu.thanhPho,
        maTinhGhn: duLieu.maTinhGhn ?? null,
        maQuanGhn: duLieu.maQuanGhn ?? null,
        maPhuongGhn: duLieu.maPhuongGhn ?? null,
        macDinh: duLieu.macDinh,
    });
    return phanHoi.data;
}

// 5. Đặt một địa chỉ làm mặc định
export async function datDiaChiMacDinhApi(diaChiId: string): Promise<{
    thongBao: string;
    danhSachDiaChi: DiaChi[];
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        danhSachDiaChi: DiaChi[];
    }>("/users/addresses/" + diaChiId + "/default");
    return phanHoi.data;
}

// 5b. Cập nhật thông tin một địa chỉ nhận hàng
export async function capNhatDiaChiApi(
    diaChiId: string,
    duLieu: ThamSoThemDiaChi
): Promise<{
    thongBao: string;
    danhSachDiaChi: DiaChi[];
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        danhSachDiaChi: DiaChi[];
    }>("/users/addresses/" + diaChiId, {
        tenNguoiNhan: duLieu.tenNguoiNhan,
        soDienThoai: duLieu.soDienThoai,
        duong: duLieu.duong,
        phuong: duLieu.phuong,
        quan: duLieu.quan,
        thanhPho: duLieu.thanhPho,
        maTinhGhn: duLieu.maTinhGhn ?? null,
        maQuanGhn: duLieu.maQuanGhn ?? null,
        maPhuongGhn: duLieu.maPhuongGhn ?? null,
        macDinh: duLieu.macDinh,
    });
    return phanHoi.data;
}

// 6. Xóa một địa chỉ nhận hàng
export async function xoaDiaChiApi(diaChiId: string): Promise<{
    thongBao: string;
    danhSachDiaChi: DiaChi[];
}> {
    const phanHoi = await axiosClient.delete<{
        thongBao: string;
        danhSachDiaChi: DiaChi[];
    }>("/users/addresses/" + diaChiId);
    return phanHoi.data;
}

// 7. Đổi mật khẩu
export async function doiMatKhauApi(duLieu: ThamSoDoiMatKhau): Promise<{
    thongBao: string;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
    }>("/users/change-password", {
        matKhauHienTai: duLieu.matKhauHienTai,
        matKhauMoi: duLieu.matKhauMoi,
        xacNhanMatKhauMoi: duLieu.xacNhanMatKhauMoi,
    });
    return phanHoi.data;
}
export interface NguoiDungAdmin {
    id: string;
    email: string;
    hoTen: string;
    soDienThoai: string | null;
    anhDaiDien: string | null;
    vaiTro: VaiTro;
    phuongThuc: PhuongThucDangNhap;
    trangThai: boolean;
    ngayTao: string;
}
// 8. Lấy danh sách toàn bộ tài khoản người dùng cho trang Admin
export async function layDanhSachNguoiDungAdminApi(): Promise<NguoiDungAdmin[]> {
    const phanHoi = await axiosClient.get<NguoiDungAdmin[]>("/users/admin/all");
    return phanHoi.data;
}
// 9. Khóa hoặc Mở khóa tài khoản người dùng
export async function capNhatTrangThaiTaiKhoanAdminApi(
    taiKhoanId: string,
    trangThaiMoi: boolean
): Promise<{
    thongBao: string;
    id: string;
    trangThai: boolean;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        id: string;
        trangThai: boolean;
    }>("/users/admin/" + taiKhoanId + "/status", {
        trangThai: trangThaiMoi,
    });
    return phanHoi.data;
}
// 10. Thay đổi vai trò tài khoản (Khách hàng / Nhân viên / Quản trị viên)
export async function capNhatVaiTroTaiKhoanAdminApi(
    taiKhoanId: string,
    vaiTroMoi: VaiTro
): Promise<{
    thongBao: string;
    id: string;
    vaiTro: VaiTro;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        id: string;
        vaiTro: VaiTro;
    }>("/users/admin/" + taiKhoanId + "/role", {
        vaiTro: vaiTroMoi,
    });
    return phanHoi.data;
}

export interface ThamSoTaoTaiKhoanAdmin {
    hoTen: string;
    email: string;
    matKhau: string;
    soDienThoai?: string | null;
    vaiTro: VaiTro;
}

// 11. Admin tạo tài khoản mới (Nhân viên / Quản trị viên / Khách hàng)
export async function taoTaiKhoanAdminApi(
    duLieu: ThamSoTaoTaiKhoanAdmin
): Promise<{
    thongBao: string;
    duLieu: NguoiDungAdmin;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: NguoiDungAdmin;
    }>("/users/admin/create", duLieu);
    return phanHoi.data;
}
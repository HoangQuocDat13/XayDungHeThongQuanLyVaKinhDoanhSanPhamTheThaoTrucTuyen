import { axiosClient } from "@/lib/axios-client";
import type {
    DonHang,
    PhuongThucThanhToan,
    TrangThaiDon,
} from "@/types";

export interface SanPhamDatMuaInput {
    bienTheId: string;
    soLuong: number;
}

export interface ThamSoTaoDonHang {
    tenNguoiNhan: string;
    soDienThoaiNhan: string;
    diaChiGiaoHang: string;
    maQuanGhn: number;
    maPhuongGhn: string;
    phuongThucThanhToan: PhuongThucThanhToan;
    maGiamGia?: string | null;
    ghiChu?: string | null;
    danhSachSanPham: SanPhamDatMuaInput[];
}

export interface ThamSoCapNhatTrangThaiDon {
    trangThai: TrangThaiDon;
    ghiChu?: string | null;
}

export interface GhnProvince {
    ProvinceID: number;
    ProvinceName: string;
}

export interface GhnDistrict {
    DistrictID: number;
    ProvinceID: number;
    DistrictName: string;
}

export interface GhnWard {
    WardCode: string;
    DistrictID: number;
    WardName: string;
}

export interface KetQuaTinhPhiGhn {
    donViVanChuyen: string;
    phiVanChuyen: number;
    phiDichVu: number;
    phiBaoHiem: number;
    serviceId: number;
    serviceTypeId: number;
    moTaDichVu: string;
    diaChiKho: string;
}

export interface KetQuaXacThucVnpayReturn {
    rspCode: string;
    message: string;
    thanhCong: boolean;
    thongBao: string;
    maPhanHoi: string;
    maDonHang: string;
    maGiaoDich: string;
    soTien: number;
    donHang: DonHang | null;
}

// Địa chỉ kho xuất hàng cố định của cửa hàng SportZone
export const DIA_CHI_KHO_SPORTZONE =
    "769/35/9 Phạm Thế Hiển, Phường Chánh Hưng, Quận 8, TP. Hồ Chí Minh";

// ==================== GHN SANDBOX MASTER DATA & SHIPPING FEE ====================

export async function layDanhSachTinhGhnApi(): Promise<GhnProvince[]> {
    const phanHoi = await axiosClient.get<GhnProvince[]>(
        "/integrations/ghn/provinces"
    );
    return phanHoi.data;
}

export async function layDanhSachQuanGhnApi(
    provinceId: number
): Promise<GhnDistrict[]> {
    const phanHoi = await axiosClient.get<GhnDistrict[]>(
        "/integrations/ghn/districts?provinceId=" + encodeURIComponent(provinceId)
    );
    return phanHoi.data;
}

export async function layDanhSachPhuongGhnApi(
    districtId: number
): Promise<GhnWard[]> {
    const phanHoi = await axiosClient.get<GhnWard[]>(
        "/integrations/ghn/wards?districtId=" + encodeURIComponent(districtId)
    );
    return phanHoi.data;
}

// Tính cước phí vận chuyển trực tiếp từ GHN Sandbox
export async function tinhPhiVanChuyenGhnApi(duLieu: {
    maQuanGhn: number;
    maPhuongGhn: string;
    khoiLuongGram?: number;
    giaTriHang?: number;
}): Promise<KetQuaTinhPhiGhn> {
    const phanHoi = await axiosClient.post<KetQuaTinhPhiGhn>(
        "/orders/calculate-shipping",
        {
            maQuanGhn: duLieu.maQuanGhn,
            maPhuongGhn: duLieu.maPhuongGhn,
            khoiLuongGram: duLieu.khoiLuongGram,
            giaTriHang: duLieu.giaTriHang,
        }
    );
    return phanHoi.data;
}

// ==================== ĐẶT HÀNG & VNPAY SANDBOX ====================

// 1. Khách hàng Đặt hàng mới (trả thêm paymentUrl nếu chọn VNPay)
export async function taoDonHangMoiApi(duLieu: ThamSoTaoDonHang): Promise<{
    thongBao: string;
    duLieu: DonHang;
    paymentUrl?: string | null;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        duLieu: DonHang;
        paymentUrl?: string | null;
    }>("/orders", {
        tenNguoiNhan: duLieu.tenNguoiNhan,
        soDienThoaiNhan: duLieu.soDienThoaiNhan,
        diaChiGiaoHang: duLieu.diaChiGiaoHang,
        maQuanGhn: duLieu.maQuanGhn,
        maPhuongGhn: duLieu.maPhuongGhn,
        phuongThucThanhToan: duLieu.phuongThucThanhToan,
        maGiamGia: duLieu.maGiamGia,
        ghiChu: duLieu.ghiChu,
        danhSachSanPham: duLieu.danhSachSanPham,
    });
    return phanHoi.data;
}

// Tạo lại link thanh toán VNPay cho đơn hàng chưa thanh toán
export async function taoLinkThanhToanVnpayApi(donHangId: string): Promise<{
    thongBao: string;
    paymentUrl: string;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        paymentUrl: string;
    }>("/orders/" + donHangId + "/vnpay-url");
    return phanHoi.data;
}

// Xác thực chữ ký & cập nhật tự động kết quả VNPay ReturnURL
export async function xacThucVnpayReturnApi(
    rawQueryString: string
): Promise<KetQuaXacThucVnpayReturn> {
    const sach = rawQueryString.startsWith("?")
        ? rawQueryString.slice(1)
        : rawQueryString;
    const phanHoi = await axiosClient.get<KetQuaXacThucVnpayReturn>(
        "/integrations/vnpay/verify-return?" + sach
    );
    return phanHoi.data;
}

// ==================== QUẢN LÝ & ĐỒNG BỘ ĐƠN HÀNG / VẬN ĐƠN GHN ====================

// 2. Lấy danh sách đơn hàng của Khách hàng hiện tại
export async function layDanhSachDonCuaKhachApi(): Promise<DonHang[]> {
    const phanHoi = await axiosClient.get<DonHang[]>("/orders/my-orders");
    return phanHoi.data;
}

// 3. Lấy toàn bộ đơn hàng cho Admin / Nhân viên
export async function layTatCaDonHangAdminApi(): Promise<DonHang[]> {
    const phanHoi = await axiosClient.get<DonHang[]>("/orders/admin/all");
    return phanHoi.data;
}

// 4. Xem chi tiết 1 đơn hàng
export async function layChiTietDonHangApi(donHangId: string): Promise<DonHang> {
    const phanHoi = await axiosClient.get<DonHang>("/orders/" + donHangId);
    return phanHoi.data;
}

// Hàm tiện ích kiểm tra xem đơn hàng có đang chờ người bán duyệt yêu cầu hủy hay không
export function kiemTraYeuCauHuyDon(donHang: DonHang): {
    dangChoDuyetHuy: boolean;
    daBiTuChoiHuy: boolean;
    ghiChuYeuCau: string | null;
} {
    if (
        donHang.trangThai === "DA_HUY" ||
        donHang.trangThai === "HOAN_THANH" ||
        !Array.isArray(donHang.lichSu)
    ) {
        return {
            dangChoDuyetHuy: false,
            daBiTuChoiHuy: false,
            ghiChuYeuCau: null,
        };
    }
    let dangChoDuyetHuy: boolean = false;
    let daBiTuChoiHuy: boolean = false;
    let ghiChuYeuCau: string | null = null;
    for (let i = 0; i < donHang.lichSu.length; i = i + 1) {
        const ghiChu: string = donHang.lichSu[i].ghiChu ?? "";
        if (ghiChu.startsWith("[YEU_CAU_HUY]")) {
            dangChoDuyetHuy = true;
            daBiTuChoiHuy = false;
            ghiChuYeuCau = ghiChu.replace("[YEU_CAU_HUY] ", "");
        } else if (ghiChu.startsWith("[TU_CHOI_HUY]")) {
            dangChoDuyetHuy = false;
            daBiTuChoiHuy = true;
            ghiChuYeuCau = ghiChu.replace("[TU_CHOI_HUY] ", "");
        }
    }
    return {
        dangChoDuyetHuy: dangChoDuyetHuy,
        daBiTuChoiHuy: daBiTuChoiHuy,
        ghiChuYeuCau: ghiChuYeuCau,
    };
}

// 5. Khách hàng Hủy đơn ngay hoặc Gửi yêu cầu hủy có điều kiện
export async function huyDonHangBoiKhachApi(
    donHangId: string,
    lyDo?: string
): Promise<{
    thongBao: string;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DonHang;
    }>("/orders/" + donHangId + "/cancel", {
        lyDo: lyDo,
    });
    return phanHoi.data;
}

// 5b. Admin / Nhân viên Chấp nhận hoặc Từ chối yêu cầu xin hủy đơn của khách
export async function phanHoiYeuCauHuyDonAdminApi(
    donHangId: string,
    duLieu: {
        chapNhan: boolean;
        ghiChu?: string;
    }
): Promise<{
    thongBao: string;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DonHang;
    }>("/orders/admin/" + donHangId + "/handle-cancel-request", {
        chapNhan: duLieu.chapNhan,
        ghiChu: duLieu.ghiChu,
    });
    return phanHoi.data;
}

// 6. Khách hàng xác nhận "Đã nhận được hàng"
export async function xacNhanDaNhanHangApi(donHangId: string): Promise<{
    thongBao: string;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DonHang;
    }>("/orders/" + donHangId + "/confirm-received");
    return phanHoi.data;
}

// 7. Khách hàng đồng bộ trạng thái vận đơn từ GHN Sandbox
export async function dongBoTrangThaiGhnKhachApi(donHangId: string): Promise<{
    thongBao: string;
    daThayDoi: boolean;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        daThayDoi: boolean;
        duLieu: DonHang;
    }>("/orders/" + donHangId + "/ghn-sync");
    return phanHoi.data;
}

// 8. Admin / Nhân viên cập nhật trạng thái đơn hàng
export async function capNhatTrangThaiDonAdminApi(
    donHangId: string,
    duLieu: ThamSoCapNhatTrangThaiDon
): Promise<{
    thongBao: string;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.patch<{
        thongBao: string;
        duLieu: DonHang;
    }>("/orders/admin/" + donHangId + "/status", {
        trangThai: duLieu.trangThai,
        ghiChu: duLieu.ghiChu,
    });
    return phanHoi.data;
}

// 9. Admin / Nhân viên tạo vận đơn thật trên GHN Sandbox
export async function taoVanDonGhnAdminApi(donHangId: string): Promise<{
    thongBao: string;
    maVanDon: string;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        maVanDon: string;
        duLieu: DonHang;
    }>("/orders/admin/" + donHangId + "/ghn-create");
    return phanHoi.data;
}

// 10. Admin / Nhân viên đồng bộ trạng thái vận đơn từ GHN Sandbox
export async function dongBoTrangThaiGhnAdminApi(donHangId: string): Promise<{
    thongBao: string;
    daThayDoi: boolean;
    duLieu: DonHang;
}> {
    const phanHoi = await axiosClient.post<{
        thongBao: string;
        daThayDoi: boolean;
        duLieu: DonHang;
    }>("/orders/admin/" + donHangId + "/ghn-sync");
    return phanHoi.data;
}

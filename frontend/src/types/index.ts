// ============================================================
// ENUMS (string union types matching Prisma schema)
// ============================================================

export type VaiTro = "QUAN_TRI_VIEN" | "NHAN_VIEN" | "KHACH_HANG";
export type PhuongThucDangNhap = "HE_THONG" | "GOOGLE";
export type GioiTinh = "NAM" | "NU";
export type LoaiKhuyenMai = "PHAN_TRAM" | "SO_TIEN";
export type TrangThaiDon =
  | "CHO_XAC_NHAN"
  | "DANG_CHUAN_BI"
  | "DANG_VAN_CHUYEN"
  | "HOAN_THANH"
  | "DA_HUY";
export type PhuongThucThanhToan = "COD" | "TRUYEN_TUYEN";
export type TrangThaiThanhToan =
  | "CHUA_THANH_TOAN"
  | "DA_THANH_TOAN"
  | "HOAN_TIEN";
export type TrangThaiDoiTra =
  | "CHO_DUYET"
  | "DA_PHE_DUYET"
  | "TU_CHOI"
  | "DANG_XU_LY"
  | "HOAN_TAT";
export type LoaiDoiTra = "DOI_HANG" | "TRA_HANG";
export type LoaiSanPham = "GIAY" | "QUAN_AO" | "DUNG_CU" | "PHU_KIEN";
export type LoaiBienDongKho =
  | "NHAP_KHO"
  | "XUAT_BAN"
  | "HOAN_HUY"
  | "DOI_TRA"
  | "DIEU_CHINH";

// ============================================================
// AUTHENTICATION & USER
// ============================================================

export interface TaiKhoan {
  id: string;
  email: string;
  phuongThuc: PhuongThucDangNhap;
  vaiTro: VaiTro;
  trangThai: boolean; // true = active, false = locked
  ngayTao: string;
  ngayCapNhat: string;
  nguoiDung?: NguoiDung;
}

export interface NguoiDung {
  id: string;
  taiKhoanId: string;
  hoTen: string;
  soDienThoai?: string | null;
  anhDaiDien?: string | null;
  gioiTinh?: GioiTinh | null;
  chieuCao?: number | null; // cm
  canNang?: number | null; // kg
  ngayTao: string;
  ngayCapNhat: string;
  taiKhoan?: TaiKhoan;
  diaChi?: DiaChi[];
}

export interface DiaChi {
  id: string;
  nguoiDungId: string;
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

// ============================================================
// PRODUCT & CATALOG
// ============================================================

export interface ThuongHieu {
  id: string;
  ten: string;
  anhLogo?: string | null;
  _count?: { sanPham: number };
}

export interface MonTheThao {
  id: string;
  ten: string;
  duongDanNgan: string;
  _count?: { sanPham: number };
}

export interface BienTheSanPham {
  id: string;
  sanPhamId: string;
  sku: string;
  kichCo: string;
  mauSac: string;
  gia: number;
  giaSauGiam?: number;
  soLuongTon: number;
  anhBienThe?: string | null;
  sanPham?: SanPham;
}

export interface LichSuTonKho {
  id: string;
  bienTheId: string;
  loai: LoaiBienDongKho;
  soLuongThayDoi: number;
  tonSauKhiDoi: number;
  donHangId?: string | null;
  ghiChu?: string | null;
  nhanVienId?: string | null;
  thoiDiem: string;
  bienThe?: BienTheSanPham & { sanPham?: SanPham };
  nhanVien?: NguoiDung;
}

export interface HinhAnhSanPham {
  id: string;
  sanPhamId: string;
  duongDan: string;
  thuTu: number;
}

export interface SanPham {
  id: string;
  ten: string;
  duongDanNgan: string;
  moTa: string;
  anhDaiDien?: string | null;
  loaiSanPham?: LoaiSanPham;
  monTheThaoId: string;
  thuongHieuId: string;
  nhaCungCapId?: string | null;
  anHien: boolean;
  ngayTao: string;
  ngayCapNhat: string;
  monTheThao?: MonTheThao;
  thuongHieu?: ThuongHieu;
  nhaCungCap?: NhaCungCap | null;
  hinhAnh?: HinhAnhSanPham[];
  bienThe?: BienTheSanPham[];
  danhGia?: DanhGia[];
  khuyenMai?: KhuyenMaiSanPham[];
  // Computed fields (populated by mock/API layer)
  giaHienThi?: number;
  giaGoc?: number;
  phanTramGiam?: number;
  soSaoTrungBinh?: number;
  tongDanhGia?: number;
}

// ============================================================
// PROMOTION
// ============================================================

export interface KhuyenMai {
  id: string;
  ten: string;
  maGiamGia?: string | null;
  loai: LoaiKhuyenMai;
  giaTri: number;
  giaTriDonToiThieu?: number | null;
  giamToiDa?: number | null;
  soLuotToiDa?: number | null;
  thoiGianBatDau: string;
  thoiGianKetThuc: string;
  kichHoat: boolean;
  sanPham?: KhuyenMaiSanPham[];
  _count?: { donHang: number };
}

export interface KhuyenMaiSanPham {
  khuyenMaiId: string;
  sanPhamId: string;
  khuyenMai?: KhuyenMai;
  sanPham?: SanPham;
}

// ============================================================
// CART
// ============================================================

export interface GioHang {
  id: string;
  nguoiDungId: string;
  bienTheId: string;
  soLuong: number;
  bienThe?: BienTheSanPham & { sanPham?: SanPham };
}

// Cart item shape used in Zustand store
export interface CartItem {
  bienTheId: string;
  sanPhamId: string;
  sanPhamSlug: string;
  tenSanPham: string;
  mauSac: string;
  kichCo: string;
  gia: number;
  soLuong: number;
  anhUrl: string;
  soLuongTon: number;
}

// ============================================================
// ORDER
// ============================================================

export interface ChiTietDonHang {
  id: string;
  donHangId: string;
  bienTheId: string;
  soLuong: number;
  gia: number; // price at time of purchase
  bienThe?: BienTheSanPham & { sanPham?: SanPham };
}

export interface LichSuTrangThaiDon {
  id: string;
  donHangId: string;
  trangThai: TrangThaiDon;
  ghiChu?: string | null;
  nhanVienId?: string | null;
  thoiDiem: string;
  nhanVien?: NguoiDung;
}

export interface DonHang {
  id: string;
  maDonHang: string;
  nguoiDungId: string;
  khuyenMaiId?: string | null;
  tenNguoiNhan: string;
  soDienThoaiNhan: string;
  diaChiGiaoHang: string;
  maQuanGhn?: number | null;
  maPhuongGhn?: string | null;
  donViVanChuyen?: string | null;
  maVanDon?: string | null;
  trangThaiVanChuyen?: string | null;
  tongTien: number;
  giamGia: number;
  phiVanChuyen: number;
  thanhTien: number;
  laDonDoiHang?: boolean;
  trangThai: TrangThaiDon;
  ngayTao: string;
  ngayCapNhat: string;
  nguoiDung?: NguoiDung;
  khuyenMai?: KhuyenMai;
  chiTiet?: ChiTietDonHang[];
  lichSu?: LichSuTrangThaiDon[];
  yeuCauDoiTra?: YeuCauDoiTra;
  thanhToan?: ThanhToan;
}

// ============================================================
// PAYMENT
// ============================================================

export interface ThanhToan {
  id: string;
  donHangId: string;
  soTien: number;
  phuongThuc: PhuongThucThanhToan;
  trangThai: TrangThaiThanhToan;
  maGiaoDich?: string | null;
  ngayThanhToan?: string | null;
  ngayTao: string;
  donHang?: DonHang;
}

// ============================================================
// RETURNS
// ============================================================

export interface ChiTietDoiTra {
  id: string;
  yeuCauId: string;
  bienTheId: string;
  soLuong: number;
  loai: LoaiDoiTra;
  bienTheMoiId?: string | null;
  bienThe?: BienTheSanPham & { sanPham?: SanPham };
  bienTheMoi?: BienTheSanPham & { sanPham?: SanPham };
}

export interface LichSuThuHoiItem {
  trangThai: string;
  moTa: string;
  thoiDiem: string;
}

export interface YeuCauDoiTra {
  id: string;
  donHangId: string;
  nguoiDungId: string;
  nhanVienXuLyId?: string | null;
  lyDo: string;
  minhChung: string; // comma-separated URLs
  trangThai: TrangThaiDoiTra;
  ghiChu?: string | null;
  soTienHoan?: number | null;
  daNhapLaiKho?: boolean;
  tenNganHang?: string | null;
  soTaiKhoan?: string | null;
  chuTaiKhoan?: string | null;
  maVanDonThuHoi?: string | null;
  trangThaiThuHoi?: string | null;
  lichSuThuHoi?: LichSuThuHoiItem[];
  donHangDoiId?: string | null;
  donHangDoi?: DonHang | null;
  ngayTao: string;
  ngayCapNhat: string;
  donHang?: DonHang;
  nguoiDung?: NguoiDung;
  nhanVienXuLy?: NguoiDung;
  chiTiet?: ChiTietDoiTra[];
}

// ============================================================
// NEWS & REVIEWS
// ============================================================

export interface TinTuc {
  id: string;
  tieuDe: string;
  duongDanNgan: string;
  noiDung: string;
  anhBia?: string | null;
  tacGiaId: string;
  ngayDang: string;
  tacGia?: NguoiDung;
}

export interface DanhGia {
  id: string;
  sanPhamId: string;
  nguoiDungId: string;
  soSao: number; // 1–5
  binhLuan?: string | null;
  hinhAnh?: string | null; // comma-separated URLs
  ngayTao: string;
  sanPham?: SanPham;
  nguoiDung?: NguoiDung;
}

export interface NhaCungCap {
  id: string;
  ten: string;
  maSoThue?: string | null;
  soDienThoai?: string | null;
  email?: string | null;
  diaChi?: string | null;
  ghiChu?: string | null;
  kichHoat: boolean;
  ngayTao: string;
  ngayCapNhat: string;
  _count?: {
    phieuNhap: number;
  };
}

export interface ChiTietPhieuNhap {
  id: string;
  phieuNhapId: string;
  bienTheId: string;
  soLuong: number;
  donGiaNhap: number;
  bienThe?: BienTheSanPham & { sanPham?: SanPham };
}

export interface PhieuNhapKho {
  id: string;
  maPhieuNhap: string;
  nhaCungCapId: string;
  nhanVienId?: string | null;
  soHoaDon?: string | null;
  anhChungTu?: string | null;
  tongTienNhap: number;
  ghiChu?: string | null;
  ngayNhap: string;
  nhaCungCap?: NhaCungCap;
  nhanVien?: NguoiDung;
  chiTiet?: ChiTietPhieuNhap[];
}

// ============================================================
// API HELPERS
// ============================================================

export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  totalPages: number;
}

export interface ApiResponse<T = unknown> {
  success: boolean;
  data?: T;
  message?: string;
  errors?: Record<string, string[]>;
}

// ============================================================
// CHECKOUT FORM SHAPE
// ============================================================

export interface CheckoutFormData {
  tenNguoiNhan: string;
  soDienThoaiNhan: string;
  diaChiGiaoHang: string;
  phuongThucThanhToan: PhuongThucThanhToan;
  maGiamGia?: string;
  ghiChu?: string;
}

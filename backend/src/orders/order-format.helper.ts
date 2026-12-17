import { LoaiSanPham } from '@prisma/client';

export function uocTinhKhoiLuongGram(loaiSanPham?: LoaiSanPham | null): number {
    if (loaiSanPham === LoaiSanPham.GIAY) return 800;
    if (loaiSanPham === LoaiSanPham.DUNG_CU) return 500;
    if (loaiSanPham === LoaiSanPham.QUAN_AO) return 300;
    return 200;
}

export function taoMaDonHang(): string {
    const ngayHienTai = new Date();
    const nam: string = String(ngayHienTai.getFullYear());
    const thang: string = String(ngayHienTai.getMonth() + 1).padStart(2, '0');
    const ngay: string = String(ngayHienTai.getDate()).padStart(2, '0');
    const soNgauNhien: string = String(Math.floor(1000 + Math.random() * 9000));
    return 'DH' + nam + thang + ngay + '-' + soNgauNhien;
}

export function layCauHinhIncludeDonHang() {
    return {
        nguoiDung: true,
        khuyenMai: true,
        thanhToan: true,
        yeuCauDoiTra: true,
        chiTiet: {
            include: {
                bienThe: {
                    include: {
                        sanPham: true,
                    },
                },
            },
        },
        lichSu: {
            include: {
                nhanVien: true,
            },
            orderBy: {
                thoiDiem: 'asc' as const,
            },
        },
    };
}

export function chuyenDoiDuLieuDonHang(donTho: any) {
    const danhSachChiTiet: any[] = [];
    if (Array.isArray(donTho.chiTiet)) {
        for (let i = 0; i < donTho.chiTiet.length; i = i + 1) {
            const ct = donTho.chiTiet[i];
            let bienTheChuanHoa = undefined;

            if (ct.bienThe !== undefined && ct.bienThe !== null) {
                bienTheChuanHoa = {
                    ...ct.bienThe,
                    gia: Number(ct.bienThe.gia),
                };
            }

            danhSachChiTiet.push({
                ...ct,
                gia: Number(ct.gia),
                bienThe: bienTheChuanHoa,
            });
        }
    }

    let thanhToanChuanHoa = undefined;
    if (donTho.thanhToan !== undefined && donTho.thanhToan !== null) {
        thanhToanChuanHoa = {
            ...donTho.thanhToan,
            soTien: Number(donTho.thanhToan.soTien),
        };
    }

    return {
        ...donTho,
        tongTien: Number(donTho.tongTien),
        giamGia: Number(donTho.giamGia),
        phiVanChuyen: Number(donTho.phiVanChuyen),
        thanhTien: Number(donTho.thanhTien),
        chiTiet: danhSachChiTiet,
        thanhToan: thanhToanChuanHoa,
    };
}

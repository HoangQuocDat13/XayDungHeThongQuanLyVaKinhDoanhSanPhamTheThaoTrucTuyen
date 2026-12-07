import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
    TrangThaiDoiTra,
    TrangThaiDon,
    TrangThaiThanhToan,
    VaiTro,
} from '@prisma/client';

@Injectable()
export class StatisticsService {
    constructor(private readonly prisma: PrismaService) { }

    // Hàm định dạng ngày thành chuỗi "DD/MM"
    dinhDangNgayThang(ngay: Date): string {
        const ngayTrongThang: string = String(ngay.getDate()).padStart(2, '0');
        const thang: string = String(ngay.getMonth() + 1).padStart(2, '0');
        return ngayTrongThang + '/' + thang;
    }

    // Tính doanh thu thực thu của 1 đơn hàng (trừ chính xác số tiền đã hoàn nếu có trả hàng 1 phần hoặc toàn phần)
    tinhDoanhThuThucThu(don: {
        laDonDoiHang?: boolean;
        trangThai: TrangThaiDon;
        thanhTien: any;
        thanhToan?: { trangThai: TrangThaiThanhToan } | null;
        yeuCauDoiTra?: {
            trangThai: TrangThaiDoiTra;
            soTienHoan?: any;
        } | null;
    }): number {
        if (don.laDonDoiHang === true) {
            return 0;
        }
        if (don.trangThai === TrangThaiDon.DA_HUY) {
            return 0;
        }

        const thanhTienGoc = Number(don.thanhTien ?? 0);
        const ttThanhToan = don.thanhToan?.trangThai;

        // Nếu đơn đã hoàn tất yêu cầu trả hàng & có số tiền hoàn cụ thể -> trừ đúng số tiền đã hoàn
        if (
            don.yeuCauDoiTra &&
            don.yeuCauDoiTra.trangThai === TrangThaiDoiTra.HOAN_TAT &&
            don.yeuCauDoiTra.soTienHoan !== null &&
            don.yeuCauDoiTra.soTienHoan !== undefined &&
            Number(don.yeuCauDoiTra.soTienHoan) > 0
        ) {
            const soTienHoan = Number(don.yeuCauDoiTra.soTienHoan);
            return Math.max(0, thanhTienGoc - soTienHoan);
        }

        // Nếu thanh toán đã hoàn tiền toàn bộ (ví dụ hủy đơn VNPay đã thanh toán) -> 0đ
        if (ttThanhToan === TrangThaiThanhToan.HOAN_TIEN) {
            return 0;
        }

        if (
            don.trangThai === TrangThaiDon.HOAN_THANH ||
            ttThanhToan === TrangThaiThanhToan.DA_THANH_TOAN
        ) {
            return thanhTienGoc;
        }

        return 0;
    }

    laDonHangGhiNhanDoanhThu(don: {
        laDonDoiHang?: boolean;
        trangThai: TrangThaiDon;
        thanhTien: any;
        thanhToan?: { trangThai: TrangThaiThanhToan } | null;
        yeuCauDoiTra?: {
            trangThai: TrangThaiDoiTra;
            soTienHoan?: any;
        } | null;
    }): boolean {
        return this.tinhDoanhThuThucThu(don) > 0;
    }

    // Lấy toàn bộ dữ liệu thống kê theo số ngày (Mặc định 7 ngày)
    async layThongKeTongHop(soNgay: number) {
        let soNgayHopLe: number = 7;
        if (soNgay === 30 || soNgay === 90) {
            soNgayHopLe = soNgay;
        }

        const bayGio = new Date();
        const dauNgayHomNay = new Date(
            bayGio.getFullYear(),
            bayGio.getMonth(),
            bayGio.getDate(),
            0,
            0,
            0,
        );
        const batDauKyThongKe = new Date(
            bayGio.getFullYear(),
            bayGio.getMonth(),
            bayGio.getDate() - (soNgayHopLe - 1),
            0,
            0,
            0,
        );

        // 1. Lấy toàn bộ đơn hàng kèm thanh toán, đổi/trả và chi tiết sản phẩm
        const tatCaDonHang = await this.prisma.donHang.findMany({
            include: {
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
            },
            orderBy: {
                ngayTao: 'desc',
            },
        });

        // 2. Tính Doanh thu hôm nay & Đơn hàng mới hôm nay (loại trừ đơn đổi hàng 0đ)
        let doanhThuHomNay: number = 0;
        let donHangMoiHomNay: number = 0;

        for (let i = 0; i < tatCaDonHang.length; i = i + 1) {
            const don = tatCaDonHang[i];
            if (don.laDonDoiHang === true) continue;
            const ngayTaoDon = new Date(don.ngayTao);
            if (ngayTaoDon >= dauNgayHomNay) {
                donHangMoiHomNay = donHangMoiHomNay + 1;
                doanhThuHomNay =
                    doanhThuHomNay + this.tinhDoanhThuThucThu(don);
            }
        }

        // 3. Đếm tổng số tài khoản Khách hàng
        const tongKhachHang: number = await this.prisma.taiKhoan.count({
            where: {
                vaiTro: VaiTro.KHACH_HANG,
            },
        });

        // 4. Đếm số sản phẩm đang hết hàng (tổng tồn kho các biến thể = 0)
        const tatCaSanPham = await this.prisma.sanPham.findMany({
            include: {
                bienThe: true,
            },
        });

        let sanPhamHetHang: number = 0;
        for (let i = 0; i < tatCaSanPham.length; i = i + 1) {
            const sp = tatCaSanPham[i];
            let tongTonKhoSp: number = 0;
            for (let j = 0; j < sp.bienThe.length; j = j + 1) {
                tongTonKhoSp = tongTonKhoSp + sp.bienThe[j].soLuongTon;
            }
            if (tongTonKhoSp === 0) {
                sanPhamHetHang = sanPhamHetHang + 1;
            }
        }

        // 5. Tính biểu đồ Doanh thu & Số đơn theo từng ngày trong khoảng `soNgayHopLe`
        const doanhThuTheoNgay: {
            ngay: string;
            doanhThu: number;
            donHang: number;
        }[] = [];

        for (let i = soNgayHopLe - 1; i >= 0; i = i - 1) {
            const mocNgay = new Date(
                bayGio.getFullYear(),
                bayGio.getMonth(),
                bayGio.getDate() - i,
            );
            const batDauNgay = new Date(
                mocNgay.getFullYear(),
                mocNgay.getMonth(),
                mocNgay.getDate(),
                0,
                0,
                0,
            );
            const ketThucNgay = new Date(
                mocNgay.getFullYear(),
                mocNgay.getMonth(),
                mocNgay.getDate(),
                23,
                59,
                59,
                999,
            );

            let doanhThuTrongNgay: number = 0;
            let soDonTrongNgay: number = 0;

            for (let j = 0; j < tatCaDonHang.length; j = j + 1) {
                const don = tatCaDonHang[j];
                if (don.laDonDoiHang === true) continue;
                const thoiDiemDat = new Date(don.ngayTao);
                if (thoiDiemDat >= batDauNgay && thoiDiemDat <= ketThucNgay) {
                    soDonTrongNgay = soDonTrongNgay + 1;
                    doanhThuTrongNgay =
                        doanhThuTrongNgay + this.tinhDoanhThuThucThu(don);
                }
            }

            doanhThuTheoNgay.push({
                ngay: this.dinhDangNgayThang(mocNgay),
                doanhThu: doanhThuTrongNgay,
                donHang: soDonTrongNgay,
            });
        }

        // 6. Thống kê số lượng đơn theo 5 trạng thái trong kỳ đã chọn (không tính đơn đổi hàng 0đ)
        let demChoXacNhan: number = 0;
        let demDangChuanBi: number = 0;
        let demDangVanChuyen: number = 0;
        let demHoanThanh: number = 0;
        let demDaHuy: number = 0;

        for (let i = 0; i < tatCaDonHang.length; i = i + 1) {
            const don = tatCaDonHang[i];
            if (don.laDonDoiHang === true) continue;
            if (new Date(don.ngayTao) < batDauKyThongKe) {
                continue;
            }
            const tt = don.trangThai;
            if (tt === TrangThaiDon.CHO_XAC_NHAN) {
                demChoXacNhan = demChoXacNhan + 1;
            } else if (tt === TrangThaiDon.DANG_CHUAN_BI) {
                demDangChuanBi = demDangChuanBi + 1;
            } else if (tt === TrangThaiDon.DANG_VAN_CHUYEN) {
                demDangVanChuyen = demDangVanChuyen + 1;
            } else if (tt === TrangThaiDon.HOAN_THANH) {
                demHoanThanh = demHoanThanh + 1;
            } else if (tt === TrangThaiDon.DA_HUY) {
                demDaHuy = demDaHuy + 1;
            }
        }

        const donTheoTrangThai = [
            {
                trangThai: 'Chờ xác nhận',
                soLuong: demChoXacNhan,
                color: '#d97706',
            },
            {
                trangThai: 'Đang chuẩn bị',
                soLuong: demDangChuanBi,
                color: '#2563eb',
            },
            {
                trangThai: 'Đang vận chuyển',
                soLuong: demDangVanChuyen,
                color: '#0d9488',
            },
            {
                trangThai: 'Hoàn thành',
                soLuong: demHoanThanh,
                color: '#16a34a',
            },
            {
                trangThai: 'Đã hủy',
                soLuong: demDaHuy,
                color: '#dc2626',
            },
        ];

        // 7. Tính Top 5 sản phẩm bán chạy nhất trong kỳ (từ các đơn ghi nhận doanh thu)
        const bangThongKeSanPham: Record<
            string,
            { ten: string; soLuong: number; doanhThu: number; anhUrl: string }
        > = {};

        for (let i = 0; i < tatCaDonHang.length; i = i + 1) {
            const don = tatCaDonHang[i];
            if (
                new Date(don.ngayTao) < batDauKyThongKe ||
                this.laDonHangGhiNhanDoanhThu(don) === false
            ) {
                continue;
            }

            for (let j = 0; j < don.chiTiet.length; j = j + 1) {
                const ct = don.chiTiet[j];
                const sp = ct.bienThe?.sanPham;
                if (sp === undefined || sp === null) {
                    continue;
                }

                const spId: string = sp.id;
                const thanhTienDong: number = Number(ct.gia) * ct.soLuong;

                if (bangThongKeSanPham[spId] === undefined) {
                    bangThongKeSanPham[spId] = {
                        ten: sp.ten,
                        soLuong: ct.soLuong,
                        doanhThu: thanhTienDong,
                        anhUrl: sp.anhDaiDien ?? '',
                    };
                } else {
                    bangThongKeSanPham[spId].soLuong =
                        bangThongKeSanPham[spId].soLuong + ct.soLuong;
                    bangThongKeSanPham[spId].doanhThu =
                        bangThongKeSanPham[spId].doanhThu + thanhTienDong;
                }
            }
        }

        const danhSachBanChay = Object.values(bangThongKeSanPham);
        danhSachBanChay.sort(function (a, b) {
            return b.soLuong - a.soLuong;
        });
        const top5SanPhamBanChay = danhSachBanChay.slice(0, 5);

        // 8. Lấy 5 đơn hàng mới nhất
        const donHangMoiNhat = [];
        const gioiHanDon: number = Math.min(5, tatCaDonHang.length);
        for (let i = 0; i < gioiHanDon; i = i + 1) {
            const d = tatCaDonHang[i];
            donHangMoiNhat.push({
                id: d.id,
                maDonHang: d.maDonHang,
                tenNguoiNhan: d.tenNguoiNhan,
                thanhTien: Number(d.thanhTien),
                trangThai: d.trangThai,
                ngayTao: d.ngayTao,
            });
        }

        return {
            kpi: {
                doanhThuHomNay: doanhThuHomNay,
                donHangMoi: donHangMoiHomNay,
                khachHangMoi: tongKhachHang,
                sanPhamHetHang: sanPhamHetHang,
            },
            doanhThuTheoNgay: doanhThuTheoNgay,
            donTheoTrangThai: donTheoTrangThai,
            sanPhamBanChay: top5SanPhamBanChay,
            donHangMoiNhat: donHangMoiNhat,
        };
    }
}
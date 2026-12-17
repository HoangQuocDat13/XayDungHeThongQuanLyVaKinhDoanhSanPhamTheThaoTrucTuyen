import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import {
    LoaiBienDongKho,
    PhuongThucThanhToan,
    TrangThaiDoiTra,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
    chuyenDoiDuLieuDonHang,
    layCauHinhIncludeDonHang,
} from './order-format.helper.js';

const SO_NGAY_CHO_XAC_NHAN_NHAN_HANG = 3;

@Injectable()
export class OrdersLifecycleService {
    private lanKiemTraTuDongCuoi = 0;

    constructor(private readonly prisma: PrismaService) { }

    // Tự động chuyển các đơn đã giao thành công (delivered) quá 3 ngày sang HOAN_THANH nếu khách không bấm xác nhận và không gửi yêu cầu đổi/trả
    async tuDongHoanTatDonQuaHanChoXacNhan(epChayNgay = false): Promise<void> {
        const bayGio = Date.now();
        if (!epChayNgay && bayGio - this.lanKiemTraTuDongCuoi < 60 * 1000) {
            return;
        }
        this.lanKiemTraTuDongCuoi = bayGio;

        const mocQuaHan = new Date(
            bayGio - SO_NGAY_CHO_XAC_NHAN_NHAN_HANG * 24 * 60 * 60 * 1000,
        );

        const danhSachQuaHan = await this.prisma.donHang.findMany({
            where: {
                trangThai: TrangThaiDon.DANG_VAN_CHUYEN,
                trangThaiVanChuyen: 'delivered',
                ngayCapNhat: { lte: mocQuaHan },
                OR: [
                    { yeuCauDoiTra: { is: null } },
                    { yeuCauDoiTra: { is: { trangThai: TrangThaiDoiTra.TU_CHOI } } },
                ],
            },
            include: { thanhToan: true },
        });

        for (let i = 0; i < danhSachQuaHan.length; i = i + 1) {
            const don = danhSachQuaHan[i];
            await this.prisma.$transaction(async (prisma) => {
                const ketQua = await prisma.donHang.updateMany({
                    where: {
                        id: don.id,
                        trangThai: TrangThaiDon.DANG_VAN_CHUYEN,
                        trangThaiVanChuyen: 'delivered',
                    },
                    data: { trangThai: TrangThaiDon.HOAN_THANH },
                });
                if (ketQua.count === 0) return;

                if (
                    don.thanhToan !== null &&
                    don.thanhToan.phuongThuc === PhuongThucThanhToan.COD &&
                    don.thanhToan.trangThai ===
                        TrangThaiThanhToan.CHUA_THANH_TOAN
                ) {
                    await prisma.thanhToan.update({
                        where: { id: don.thanhToan.id },
                        data: {
                            trangThai: TrangThaiThanhToan.DA_THANH_TOAN,
                            maGiaoDich: don.maVanDon
                                ? 'GHN-COD-' + don.maVanDon
                                : don.thanhToan.maGiaoDich,
                            ngayThanhToan:
                                don.thanhToan.ngayThanhToan ?? new Date(),
                        },
                    });
                }

                await prisma.lichSuTrangThaiDon.create({
                    data: {
                        donHangId: don.id,
                        trangThai: TrangThaiDon.HOAN_THANH,
                        ghiChu:
                            'Hệ thống tự động hoàn tất đơn hàng do quá thời hạn ' +
                            SO_NGAY_CHO_XAC_NHAN_NHAN_HANG +
                            ' ngày kiểm tra kể từ khi giao hàng thành công.',
                    },
                });
            });
        }
    }

    // Khách hàng Hủy đơn ngay (CHO_XAC_NHAN) hoặc Gửi yêu cầu hủy có điều kiện (DANG_CHUAN_BI / DANG_VAN_CHUYEN)
    async huyDonHangBoiKhach(
        taiKhoanId: string,
        donHangId: string,
        lyDo?: string,
    ) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const donHang = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
            include: {
                chiTiet: true,
                thanhToan: true,
                lichSu: { orderBy: { thoiDiem: 'asc' } },
            },
        });

        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng');
        }

        if (donHang.nguoiDungId !== taiKhoan.nguoiDung.id) {
            throw new ForbiddenException('Bạn không có quyền hủy đơn hàng này');
        }

        if (donHang.laDonDoiHang === true) {
            throw new BadRequestException(
                'Đơn đổi hàng không hỗ trợ tự hủy trực tuyến. Vui lòng liên hệ cửa hàng nếu cần thay đổi.',
            );
        }

        if (donHang.trangThai === TrangThaiDon.HOAN_THANH) {
            throw new BadRequestException(
                'Đơn hàng đã giao thành công nên không thể hủy. Vui lòng chuyển sang quy trình Gửi yêu cầu đổi / trả hàng!',
            );
        }

        if (donHang.trangThai === TrangThaiDon.DA_HUY) {
            throw new BadRequestException('Đơn hàng này đã được hủy trước đó');
        }

        let lyDoHuy: string = 'Thay đổi nhu cầu mua sắm';
        if (lyDo !== undefined && lyDo !== null && lyDo.trim() !== '') {
            lyDoHuy = lyDo.trim();
        }

        // TRƯỜNG HỢP 1: CHO_XAC_NHAN -> Hủy ngay lập tức
        if (donHang.trangThai === TrangThaiDon.CHO_XAC_NHAN) {
            const daThanhToanTruoc: boolean =
                donHang.thanhToan !== null &&
                donHang.thanhToan.trangThai === TrangThaiThanhToan.DA_THANH_TOAN;

            const donDaHuy = await this.prisma.$transaction(async (prisma) => {
                const ketQuaCapNhatDon = await prisma.donHang.updateMany({
                    where: {
                        id: donHangId,
                        trangThai: TrangThaiDon.CHO_XAC_NHAN,
                    },
                    data: { trangThai: TrangThaiDon.DA_HUY },
                });

                if (ketQuaCapNhatDon.count === 0) {
                    throw new BadRequestException(
                        'Đơn hàng không còn ở trạng thái Chờ xác nhận để hủy ngay',
                    );
                }

                for (let i = 0; i < donHang.chiTiet.length; i = i + 1) {
                    const ct = donHang.chiTiet[i];
                    const btSauCong = await prisma.bienTheSanPham.update({
                        where: { id: ct.bienTheId },
                        data: { soLuongTon: { increment: ct.soLuong } },
                    });

                    await prisma.lichSuTonKho.create({
                        data: {
                            bienTheId: ct.bienTheId,
                            loai: LoaiBienDongKho.HOAN_HUY,
                            soLuongThayDoi: ct.soLuong,
                            tonSauKhiDoi: btSauCong.soLuongTon,
                            donHangId: donHangId,
                            ghiChu:
                                'Hoàn tồn kho do khách hủy đơn ' +
                                donHang.maDonHang,
                        },
                    });
                }

                if (daThanhToanTruoc === true && donHang.thanhToan !== null) {
                    await prisma.thanhToan.update({
                        where: { id: donHang.thanhToan.id },
                        data: { trangThai: TrangThaiThanhToan.HOAN_TIEN },
                    });
                }

                let ghiChuHuyNgay: string =
                    'Khách hàng hủy đơn ngay ở bước Chờ xác nhận (Lý do: ' +
                    lyDoHuy +
                    ')';
                if (daThanhToanTruoc === true) {
                    ghiChuHuyNgay =
                        ghiChuHuyNgay +
                        ' · Đơn đã thanh toán trước nên hệ thống tự động chuyển sang trạng thái Hoàn tiền.';
                }

                await prisma.lichSuTrangThaiDon.create({
                    data: {
                        donHangId: donHangId,
                        trangThai: TrangThaiDon.DA_HUY,
                        ghiChu: ghiChuHuyNgay,
                    },
                });

                return prisma.donHang.findUnique({
                    where: { id: donHangId },
                    include: layCauHinhIncludeDonHang(),
                });
            });

            return {
                thongBao: daThanhToanTruoc
                    ? 'Đã hủy đơn hàng thành công! Số tiền đã thanh toán được chuyển sang trạng thái Hoàn tiền.'
                    : 'Đã hủy đơn hàng ngay thành công!',
                duLieu: chuyenDoiDuLieuDonHang(donDaHuy),
            };
        }

        // TRƯỜNG HỢP 2: DANG_CHUAN_BI hoặc DANG_VAN_CHUYEN -> Chỉ cho gửi yêu cầu hủy khi GHN chưa lấy hàng khỏi kho
        const trangThaiGhnHienTai = (donHang.trangThaiVanChuyen ?? '').toLowerCase();
        const trangThaiChuaLayHang = new Set([
            '',
            'ready_to_pick',
            'picking',
            'money_collect_picking',
        ]);
        if (
            donHang.maVanDon &&
            !trangThaiChuaLayHang.has(trangThaiGhnHienTai)
        ) {
            throw new BadRequestException(
                'Đơn hàng đã được Giao Hàng Nhanh lấy khỏi kho và đang trên đường giao nên không thể gửi yêu cầu hủy trực tuyến',
            );
        }

        let dangChoDuyetHuy: boolean = false;
        for (let i = 0; i < donHang.lichSu.length; i = i + 1) {
            const ghiChuLs: string = donHang.lichSu[i].ghiChu ?? '';
            if (ghiChuLs.startsWith('[YEU_CAU_HUY]')) {
                dangChoDuyetHuy = true;
            } else if (ghiChuLs.startsWith('[TU_CHOI_HUY]')) {
                dangChoDuyetHuy = false;
            }
        }

        if (dangChoDuyetHuy === true) {
            throw new BadRequestException(
                'Yêu cầu hủy đơn của bạn đã được gửi và đang chờ người bán phê duyệt',
            );
        }

        await this.prisma.lichSuTrangThaiDon.create({
            data: {
                donHangId: donHangId,
                trangThai: donHang.trangThai,
                ghiChu:
                    '[YEU_CAU_HUY] Khách hàng gửi yêu cầu xin hủy đơn hàng (Lý do: ' +
                    lyDoHuy +
                    ') – Chờ người bán xét duyệt',
            },
        });

        const donSauYeuCau = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
            include: layCauHinhIncludeDonHang(),
        });

        return {
            thongBao:
                'Đã gửi yêu cầu hủy đơn hàng! Vì đơn đang trong quá trình xử lý/vận chuyển nên cần chờ người bán chấp nhận.',
            duLieu: chuyenDoiDuLieuDonHang(donSauYeuCau),
        };
    }

    // Khách hàng bấm "Đã nhận được hàng" (Khi đơn đang ở DANG_VAN_CHUYEN)
    async xacNhanDaNhanHangBoiKhach(taiKhoanId: string, donHangId: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const donHang = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
            include: { thanhToan: true, yeuCauDoiTra: true },
        });

        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng');
        }

        if (donHang.nguoiDungId !== taiKhoan.nguoiDung.id) {
            throw new ForbiddenException(
                'Bạn không có quyền xác nhận đơn hàng của người khác',
            );
        }

        if (donHang.trangThai !== TrangThaiDon.DANG_VAN_CHUYEN) {
            throw new BadRequestException(
                'Chỉ có thể xác nhận đã nhận hàng khi đơn hàng đang ở trạng thái "Đang vận chuyển"',
            );
        }

        if (
            donHang.maVanDon &&
            (donHang.trangThaiVanChuyen ?? '').toLowerCase() !== 'delivered'
        ) {
            throw new BadRequestException(
                'Đơn vị vận chuyển chưa xác nhận giao hàng thành công nên nút xác nhận chưa được mở khóa.',
            );
        }

        if (
            donHang.yeuCauDoiTra !== null &&
            donHang.yeuCauDoiTra.trangThai !== TrangThaiDoiTra.TU_CHOI
        ) {
            throw new BadRequestException(
                'Đơn hàng đang có yêu cầu đổi/trả nên không thể xác nhận hoàn tất.',
            );
        }

        const donHoanThanh = await this.prisma.$transaction(async (prisma) => {
            const ketQuaChotDon = await prisma.donHang.updateMany({
                where: {
                    id: donHangId,
                    trangThai: TrangThaiDon.DANG_VAN_CHUYEN,
                },
                data: { trangThai: TrangThaiDon.HOAN_THANH },
            });

            if (ketQuaChotDon.count === 0) {
                throw new BadRequestException(
                    'Trạng thái đơn hàng đã thay đổi, không thể xác nhận nhận hàng',
                );
            }

            if (
                donHang.thanhToan !== null &&
                donHang.thanhToan.phuongThuc === PhuongThucThanhToan.COD &&
                donHang.thanhToan.trangThai === TrangThaiThanhToan.CHUA_THANH_TOAN
            ) {
                await prisma.thanhToan.update({
                    where: { id: donHang.thanhToan.id },
                    data: {
                        trangThai: TrangThaiThanhToan.DA_THANH_TOAN,
                        maGiaoDich: donHang.maVanDon
                            ? 'GHN-COD-' + donHang.maVanDon
                            : donHang.thanhToan.maGiaoDich,
                        ngayThanhToan:
                            donHang.thanhToan.ngayThanhToan ?? new Date(),
                    },
                });
            }

            await prisma.lichSuTrangThaiDon.create({
                data: {
                    donHangId: donHangId,
                    trangThai: TrangThaiDon.HOAN_THANH,
                    ghiChu: 'Khách hàng xác nhận đã nhận được hàng thành công',
                },
            });

            return prisma.donHang.findUnique({
                where: { id: donHangId },
                include: layCauHinhIncludeDonHang(),
            });
        });

        return {
            thongBao: 'Đã xác nhận nhận hàng thành công.',
            duLieu: chuyenDoiDuLieuDonHang(donHoanThanh),
        };
    }
}

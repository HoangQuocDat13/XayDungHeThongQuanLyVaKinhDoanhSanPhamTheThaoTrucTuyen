import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import {
    PhuongThucThanhToan,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { VnpayService } from './vnpay.service.js';
import {
    chuyenDoiDuLieuDonHang,
    layCauHinhIncludeDonHang,
} from './order-format.helper.js';

@Injectable()
export class OrdersVnpayService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly vnpayService: VnpayService,
    ) { }

    // Tạo link thanh toán (hoặc thanh toán lại) qua cổng VNPay Sandbox cho đơn hàng
    async taoLinkThanhToanVnpayChoDon(
        taiKhoanId: string,
        donHangId: string,
        ipKhachHang?: string,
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
            include: { thanhToan: true },
        });
        if (donHang === null || donHang.thanhToan === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng cần thanh toán');
        }
        if (donHang.nguoiDungId !== taiKhoan.nguoiDung.id) {
            throw new ForbiddenException('Bạn không có quyền thanh toán đơn hàng này');
        }
        if (donHang.trangThai === TrangThaiDon.DA_HUY) {
            throw new BadRequestException('Đơn hàng đã hủy nên không thể thanh toán');
        }
        if (donHang.thanhToan.phuongThuc !== PhuongThucThanhToan.TRUYEN_TUYEN) {
            throw new BadRequestException(
                'Đơn hàng này sử dụng hình thức thanh toán khi nhận hàng (COD)',
            );
        }
        if (donHang.thanhToan.trangThai === TrangThaiThanhToan.DA_THANH_TOAN) {
            throw new BadRequestException('Đơn hàng này đã được thanh toán thành công trước đó');
        }

        const { paymentUrl } = this.vnpayService.taoUrlThanhToanVnpay({
            maDonHang: donHang.maDonHang,
            soTien: Number(donHang.thanhTien),
            ipKhachHang,
        });

        return {
            thongBao: 'Đã tạo liên kết thanh toán VNPay Sandbox',
            paymentUrl,
        };
    }

    // Xác thực chữ ký VNPay (ReturnURL & IPN) và tự động cập nhật trạng thái thanh toán
    async xuLyKetQuaVnpay(
        queryParams: Record<string, any>,
        laIpn: boolean = false,
    ) {
        const ketQua = this.vnpayService.xacThucKetQuaVnpay(queryParams);

        if (!ketQua.hopLeChuKy) {
            return {
                rspCode: '97',
                message: 'Invalid Checksum',
                thanhCong: false,
                thongBao: ketQua.thongBao,
                maPhanHoi: ketQua.maPhanHoi,
                maDonHang: ketQua.maDonHang,
                maGiaoDich: ketQua.maGiaoDichVnpay,
                soTien: ketQua.soTien,
                donHang: null,
            };
        }

        const donHang = await this.prisma.donHang.findUnique({
            where: { maDonHang: ketQua.maDonHang },
            include: { thanhToan: true },
        });

        if (donHang === null || donHang.thanhToan === null) {
            return {
                rspCode: '01',
                message: 'Order not found',
                thanhCong: false,
                thongBao: 'Không tìm thấy đơn hàng ' + ketQua.maDonHang,
                maPhanHoi: ketQua.maPhanHoi,
                maDonHang: ketQua.maDonHang,
                maGiaoDich: ketQua.maGiaoDichVnpay,
                soTien: ketQua.soTien,
                donHang: null,
            };
        }

        if (Math.round(Number(donHang.thanhTien)) !== ketQua.soTien) {
            return {
                rspCode: '04',
                message: 'Invalid amount',
                thanhCong: false,
                thongBao: 'Số tiền giao dịch VNPay không khớp với giá trị đơn hàng',
                maPhanHoi: ketQua.maPhanHoi,
                maDonHang: ketQua.maDonHang,
                maGiaoDich: ketQua.maGiaoDichVnpay,
                soTien: ketQua.soTien,
                donHang: null,
            };
        }

        // Chống cập nhật trùng lặp (Idempotent) nếu cả ReturnURL và IPN cùng gọi về
        if (donHang.thanhToan.trangThai === TrangThaiThanhToan.DA_THANH_TOAN) {
            const donDayDu = await this.prisma.donHang.findUnique({
                where: { id: donHang.id },
                include: layCauHinhIncludeDonHang(),
            });
            return {
                rspCode: laIpn ? '02' : '00',
                message: laIpn ? 'Order already confirmed' : 'Confirm Success',
                thanhCong: true,
                thongBao: 'Đơn hàng đã được xác nhận thanh toán thành công qua VNPay!',
                maPhanHoi: '00',
                maDonHang: donHang.maDonHang,
                maGiaoDich: donHang.thanhToan.maGiaoDich ?? ketQua.maGiaoDichVnpay,
                soTien: ketQua.soTien,
                donHang: chuyenDoiDuLieuDonHang(donDayDu),
            };
        }

        if (ketQua.thanhCong) {
            const maGdLuu =
                ketQua.maGiaoDichVnpay && ketQua.maGiaoDichVnpay !== '0'
                    ? 'VNPAY-' + ketQua.maGiaoDichVnpay
                    : 'VNPAY-' + ketQua.vnpTxnRef;

            const donCapNhat = await this.prisma.$transaction(async (prisma) => {
                const updated = await prisma.thanhToan.updateMany({
                    where: {
                        id: donHang.thanhToan!.id,
                        trangThai: TrangThaiThanhToan.CHUA_THANH_TOAN,
                    },
                    data: {
                        trangThai: TrangThaiThanhToan.DA_THANH_TOAN,
                        maGiaoDich: maGdLuu,
                        ngayThanhToan: new Date(),
                    },
                });

                if (updated.count > 0) {
                    await prisma.lichSuTrangThaiDon.create({
                        data: {
                            donHangId: donHang.id,
                            trangThai: donHang.trangThai,
                            ghiChu:
                                'Thanh toán trực tuyến qua cổng VNPay thành công tự động (Mã GD: ' +
                                maGdLuu +
                                ')',
                        },
                    });
                }

                return prisma.donHang.findUnique({
                    where: { id: donHang.id },
                    include: layCauHinhIncludeDonHang(),
                });
            });

            return {
                rspCode: '00',
                message: 'Confirm Success',
                thanhCong: true,
                thongBao: 'Thanh toán VNPay thành công! Đơn hàng của bạn đã được xác nhận thanh toán tự động.',
                maPhanHoi: ketQua.maPhanHoi,
                maDonHang: donHang.maDonHang,
                maGiaoDich: maGdLuu,
                soTien: ketQua.soTien,
                donHang: chuyenDoiDuLieuDonHang(donCapNhat),
            };
        }

        // Giao dịch thất bại hoặc khách bấm hủy trên trang VNPay -> giữ CHUA_THANH_TOAN để khách có thể thanh toán lại
        await this.prisma.lichSuTrangThaiDon.create({
            data: {
                donHangId: donHang.id,
                trangThai: donHang.trangThai,
                ghiChu:
                    'Thanh toán VNPay chưa hoàn tất (' + ketQua.thongBao + ')',
            },
        });

        const donHienTai = await this.prisma.donHang.findUnique({
            where: { id: donHang.id },
            include: layCauHinhIncludeDonHang(),
        });

        return {
            rspCode: '00',
            message: 'Confirm Success',
            thanhCong: false,
            thongBao: ketQua.thongBao,
            maPhanHoi: ketQua.maPhanHoi,
            maDonHang: donHang.maDonHang,
            maGiaoDich: ketQua.maGiaoDichVnpay,
            soTien: ketQua.soTien,
            donHang: chuyenDoiDuLieuDonHang(donHienTai),
        };
    }
}

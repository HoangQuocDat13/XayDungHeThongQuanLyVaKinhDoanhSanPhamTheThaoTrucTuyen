import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { TrangThaiDoiTra } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { GhnService } from '../orders/ghn.service.js';
import { OrdersService } from '../orders/orders.service.js';
import {
    chuyenDoiDuLieuDoiTra,
    layCauHinhIncludeDoiTra,
} from './return-format.helper.js';

@Injectable()
export class ReturnsGhnService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly ghnService: GhnService,
        private readonly ordersService: OrdersService,
    ) { }

    // Admin tạo vận đơn GHN chiều ngược để bưu tá đến lấy hàng đổi/trả về kho
    async taoVanDonThuHoiGhnAdmin(
        taiKhoanNhanVienId: string,
        yeuCauId: string,
    ) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCauId },
            include: {
                donHang: true,
                chiTiet: {
                    include: {
                        bienThe: {
                            include: { sanPham: true },
                        },
                    },
                },
            },
        });

        if (!yeuCau) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả');
        }
        if (yeuCau.trangThai !== TrangThaiDoiTra.DA_PHE_DUYET) {
            throw new BadRequestException(
                'Vui lòng phê duyệt yêu cầu đổi/trả trước khi tạo vận đơn thu hồi',
            );
        }
        if (yeuCau.maVanDonThuHoi) {
            throw new BadRequestException(
                'Yêu cầu này đã được tạo vận đơn thu hồi trước đó',
            );
        }
        if (!yeuCau.donHang.maQuanGhn || !yeuCau.donHang.maPhuongGhn) {
            throw new BadRequestException(
                'Đơn hàng gốc chưa có thông tin Quận/Phường giao nhận để tạo vận đơn thu hồi',
            );
        }

        // Luôn ghi nhận đích danh tài khoản đang thực hiện thao tác tạo vận đơn thu hồi
        const nvHienTai = await this.prisma.nguoiDung.findUnique({
            where: { taiKhoanId: taiKhoanNhanVienId },
        });
        const idNguoiDungNhanVien: string | null =
            nvHienTai?.id ?? yeuCau.nhanVienXuLyId;

        let tongSoLuong = 0;
        const itemsGhn = yeuCau.chiTiet.map((ct) => {
            tongSoLuong += ct.soLuong;
            return {
                name: ct.bienThe?.sanPham?.ten ?? 'Sản phẩm thể thao',
                code: ct.bienThe?.sku ?? ct.bienTheId,
                quantity: ct.soLuong,
                price: 0,
            };
        });

        const ketQuaGhn = await this.ghnService.taoDonThuHoiGhn({
            maDonHangGoc: yeuCau.donHang.maDonHang,
            tenKhachHang: yeuCau.donHang.tenNguoiNhan,
            soDienThoaiKhach: yeuCau.donHang.soDienThoaiNhan,
            diaChiKhachHang: yeuCau.donHang.diaChiGiaoHang,
            fromDistrictId: yeuCau.donHang.maQuanGhn,
            fromWardCode: yeuCau.donHang.maPhuongGhn,
            weight: Math.max(300, tongSoLuong * 400),
            items: itemsGhn,
        });

        const ghiChuCapNhat =
            yeuCau.ghiChu && yeuCau.ghiChu.trim() !== ''
                ? yeuCau.ghiChu
                : 'Đã tạo vận đơn thu hồi. Bưu tá sẽ đến địa chỉ nhận hàng để lấy sản phẩm hoàn về kho kiểm tra.';

        const lichSuKhoiTao = [
            {
                trangThai: ketQuaGhn.trangThaiThuHoi || 'ready_to_pick',
                moTa:
                    'Đã tạo vận đơn thu hồi (' +
                    ketQuaGhn.maVanDonThuHoi +
                    ') – Chờ bưu tá đến lấy hàng hoàn',
                thoiDiem: new Date().toISOString(),
            },
        ];

        const daCapNhat = await this.prisma.yeuCauDoiTra.update({
            where: { id: yeuCau.id },
            data: {
                trangThai: TrangThaiDoiTra.DA_PHE_DUYET,
                maVanDonThuHoi: ketQuaGhn.maVanDonThuHoi,
                trangThaiThuHoi: ketQuaGhn.trangThaiThuHoi,
                lichSuThuHoi: JSON.stringify(lichSuKhoiTao),
                nhanVienXuLyId: idNguoiDungNhanVien,
                ghiChu: ghiChuCapNhat,
            },
            include: layCauHinhIncludeDoiTra(),
        });

        return {
            thongBao: 'Đã tạo vận đơn thu hồi thành công.',
            duLieu: chuyenDoiDuLieuDoiTra(
                daCapNhat,
                (s) => this.ghnService.anhXaTrangThaiGhn(s).tenTrangThaiGhn,
            ),
        };
    }

    // Admin đồng bộ trạng thái vận đơn thu hồi từ GHN
    async dongBoTrangThaiThuHoiGhnAdmin(yeuCauId: string) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCauId },
        });
        if (!yeuCau) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả');
        }
        if (!yeuCau.maVanDonThuHoi) {
            throw new BadRequestException(
                'Yêu cầu này chưa có mã vận đơn thu hồi',
            );
        }

        const chiTietGhn = await this.ghnService.layChiTietVanDonGhn(
            yeuCau.maVanDonThuHoi,
        );
        await this.ordersService.apDungTrangThaiThuHoiTuGhn(
            yeuCau.id,
            yeuCau.maVanDonThuHoi,
            chiTietGhn.status,
        );

        const capNhat = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCau.id },
            include: layCauHinhIncludeDoiTra(),
        });

        return {
            thongBao: 'Đã cập nhật trạng thái thành công.',
            duLieu: chuyenDoiDuLieuDoiTra(
                capNhat,
                (s) => this.ghnService.anhXaTrangThaiGhn(s).tenTrangThaiGhn,
            ),
        };
    }
}

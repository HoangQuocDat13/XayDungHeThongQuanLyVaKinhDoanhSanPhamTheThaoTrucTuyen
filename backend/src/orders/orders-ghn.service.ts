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
import { GhnService } from './ghn.service.js';
import {
    chuyenDoiDuLieuDonHang,
    layCauHinhIncludeDonHang,
} from './order-format.helper.js';

@Injectable()
export class OrdersGhnService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly ghnService: GhnService,
    ) { }

    // Áp dụng trạng thái vận chuyển nhận được từ GHN (dùng chung cho cả GHN Webhook & Polling Sync)
    async apDungTrangThaiTuGhn(
        maVanDon: string,
        ghnStatusRaw: string,
        lyDoThem?: string,
    ) {
        const maSach = String(maVanDon || '').trim();
        if (!maSach) {
            throw new BadRequestException('Thiếu mã vận đơn GHN');
        }

        const donHang = await this.prisma.donHang.findFirst({
            where: { maVanDon: maSach },
            include: { chiTiet: true, thanhToan: true },
        });

        if (donHang === null) {
            // Kiểm tra xem mã vận đơn này có thuộc vận đơn thu hồi đổi/trả (Khách -> Kho) không
            const yeuCauThuHoi = await this.prisma.yeuCauDoiTra.findFirst({
                where: { maVanDonThuHoi: maSach },
            });
            if (yeuCauThuHoi !== null) {
                return this.apDungTrangThaiThuHoiTuGhn(
                    yeuCauThuHoi.id,
                    maSach,
                    ghnStatusRaw,
                );
            }
            throw new NotFoundException(
                'Không tìm thấy đơn hàng có mã vận đơn GHN: ' + maSach,
            );
        }

        const anhXa = this.ghnService.anhXaTrangThaiGhn(ghnStatusRaw);
        const trangThaiGhnCu = (donHang.trangThaiVanChuyen || '').toLowerCase();

        // Chặn cập nhật nếu đơn hàng đã kết thúc (HOAN_THANH / DA_HUY)
        if (
            donHang.trangThai === TrangThaiDon.HOAN_THANH ||
            donHang.trangThai === TrangThaiDon.DA_HUY
        ) {
            const donHienTai = await this.prisma.donHang.findUnique({
                where: { id: donHang.id },
                include: layCauHinhIncludeDonHang(),
            });
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
                duLieu: chuyenDoiDuLieuDonHang(donHienTai),
            };
        }

        const thuTuTienTrinhGhn: Record<string, number> = {
            ready_to_pick: 1,
            picking: 2,
            money_collect_picking: 2,
            picked: 3,
            storing: 4,
            transporting: 5,
            sorting: 6,
            delivering: 7,
            money_collect_delivering: 7,
            delivery_fail: 8,
            waiting_to_return: 9,
            return: 10,
            return_transporting: 11,
            return_sorting: 12,
            returning: 13,
            return_fail: 14,
            delivered: 99,
            returned: 99,
            cancel: 99,
            damage: 99,
            lost: 99,
        };

        const bacCu = thuTuTienTrinhGhn[trangThaiGhnCu] ?? 0;
        const bacMoi = thuTuTienTrinhGhn[anhXa.trangThaiGhn] ?? 0;

        // Cho phép chuyển từ delivery_fail (8) -> delivering (7) khi hẹn giao lại, còn lại chặn mọi bước đi lùi
        const laHenGiaoLai =
            trangThaiGhnCu === 'delivery_fail' &&
            (anhXa.trangThaiGhn === 'delivering' ||
                anhXa.trangThaiGhn === 'money_collect_delivering');

        if (bacCu > 0 && bacMoi > 0 && bacMoi < bacCu && !laHenGiaoLai) {
            const donHienTai = await this.prisma.donHang.findUnique({
                where: { id: donHang.id },
                include: layCauHinhIncludeDonHang(),
            });
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
                duLieu: chuyenDoiDuLieuDonHang(donHienTai),
            };
        }

        if (trangThaiGhnCu === anhXa.trangThaiGhn && !lyDoThem) {
            const donHienTai = await this.prisma.donHang.findUnique({
                where: { id: donHang.id },
                include: layCauHinhIncludeDonHang(),
            });
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
                duLieu: chuyenDoiDuLieuDonHang(donHienTai),
            };
        }

        const donCapNhat = await this.prisma.$transaction(async (prisma) => {
            let trangThaiDonMoi: TrangThaiDon = donHang.trangThai;
            const laDonChuaKetThuc =
                donHang.trangThai !== TrangThaiDon.HOAN_THANH &&
                donHang.trangThai !== TrangThaiDon.DA_HUY;

            if (laDonChuaKetThuc && anhXa.trangThaiDonHeThong !== null) {
                trangThaiDonMoi = anhXa.trangThaiDonHeThong;
            }

            await prisma.donHang.update({
                where: { id: donHang.id },
                data: {
                    trangThaiVanChuyen: anhXa.trangThaiGhn,
                    trangThai: trangThaiDonMoi,
                },
            });

            if (
                laDonChuaKetThuc &&
                trangThaiDonMoi === TrangThaiDon.HOAN_THANH &&
                donHang.thanhToan !== null &&
                donHang.thanhToan.phuongThuc === PhuongThucThanhToan.COD &&
                donHang.thanhToan.trangThai ===
                    TrangThaiThanhToan.CHUA_THANH_TOAN
            ) {
                await prisma.thanhToan.update({
                    where: { id: donHang.thanhToan.id },
                    data: {
                        trangThai: TrangThaiThanhToan.DA_THANH_TOAN,
                        maGiaoDich: 'GHN-COD-' + maSach,
                        ngayThanhToan: new Date(),
                    },
                });
            }

            if (
                laDonChuaKetThuc &&
                anhXa.laHoanHuy &&
                trangThaiDonMoi === TrangThaiDon.DA_HUY
            ) {
                for (let i = 0; i < donHang.chiTiet.length; i = i + 1) {
                    const ct = donHang.chiTiet[i];
                    const btSauHoan = await prisma.bienTheSanPham.update({
                        where: { id: ct.bienTheId },
                        data: { soLuongTon: { increment: ct.soLuong } },
                    });

                    await prisma.lichSuTonKho.create({
                        data: {
                            bienTheId: ct.bienTheId,
                            loai: LoaiBienDongKho.HOAN_HUY,
                            soLuongThayDoi: ct.soLuong,
                            tonSauKhiDoi: btSauHoan.soLuongTon,
                            donHangId: donHang.id,
                            ghiChu:
                                'Hoàn tồn kho tự động theo trạng thái GHN (' +
                                anhXa.trangThaiGhn +
                                ') đơn ' +
                                donHang.maDonHang,
                        },
                    });
                }

                if (
                    donHang.thanhToan !== null &&
                    donHang.thanhToan.trangThai ===
                        TrangThaiThanhToan.DA_THANH_TOAN
                ) {
                    await prisma.thanhToan.update({
                        where: { id: donHang.thanhToan.id },
                        data: { trangThai: TrangThaiThanhToan.HOAN_TIEN },
                    });
                }
            }

            let ghiChuTimeline = '[GHN] ' + anhXa.tenTrangThaiGhn;
            if (lyDoThem && lyDoThem.trim() !== '') {
                ghiChuTimeline = ghiChuTimeline + ' · ' + lyDoThem.trim();
            }

            await prisma.lichSuTrangThaiDon.create({
                data: {
                    donHangId: donHang.id,
                    trangThai: trangThaiDonMoi,
                    ghiChu: ghiChuTimeline,
                },
            });

            return prisma.donHang.findUnique({
                where: { id: donHang.id },
                include: layCauHinhIncludeDonHang(),
            });
        });

        return {
            thongBao: 'Đã cập nhật trạng thái thành công.',
            daThayDoi: true,
            duLieu: chuyenDoiDuLieuDonHang(donCapNhat),
        };
    }

    // Khách hàng chủ động kéo trạng thái vận đơn mới nhất từ GHN Sandbox
    async dongBoTrangThaiGhnChoKhach(taiKhoanId: string, donHangId: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const donHang = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
        });
        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng');
        }
        if (donHang.nguoiDungId !== taiKhoan.nguoiDung.id) {
            throw new ForbiddenException('Bạn không có quyền truy cập đơn hàng này');
        }
        if (!donHang.maVanDon) {
            throw new BadRequestException(
                'Đơn hàng chưa được bàn giao sang Giao Hàng Nhanh (chưa có mã vận đơn)',
            );
        }

        const chiTietGhn = await this.ghnService.layChiTietVanDonGhn(
            donHang.maVanDon,
        );
        return this.apDungTrangThaiTuGhn(donHang.maVanDon, chiTietGhn.status);
    }

    // Áp dụng trạng thái GHN cho vận đơn thu hồi đổi/trả (Khách -> Kho SportZone)
    async apDungTrangThaiThuHoiTuGhn(
        yeuCauId: string,
        maVanDonThuHoi: string,
        ghnStatusRaw: string,
    ) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCauId },
        });
        if (!yeuCau) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả');
        }

        const anhXa = this.ghnService.anhXaTrangThaiGhn(ghnStatusRaw);
        const trangThaiCu = (yeuCau.trangThaiThuHoi || '').toLowerCase();

        if (
            yeuCau.trangThai === TrangThaiDoiTra.HOAN_TAT ||
            yeuCau.trangThai === TrangThaiDoiTra.TU_CHOI
        ) {
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
            };
        }

        const thuTu: Record<string, number> = {
            ready_to_pick: 1,
            picking: 2,
            money_collect_picking: 2,
            picked: 3,
            storing: 4,
            transporting: 5,
            sorting: 6,
            delivering: 7,
            money_collect_delivering: 7,
            delivery_fail: 8,
            delivered: 99,
            cancel: 99,
        };
        const bacCu = thuTu[trangThaiCu] ?? 0;
        const bacMoi = thuTu[anhXa.trangThaiGhn] ?? 0;

        if (
            trangThaiCu === anhXa.trangThaiGhn ||
            (bacCu > 0 && bacMoi > 0 && bacMoi < bacCu)
        ) {
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
            };
        }

        let trangThaiYeuCauMoi: TrangThaiDoiTra = yeuCau.trangThai;
        let ghiChuMoi: string | null = yeuCau.ghiChu;

        const bangMoTaThuHoi: Record<string, string> = {
            ready_to_pick: 'Đã tạo vận đơn thu hồi – Chờ bưu tá đến lấy hàng hoàn',
            picking: 'Bưu tá đang đến địa chỉ khách hàng để lấy hàng hoàn',
            money_collect_picking: 'Bưu tá đang liên hệ khách hàng để nhận hàng hoàn',
            picked: 'Bưu tá đã lấy hàng hoàn thành công từ khách hàng',
            storing: 'Hàng hoàn đang lưu tại kho phân loại vận chuyển',
            transporting: 'Hàng hoàn đang được luân chuyển về kho SportZone',
            sorting: 'Hàng hoàn đang phân loại tại bưu cục giao về kho',
            delivering: 'Bưu tá đang giao hàng hoàn về kho SportZone',
            delivery_fail: 'Giao hàng hoàn về kho chưa thành công, hẹn giao lại',
            delivered: 'Hàng hoàn đã về tới kho SportZone – Chờ nhân viên kiểm tra',
            cancel: 'Vận đơn thu hồi đã bị hủy',
        };

        let lichSuHienTai: { trangThai: string; moTa: string; thoiDiem: string }[] = [];
        if (yeuCau.lichSuThuHoi) {
            try {
                const parsed = JSON.parse(yeuCau.lichSuThuHoi);
                if (Array.isArray(parsed)) {
                    lichSuHienTai = parsed;
                }
            } catch {
                lichSuHienTai = [];
            }
        } else if (yeuCau.trangThaiThuHoi) {
            const cuKey = yeuCau.trangThaiThuHoi.toLowerCase();
            lichSuHienTai.push({
                trangThai: cuKey,
                moTa: bangMoTaThuHoi[cuKey] || this.ghnService.anhXaTrangThaiGhn(cuKey).tenTrangThaiGhn,
                thoiDiem: yeuCau.ngayCapNhat.toISOString(),
            });
        }

        lichSuHienTai.push({
            trangThai: anhXa.trangThaiGhn,
            moTa: bangMoTaThuHoi[anhXa.trangThaiGhn] || anhXa.tenTrangThaiGhn,
            thoiDiem: new Date().toISOString(),
        });

        if (
            anhXa.trangThaiGhn === 'delivered' &&
            yeuCau.trangThai === TrangThaiDoiTra.DA_PHE_DUYET
        ) {
            trangThaiYeuCauMoi = TrangThaiDoiTra.DANG_XU_LY;
            ghiChuMoi =
                'Kho SportZone đã nhận hàng hoàn (mã thu hồi ' +
                maVanDonThuHoi +
                '). Nhân viên đang kiểm tra tình trạng sản phẩm.';
        }

        await this.prisma.yeuCauDoiTra.update({
            where: { id: yeuCau.id },
            data: {
                trangThaiThuHoi: anhXa.trangThaiGhn,
                lichSuThuHoi: JSON.stringify(lichSuHienTai),
                trangThai: trangThaiYeuCauMoi,
                ghiChu: ghiChuMoi,
            },
        });

        return {
            thongBao: 'Đã cập nhật trạng thái thành công.',
            daThayDoi: true,
        };
    }
}

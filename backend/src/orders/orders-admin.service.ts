import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
    LoaiBienDongKho,
    PhuongThucThanhToan,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';
import { UpdateOrderStatusDto, UpdatePaymentDto } from './dto/order.dto.js';
import { OrdersService } from './orders.service.js';
import { GhnService } from './ghn.service.js';

const QUY_TAC_CHUYEN_TRANG_THAI_DON: Record<TrangThaiDon, TrangThaiDon[]> = {
    [TrangThaiDon.CHO_XAC_NHAN]: [
        TrangThaiDon.DANG_CHUAN_BI,
        TrangThaiDon.DA_HUY,
    ],
    [TrangThaiDon.DANG_CHUAN_BI]: [
        TrangThaiDon.DANG_VAN_CHUYEN,
        TrangThaiDon.DA_HUY,
    ],
    // Người bán không có quyền bấm Hoàn thành: chỉ khách xác nhận "Đã nhận được hàng" (sau khi GHN giao thành công) hoặc hệ thống tự hoàn tất sau 3 ngày
    [TrangThaiDon.DANG_VAN_CHUYEN]: [
        TrangThaiDon.DA_HUY,
    ],
    [TrangThaiDon.HOAN_THANH]: [],
    [TrangThaiDon.DA_HUY]: [],
};

@Injectable()
export class OrdersAdminService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly ordersService: OrdersService,
        private readonly ghnService: GhnService,
    ) { }

    // 1. Lấy toàn bộ đơn hàng cho trang Admin: GET /orders/admin/all
    async layTatCaDonHangAdmin() {
        await this.ordersService.tuDongHoanTatDonQuaHanChoXacNhan();
        const danhSach = await this.prisma.donHang.findMany({
            include: this.ordersService.layCauHinhIncludeDonHang(),
            orderBy: { ngayTao: 'desc' },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(
                this.ordersService.chuyenDoiDuLieuDonHang(danhSach[i]),
            );
        }
        return ketQua;
    }

    // 2. Admin / Nhân viên cập nhật trạng thái đơn hàng: PATCH /orders/admin/:id/status
    async capNhatTrangThaiDonAdmin(
        taiKhoanNhanVienId: string,
        donHangId: string,
        duLieu: UpdateOrderStatusDto,
    ) {
        const donHang = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
            include: { chiTiet: true, thanhToan: true },
        });

        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng cần cập nhật');
        }

        if (
            donHang.trangThai === TrangThaiDon.HOAN_THANH ||
            donHang.trangThai === TrangThaiDon.DA_HUY
        ) {
            throw new BadRequestException(
                'Đơn hàng đã hoàn thành hoặc đã hủy nên không thể đổi trạng thái tiếp',
            );
        }

        if (duLieu.trangThai === TrangThaiDon.HOAN_THANH) {
            throw new BadRequestException(
                'Người bán không có quyền xác nhận hoàn thành đơn hàng. Đơn hàng sẽ hoàn tất khi khách hàng bấm "Đã nhận được hàng" hoặc tự động sau 3 ngày kể từ khi giao thành công.',
            );
        }

        const trangThaiGhnHienTai = (
            donHang.trangThaiVanChuyen ?? ''
        ).toLowerCase();
        const daGiaoChoBuuTa =
            Boolean(donHang.maVanDon) &&
            ![
                '',
                'ready_to_pick',
                'picking',
                'money_collect_picking',
            ].includes(trangThaiGhnHienTai);

        if (
            donHang.trangThai === TrangThaiDon.DANG_VAN_CHUYEN &&
            trangThaiGhnHienTai === 'delivered'
        ) {
            throw new BadRequestException(
                'Đơn hàng đã được giao thành công và đang chờ khách hàng xác nhận nhận hàng, không thể cập nhật thủ công.',
            );
        }

        if (
            donHang.trangThai === TrangThaiDon.DANG_VAN_CHUYEN &&
            daGiaoChoBuuTa
        ) {
            throw new BadRequestException(
                'Kiện hàng đã bàn giao cho đơn vị vận chuyển nên không thể cập nhật hoặc hủy thủ công.',
            );
        }

        const cacTrangThaiChoPhep =
            QUY_TAC_CHUYEN_TRANG_THAI_DON[donHang.trangThai] ?? [];
        if (cacTrangThaiChoPhep.includes(duLieu.trangThai) === false) {
            throw new BadRequestException(
                'Không thể chuyển trạng thái đơn hàng từ "' +
                donHang.trangThai +
                '" sang "' +
                duLieu.trangThai +
                '" theo quy trình xử lý',
            );
        }

        if (
            duLieu.trangThai === TrangThaiDon.DA_HUY &&
            (!duLieu.ghiChu || duLieu.ghiChu.trim().length < 5)
        ) {
            throw new BadRequestException(
                'Vui lòng nhập lý do hủy đơn (tối thiểu 5 ký tự) để thông báo rõ cho khách hàng.',
            );
        }

        const taiKhoanNv = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanNhanVienId },
            include: { nguoiDung: true },
        });

        const nhanVienId: string | null = taiKhoanNv?.nguoiDung?.id ?? null;
        let ghiChuLuu: string =
            duLieu.ghiChu && duLieu.ghiChu.trim() !== ''
                ? duLieu.ghiChu.trim()
                : 'Cập nhật trạng thái đơn hàng';

        if (duLieu.trangThai === TrangThaiDon.DA_HUY) {
            const daThanhToan =
                donHang.thanhToan !== null &&
                donHang.thanhToan.trangThai ===
                    TrangThaiThanhToan.DA_THANH_TOAN;
            ghiChuLuu =
                'Cửa hàng đã hủy đơn (Lý do: ' +
                duLieu.ghiChu!.trim() +
                ')' +
                (daThanhToan
                    ? ' · Trạng thái thanh toán đã chuyển sang Hoàn tiền.'
                    : '');
        }

        const donCapNhat = await this.prisma.$transaction(async (prisma) => {
            const ketQuaDoi = await prisma.donHang.updateMany({
                where: {
                    id: donHangId,
                    trangThai: donHang.trangThai,
                },
                data: { trangThai: duLieu.trangThai },
            });

            if (ketQuaDoi.count === 0) {
                throw new BadRequestException(
                    'Trạng thái đơn hàng đã bị thay đổi bởi thao tác khác, vui lòng tải lại',
                );
            }

            if (duLieu.trangThai === TrangThaiDon.DA_HUY) {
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
                            donHangId: donHangId,
                            nhanVienId: nhanVienId,
                            ghiChu:
                                'Hoàn tồn kho do nhân viên hủy đơn ' +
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

            if (
                duLieu.trangThai === TrangThaiDon.HOAN_THANH &&
                donHang.thanhToan !== null &&
                donHang.thanhToan.trangThai ===
                TrangThaiThanhToan.CHUA_THANH_TOAN
            ) {
                await prisma.thanhToan.update({
                    where: { id: donHang.thanhToan.id },
                    data: {
                        trangThai: TrangThaiThanhToan.DA_THANH_TOAN,
                        ngayThanhToan:
                            donHang.thanhToan.ngayThanhToan ?? new Date(),
                    },
                });
            }

            await prisma.lichSuTrangThaiDon.create({
                data: {
                    donHangId: donHangId,
                    trangThai: duLieu.trangThai,
                    ghiChu: ghiChuLuu,
                    nhanVienId: nhanVienId,
                },
            });

            return prisma.donHang.findUnique({
                where: { id: donHangId },
                include: this.ordersService.layCauHinhIncludeDonHang(),
            });
        });

        if (duLieu.trangThai === TrangThaiDon.DA_HUY && donHang.maVanDon) {
            await this.ghnService.huyVanDonGhn(donHang.maVanDon);
        }

        return {
            thongBao: 'Đã cập nhật trạng thái đơn hàng thành công',
            duLieu: this.ordersService.chuyenDoiDuLieuDonHang(donCapNhat),
        };
    }

    // 3. Admin / Nhân viên Phê duyệt (Chấp nhận hoặc Từ chối) yêu cầu hủy đơn có điều kiện của khách
    async phanHoiYeuCauHuyDonAdmin(
        taiKhoanNhanVienId: string,
        donHangId: string,
        chapNhan: boolean,
        ghiChuPhanHoi?: string,
    ) {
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

        if (
            donHang.trangThai !== TrangThaiDon.DANG_CHUAN_BI &&
            donHang.trangThai !== TrangThaiDon.DANG_VAN_CHUYEN
        ) {
            throw new BadRequestException(
                'Đơn hàng không ở trạng thái Đang chuẩn bị hoặc Đang vận chuyển để xét duyệt yêu cầu hủy',
            );
        }

        let dangChoDuyetHuy: boolean = false;
        for (let i = 0; i < donHang.lichSu.length; i = i + 1) {
            const ghiChuLs: string = donHang.lichSu[i].ghiChu ?? '';
            if (ghiChuLs.startsWith('[YEU_CAU_HUY]')) {
                dangChoDuyetHuy = true;
            } else if (
                ghiChuLs.startsWith('[TU_CHOI_HUY]') ||
                ghiChuLs.startsWith('[CHAP_NHAN_HUY]')
            ) {
                dangChoDuyetHuy = false;
            }
        }

        if (dangChoDuyetHuy === false) {
            throw new BadRequestException(
                'Đơn hàng này hiện không có yêu cầu xin hủy nào đang chờ xét duyệt',
            );
        }

        const taiKhoanNv = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanNhanVienId },
            include: { nguoiDung: true },
        });

        const nhanVienId: string | null = taiKhoanNv?.nguoiDung?.id ?? null;
        let ghiChuThem: string = '';

        if (ghiChuPhanHoi && ghiChuPhanHoi.trim() !== '') {
            ghiChuThem = ghiChuPhanHoi.trim();
        } else if (chapNhan === true) {
            ghiChuThem =
                'Người bán đồng ý hỗ trợ hủy đơn theo yêu cầu của khách';
        } else {
            ghiChuThem =
                'Kiện hàng đã đóng gói/bàn giao vận chuyển nên không thể hủy';
        }

        if (chapNhan === true) {
            const daThanhToanTruoc: boolean =
                donHang.thanhToan !== null &&
                donHang.thanhToan.trangThai ===
                TrangThaiThanhToan.DA_THANH_TOAN;

            const donDaDuyetHuy = await this.prisma.$transaction(
                async (prisma) => {
                    const ketQuaHuy = await prisma.donHang.updateMany({
                        where: {
                            id: donHangId,
                            trangThai: donHang.trangThai,
                        },
                        data: { trangThai: TrangThaiDon.DA_HUY },
                    });

                    if (ketQuaHuy.count === 0) {
                        throw new BadRequestException(
                            'Đơn hàng đã được xử lý trước đó, không thể chấp nhận hủy lặp lại',
                        );
                    }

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
                                donHangId: donHangId,
                                nhanVienId: nhanVienId,
                                ghiChu:
                                    'Hoàn tồn kho khi chấp nhận yêu cầu hủy đơn ' +
                                    donHang.maDonHang,
                            },
                        });
                    }

                    if (
                        daThanhToanTruoc === true &&
                        donHang.thanhToan !== null
                    ) {
                        await prisma.thanhToan.update({
                            where: { id: donHang.thanhToan.id },
                            data: { trangThai: TrangThaiThanhToan.HOAN_TIEN },
                        });
                    }

                    await prisma.lichSuTrangThaiDon.create({
                        data: {
                            donHangId: donHangId,
                            trangThai: TrangThaiDon.DA_HUY,
                            nhanVienId: nhanVienId,
                            ghiChu:
                                '[CHAP_NHAN_HUY] Người bán đã chấp nhận yêu cầu hủy đơn: ' +
                                ghiChuThem,
                        },
                    });

                    return prisma.donHang.findUnique({
                        where: { id: donHangId },
                        include:
                            this.ordersService.layCauHinhIncludeDonHang(),
                    });
                },
            );

            if (donHang.maVanDon) {
                await this.ghnService.huyVanDonGhn(donHang.maVanDon);
            }

            return {
                thongBao: 'Đã chấp nhận yêu cầu hủy đơn hàng của khách!',
                duLieu: this.ordersService.chuyenDoiDuLieuDonHang(
                    donDaDuyetHuy,
                ),
            };
        }

        await this.prisma.lichSuTrangThaiDon.create({
            data: {
                donHangId: donHangId,
                trangThai: donHang.trangThai,
                nhanVienId: nhanVienId,
                ghiChu:
                    '[TU_CHOI_HUY] Người bán từ chối yêu cầu hủy đơn: ' +
                    ghiChuThem,
            },
        });

        const donTiepTuc = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
            include: this.ordersService.layCauHinhIncludeDonHang(),
        });

        return {
            thongBao:
                'Đã từ chối yêu cầu hủy đơn, đơn hàng tiếp tục quy trình xử lý!',
            duLieu: this.ordersService.chuyenDoiDuLieuDonHang(donTiepTuc),
        };
    }

    // 4. Admin / Nhân viên cập nhật thông tin Thanh toán: PATCH /orders/admin/payments/:paymentId
    async capNhatThanhToanAdmin(paymentId: string, duLieu: UpdatePaymentDto) {
        const thanhToan = await this.prisma.thanhToan.findUnique({
            where: { id: paymentId },
            include: { donHang: true },
        });

        if (thanhToan === null) {
            throw new NotFoundException('Không tìm thấy bản ghi thanh toán');
        }

        if (
            thanhToan.donHang.trangThai === TrangThaiDon.DA_HUY &&
            duLieu.trangThai === TrangThaiThanhToan.DA_THANH_TOAN
        ) {
            throw new BadRequestException(
                'Đơn hàng đã bị hủy nên không thể chuyển sang trạng thái Đã thanh toán',
            );
        }

        let maGiaoDichLuu: string | null = thanhToan.maGiaoDich;
        if (duLieu.maGiaoDich !== undefined) {
            maGiaoDichLuu =
                duLieu.maGiaoDich !== null && duLieu.maGiaoDich.trim() !== ''
                    ? duLieu.maGiaoDich.trim()
                    : null;
        }

        let ngayThanhToanLuu: Date | null = thanhToan.ngayThanhToan;
        if (
            duLieu.trangThai === TrangThaiThanhToan.DA_THANH_TOAN &&
            ngayThanhToanLuu === null
        ) {
            ngayThanhToanLuu = new Date();
        }

        await this.prisma.thanhToan.update({
            where: { id: paymentId },
            data: {
                trangThai: duLieu.trangThai,
                maGiaoDich: maGiaoDichLuu,
                ngayThanhToan: ngayThanhToanLuu,
            },
        });

        const donHangDayDu = await this.prisma.donHang.findUnique({
            where: { id: thanhToan.donHangId },
            include: this.ordersService.layCauHinhIncludeDonHang(),
        });

        return {
            thongBao: 'Đã cập nhật thông tin thanh toán thành công',
            duLieu: this.ordersService.chuyenDoiDuLieuDonHang(donHangDayDu),
        };
    }

    // 5. Admin / Nhân viên tạo vận đơn thật trên GHN Sandbox và bàn giao vận chuyển: POST /orders/admin/:id/ghn-create
    async taoVanDonGhnAdmin(taiKhoanNhanVienId: string, donHangId: string) {
        const donHang = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
            include: {
                thanhToan: true,
                chiTiet: {
                    include: {
                        bienThe: {
                            include: { sanPham: true },
                        },
                    },
                },
            },
        });

        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng');
        }

        if (donHang.maVanDon && donHang.maVanDon.trim() !== '') {
            throw new BadRequestException(
                'Đơn hàng này đã được tạo vận đơn GHN trước đó (Mã: ' +
                donHang.maVanDon +
                ')',
            );
        }

        if (
            donHang.trangThai !== TrangThaiDon.CHO_XAC_NHAN &&
            donHang.trangThai !== TrangThaiDon.DANG_CHUAN_BI
        ) {
            throw new BadRequestException(
                'Chỉ có thể tạo vận đơn GHN cho đơn hàng đang ở trạng thái Chờ xác nhận hoặc Đang chuẩn bị',
            );
        }

        if (!donHang.maQuanGhn || !donHang.maPhuongGhn) {
            throw new BadRequestException(
                'Đơn hàng thiếu mã Quận/Huyện hoặc Phường/Xã chuẩn GHN nên không thể đẩy sang GHN Sandbox',
            );
        }

        let tongKhoiLuongGram = 0;
        const danhSachMonGhn: {
            name: string;
            code: string;
            quantity: number;
            price: number;
        }[] = [];

        for (let i = 0; i < donHang.chiTiet.length; i = i + 1) {
            const ct = donHang.chiTiet[i];
            const khoiLuongSp = this.ordersService.uocTinhKhoiLuongGram(
                ct.bienThe?.sanPham?.loaiSanPham,
            );
            tongKhoiLuongGram = tongKhoiLuongGram + khoiLuongSp * ct.soLuong;
            danhSachMonGhn.push({
                name: ct.bienThe?.sanPham?.ten || 'Sản phẩm thể thao SportZone',
                code: ct.bienThe?.sku || ct.bienTheId,
                quantity: ct.soLuong,
                price: Number(ct.gia),
            });
        }

        const laCodChuaThu =
            donHang.thanhToan !== null &&
            donHang.thanhToan.phuongThuc === PhuongThucThanhToan.COD &&
            donHang.thanhToan.trangThai !== TrangThaiThanhToan.DA_THANH_TOAN;

        const ketQuaGhn = await this.ghnService.taoDonVanChuyenGhn({
            maDonHang: donHang.maDonHang,
            tenNguoiNhan: donHang.tenNguoiNhan,
            soDienThoaiNhan: donHang.soDienThoaiNhan,
            diaChiGiaoHang: donHang.diaChiGiaoHang,
            toDistrictId: donHang.maQuanGhn,
            toWardCode: donHang.maPhuongGhn,
            codAmount: laCodChuaThu ? Number(donHang.thanhTien) : 0,
            insuranceValue: Number(donHang.tongTien),
            weight: tongKhoiLuongGram,
            items: danhSachMonGhn,
        });

        const taiKhoanNv = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanNhanVienId },
            include: { nguoiDung: true },
        });
        const nhanVienId: string | null = taiKhoanNv?.nguoiDung?.id ?? null;

        const donCapNhat = await this.prisma.$transaction(async (prisma) => {
            await prisma.donHang.update({
                where: { id: donHangId },
                data: {
                    donViVanChuyen: 'GHN',
                    maVanDon: ketQuaGhn.maVanDon,
                    trangThaiVanChuyen: ketQuaGhn.trangThaiVanChuyen,
                    trangThai: TrangThaiDon.DANG_VAN_CHUYEN,
                },
            });

            await prisma.lichSuTrangThaiDon.create({
                data: {
                    donHangId: donHangId,
                    trangThai: TrangThaiDon.DANG_VAN_CHUYEN,
                    nhanVienId: nhanVienId,
                    ghiChu:
                        '[GHN] Đã tạo vận đơn GHN thành công (Mã vận đơn: ' +
                        ketQuaGhn.maVanDon +
                        ')',
                },
            });

            return prisma.donHang.findUnique({
                where: { id: donHangId },
                include: this.ordersService.layCauHinhIncludeDonHang(),
            });
        });

        return {
            thongBao:
                'Đã tạo vận đơn GHN thành công! Mã vận đơn: ' +
                ketQuaGhn.maVanDon,
            maVanDon: ketQuaGhn.maVanDon,
            duLieu: this.ordersService.chuyenDoiDuLieuDonHang(donCapNhat),
        };
    }

    // 6. Admin / Nhân viên đồng bộ trạng thái vận đơn mới nhất từ GHN Sandbox (Polling): POST /orders/admin/:id/ghn-sync
    async dongBoTrangThaiGhnAdmin(donHangId: string) {
        const donHang = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
        });
        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng');
        }
        if (!donHang.maVanDon) {
            throw new BadRequestException(
                'Đơn hàng này chưa có mã vận đơn GHN để đồng bộ',
            );
        }

        const chiTietGhn = await this.ghnService.layChiTietVanDonGhn(
            donHang.maVanDon,
        );
        return this.ordersService.apDungTrangThaiTuGhn(
            donHang.maVanDon,
            chiTietGhn.status,
        );
    }
}
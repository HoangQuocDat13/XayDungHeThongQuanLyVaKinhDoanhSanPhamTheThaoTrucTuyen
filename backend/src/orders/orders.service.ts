import {
    BadRequestException,
    ForbiddenException,
    Injectable,
    NotFoundException,
    OnModuleDestroy,
    OnModuleInit,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import {
    LoaiBienDongKho,
    LoaiKhuyenMai,
    LoaiSanPham,
    PhuongThucThanhToan,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';
import { CreateOrderDto } from './dto/order.dto.js';
import { GhnService } from './ghn.service.js';
import { VnpayService } from './vnpay.service.js';
import {
    chuyenDoiDuLieuDonHang,
    layCauHinhIncludeDonHang,
    taoMaDonHang,
    uocTinhKhoiLuongGram,
} from './order-format.helper.js';
import { OrdersLifecycleService } from './orders-lifecycle.service.js';
import { OrdersVnpayService } from './orders-vnpay.service.js';
import { OrdersGhnService } from './orders-ghn.service.js';

@Injectable()
export class OrdersService implements OnModuleInit, OnModuleDestroy {
    private boHenGioTuDongHoanTat: ReturnType<typeof setInterval> | null = null;

    constructor(
        private readonly prisma: PrismaService,
        private readonly ghnService: GhnService,
        private readonly vnpayService: VnpayService,
        private readonly ordersLifecycleService: OrdersLifecycleService,
        private readonly ordersVnpayService: OrdersVnpayService,
        private readonly ordersGhnService: OrdersGhnService,
    ) { }

    onModuleInit() {
        // Kiểm tra định kỳ mỗi 15 phút để tự động hoàn tất các đơn quá hạn 3 ngày chờ khách xác nhận
        void this.tuDongHoanTatDonQuaHanChoXacNhan(true).catch(() => {});
        this.boHenGioTuDongHoanTat = setInterval(() => {
            void this.tuDongHoanTatDonQuaHanChoXacNhan(true).catch(() => {});
        }, 15 * 60 * 1000);
    }

    onModuleDestroy() {
        if (this.boHenGioTuDongHoanTat) {
            clearInterval(this.boHenGioTuDongHoanTat);
            this.boHenGioTuDongHoanTat = null;
        }
    }

    uocTinhKhoiLuongGram(loaiSanPham?: LoaiSanPham | null): number {
        return uocTinhKhoiLuongGram(loaiSanPham);
    }

    taoMaDonHang(): string {
        return taoMaDonHang();
    }

    layCauHinhIncludeDonHang() {
        return layCauHinhIncludeDonHang();
    }

    chuyenDoiDuLieuDonHang(donTho: any) {
        return chuyenDoiDuLieuDonHang(donTho);
    }

    tuDongHoanTatDonQuaHanChoXacNhan(epChayNgay = false): Promise<void> {
        return this.ordersLifecycleService.tuDongHoanTatDonQuaHanChoXacNhan(epChayNgay);
    }

    // 1. Khách hàng Đặt hàng mới: POST /orders
    async taoDonHangMoi(
        taiKhoanId: string,
        duLieu: CreateOrderDto,
        ipKhachHang?: string,
    ) {
        if (
            Array.isArray(duLieu.danhSachSanPham) === false ||
            duLieu.danhSachSanPham.length === 0
        ) {
            throw new BadRequestException(
                'Giỏ hàng đang trống, vui lòng chọn sản phẩm trước khi đặt hàng',
            );
        }

        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const nguoiDungId: string = taiKhoan.nguoiDung.id;
        const thoiDiemHienTai = new Date();

        // Gộp các dòng sản phẩm trùng bienTheId để không vượt kiểm tra tồn kho
        const bangGopBienThe = new Map<string, number>();
        for (let i = 0; i < duLieu.danhSachSanPham.length; i = i + 1) {
            const muc = duLieu.danhSachSanPham[i];
            const idBt: string = muc.bienTheId.trim();
            const slMua: number = Number(muc.soLuong);
            if (!Number.isInteger(slMua) || slMua < 1) {
                throw new BadRequestException('Số lượng đặt mua không hợp lệ');
            }
            const slHienTai: number = bangGopBienThe.get(idBt) ?? 0;
            bangGopBienThe.set(idBt, slHienTai + slMua);
        }

        const danhSachMucMuaDaGop = Array.from(
            bangGopBienThe.entries(),
            ([bienTheId, soLuong]) => ({ bienTheId, soLuong }),
        );

        let tongTienHang: number = 0;
        let tongKhoiLuongGram: number = 0;
        const danhSachChiTietSeLuu: {
            bienTheId: string;
            sanPhamId: string;
            soLuong: number;
            gia: number;
        }[] = [];

        for (let i = 0; i < danhSachMucMuaDaGop.length; i = i + 1) {
            const mucMua = danhSachMucMuaDaGop[i];

            const bienThe = await this.prisma.bienTheSanPham.findUnique({
                where: { id: mucMua.bienTheId },
                include: {
                    sanPham: {
                        include: {
                            khuyenMai: {
                                include: { khuyenMai: true },
                            },
                        },
                    },
                },
            });

            if (bienThe === null) {
                throw new NotFoundException(
                    'Một sản phẩm trong giỏ hàng không còn tồn tại',
                );
            }

            if (bienThe.sanPham.anHien === false) {
                throw new BadRequestException(
                    'Sản phẩm "' +
                    bienThe.sanPham.ten +
                    '" hiện đang tạm ngưng kinh doanh',
                );
            }

            if (bienThe.soLuongTon < mucMua.soLuong) {
                throw new BadRequestException(
                    'Sản phẩm "' +
                    bienThe.sanPham.ten +
                    '" (Màu ' +
                    bienThe.mauSac +
                    ', Cỡ ' +
                    bienThe.kichCo +
                    ') chỉ còn ' +
                    bienThe.soLuongTon +
                    ' sản phẩm trong kho',
                );
            }

            const giaGocBienThe: number = Number(bienThe.gia);
            let giaThucTe: number = giaGocBienThe;

            // Chỉ tự động giảm giá đối với các chương trình KHÔNG có mã giảm giá (maGiamGia === null)
            const dsKhuyenMaiSp = bienThe.sanPham.khuyenMai;
            if (Array.isArray(dsKhuyenMaiSp)) {
                for (let j = 0; j < dsKhuyenMaiSp.length; j = j + 1) {
                    const km = dsKhuyenMaiSp[j].khuyenMai;
                    const laGiamTuDong: boolean =
                        km !== null &&
                        km !== undefined &&
                        (km.maGiamGia === null ||
                            km.maGiamGia === undefined ||
                            String(km.maGiamGia).trim() === '');

                    if (
                        laGiamTuDong &&
                        km.kichHoat === true &&
                        new Date(km.thoiGianBatDau) <= thoiDiemHienTai &&
                        new Date(km.thoiGianKetThuc) >= thoiDiemHienTai
                    ) {
                        const mucGiam: number = Number(km.giaTri);
                        let giaTam: number = giaGocBienThe;
                        if (km.loai === LoaiKhuyenMai.PHAN_TRAM) {
                            giaTam = Math.round(
                                giaGocBienThe * (1 - mucGiam / 100),
                            );
                        } else {
                            giaTam = giaGocBienThe - mucGiam;
                        }
                        if (giaTam < 0) {
                            giaTam = 0;
                        }
                        if (giaTam < giaThucTe) {
                            giaThucTe = giaTam;
                        }
                    }
                }
            }

            tongTienHang = tongTienHang + giaThucTe * mucMua.soLuong;
            tongKhoiLuongGram =
                tongKhoiLuongGram +
                uocTinhKhoiLuongGram(bienThe.sanPham.loaiSanPham) *
                    mucMua.soLuong;
            danhSachChiTietSeLuu.push({
                bienTheId: bienThe.id,
                sanPhamId: bienThe.sanPhamId,
                soLuong: mucMua.soLuong,
                gia: giaThucTe,
            });
        }

        let idKhuyenMaiApDung: string | null = null;
        let soTienGiamMa: number = 0;

        if (duLieu.maGiamGia !== undefined && duLieu.maGiamGia !== null) {
            const maSach: string = duLieu.maGiamGia.trim().toUpperCase();
            if (maSach !== '') {
                const kmMa = await this.prisma.khuyenMai.findUnique({
                    where: { maGiamGia: maSach },
                    include: { sanPham: true },
                });

                if (kmMa === null) {
                    throw new NotFoundException(
                        'Mã giảm giá "' + maSach + '" không tồn tại',
                    );
                }
                if (kmMa.kichHoat === false) {
                    throw new BadRequestException(
                        'Mã giảm giá "' + maSach + '" hiện đang tạm ngưng hoạt động',
                    );
                }
                if (new Date(kmMa.thoiGianBatDau) > thoiDiemHienTai) {
                    throw new BadRequestException(
                        'Chương trình khuyến mãi "' + maSach + '" chưa đến ngày bắt đầu',
                    );
                }
                if (new Date(kmMa.thoiGianKetThuc) < thoiDiemHienTai) {
                    throw new BadRequestException(
                        'Mã giảm giá "' + maSach + '" đã hết hạn sử dụng',
                    );
                }

                if (kmMa.soLuotToiDa !== null && kmMa.soLuotToiDa > 0) {
                    const soDonDaDungMa = await this.prisma.donHang.count({
                        where: {
                            khuyenMaiId: kmMa.id,
                            trangThai: { not: TrangThaiDon.DA_HUY },
                        },
                    });
                    if (soDonDaDungMa >= kmMa.soLuotToiDa) {
                        throw new BadRequestException(
                            'Mã giảm giá "' + maSach + '" đã hết lượt sử dụng',
                        );
                    }
                }

                if (
                    kmMa.giaTriDonToiThieu !== null &&
                    Number(kmMa.giaTriDonToiThieu) > 0 &&
                    tongTienHang < Number(kmMa.giaTriDonToiThieu)
                ) {
                    throw new BadRequestException(
                        'Đơn hàng chưa đạt giá trị tối thiểu (' +
                        Number(kmMa.giaTriDonToiThieu).toLocaleString('vi-VN') +
                        'đ) để áp dụng mã "' +
                        maSach +
                        '"',
                    );
                }

                let tamTinhApDungMa: number = tongTienHang;
                if (Array.isArray(kmMa.sanPham) && kmMa.sanPham.length > 0) {
                    const tapSpHopLe = new Set<string>(
                        kmMa.sanPham.map((s) => s.sanPhamId),
                    );
                    let tongTienSpHopLe: number = 0;
                    for (let i = 0; i < danhSachChiTietSeLuu.length; i = i + 1) {
                        const ct = danhSachChiTietSeLuu[i];
                        if (tapSpHopLe.has(ct.sanPhamId)) {
                            tongTienSpHopLe =
                                tongTienSpHopLe + ct.gia * ct.soLuong;
                        }
                    }
                    if (tongTienSpHopLe <= 0) {
                        throw new BadRequestException(
                            'Mã giảm giá "' +
                            maSach +
                            '" không áp dụng cho các sản phẩm trong đơn hàng của bạn',
                        );
                    }
                    tamTinhApDungMa = tongTienSpHopLe;
                }

                idKhuyenMaiApDung = kmMa.id;
                const giaTriMa: number = Number(kmMa.giaTri);
                if (kmMa.loai === LoaiKhuyenMai.PHAN_TRAM) {
                    soTienGiamMa = Math.round(
                        (tamTinhApDungMa * giaTriMa) / 100,
                    );
                    if (kmMa.giamToiDa !== null && Number(kmMa.giamToiDa) > 0) {
                        soTienGiamMa = Math.min(
                            soTienGiamMa,
                            Number(kmMa.giamToiDa),
                        );
                    }
                } else {
                    soTienGiamMa = giaTriMa;
                }
                if (soTienGiamMa > tamTinhApDungMa) {
                    soTienGiamMa = tamTinhApDungMa;
                }
            }
        }

        const ketQuaShip = await this.ghnService.tinhPhiVanChuyenGhn({
            toDistrictId: duLieu.maQuanGhn,
            toWardCode: duLieu.maPhuongGhn,
            weight: tongKhoiLuongGram,
            insuranceValue: tongTienHang,
        });
        const phiVanChuyen: number = ketQuaShip.phiVanChuyen;

        let thanhTienCuoi: number = tongTienHang + phiVanChuyen - soTienGiamMa;
        if (thanhTienCuoi < 0) {
            thanhTienCuoi = 0;
        }

        let maDonHangMoi: string = taoMaDonHang();
        for (let thu = 0; thu < 5; thu = thu + 1) {
            const trungMaDon = await this.prisma.donHang.findUnique({
                where: { maDonHang: maDonHangMoi },
            });
            if (trungMaDon === null) {
                break;
            }
            maDonHangMoi = taoMaDonHang();
        }

        let ghiChuKhoiTao: string =
            'Đặt hàng thành công · Đơn vị vận chuyển: ' +
            ketQuaShip.moTaDichVu;
        if (duLieu.ghiChu && duLieu.ghiChu.trim() !== '') {
            ghiChuKhoiTao =
                ghiChuKhoiTao + ' · Ghi chú khách: ' + duLieu.ghiChu.trim();
        }

        const donHangVuaTao = await this.prisma.$transaction(async (prisma) => {
            const donMoi = await prisma.donHang.create({
                data: {
                    maDonHang: maDonHangMoi,
                    nguoiDungId: nguoiDungId,
                    khuyenMaiId: idKhuyenMaiApDung,
                    tenNguoiNhan: duLieu.tenNguoiNhan.trim(),
                    soDienThoaiNhan: duLieu.soDienThoaiNhan.trim(),
                    diaChiGiaoHang: duLieu.diaChiGiaoHang.trim(),
                    maQuanGhn: duLieu.maQuanGhn,
                    maPhuongGhn: duLieu.maPhuongGhn.trim(),
                    donViVanChuyen: 'GHN',
                    tongTien: tongTienHang,
                    giamGia: soTienGiamMa,
                    phiVanChuyen: phiVanChuyen,
                    thanhTien: thanhTienCuoi,
                    trangThai: TrangThaiDon.CHO_XAC_NHAN,
                },
            });

            for (let i = 0; i < danhSachChiTietSeLuu.length; i = i + 1) {
                const item = danhSachChiTietSeLuu[i];

                // Trừ tồn kho nguyên tử có kiểm tra điều kiện soLuongTon >= soLuong ngay trong transaction
                const ketQuaTruKho = await prisma.bienTheSanPham.updateMany({
                    where: {
                        id: item.bienTheId,
                        soLuongTon: { gte: item.soLuong },
                    },
                    data: {
                        soLuongTon: { decrement: item.soLuong },
                    },
                });

                if (ketQuaTruKho.count === 0) {
                    throw new BadRequestException(
                        'Một sản phẩm trong đơn vừa hết hàng hoặc không đủ số lượng tồn kho, vui lòng kiểm tra lại giỏ hàng',
                    );
                }

                await prisma.chiTietDonHang.create({
                    data: {
                        donHangId: donMoi.id,
                        bienTheId: item.bienTheId,
                        soLuong: item.soLuong,
                        gia: item.gia,
                    },
                });

                const btSauTru = await prisma.bienTheSanPham.findUnique({
                    where: { id: item.bienTheId },
                });

                await prisma.lichSuTonKho.create({
                    data: {
                        bienTheId: item.bienTheId,
                        loai: LoaiBienDongKho.XUAT_BAN,
                        soLuongThayDoi: -item.soLuong,
                        tonSauKhiDoi: btSauTru?.soLuongTon ?? 0,
                        donHangId: donMoi.id,
                        ghiChu: 'Xuất bán cho đơn hàng ' + maDonHangMoi,
                    },
                });
            }

            // Xóa các biến thể vừa đặt mua khỏi bảng gio_hang của khách hàng
            await prisma.gioHang.deleteMany({
                where: {
                    nguoiDungId: nguoiDungId,
                    bienTheId: {
                        in: danhSachChiTietSeLuu.map((i) => i.bienTheId),
                    },
                },
            });

            await prisma.lichSuTrangThaiDon.create({
                data: {
                    donHangId: donMoi.id,
                    trangThai: TrangThaiDon.CHO_XAC_NHAN,
                    ghiChu: ghiChuKhoiTao,
                },
            });

            await prisma.thanhToan.create({
                data: {
                    donHangId: donMoi.id,
                    soTien: thanhTienCuoi,
                    phuongThuc: duLieu.phuongThucThanhToan,
                    trangThai: TrangThaiThanhToan.CHUA_THANH_TOAN,
                },
            });

            return prisma.donHang.findUnique({
                where: { id: donMoi.id },
                include: layCauHinhIncludeDonHang(),
            });
        });

        let paymentUrl: string | null = null;
        if (duLieu.phuongThucThanhToan === PhuongThucThanhToan.TRUYEN_TUYEN) {
            const ketQuaVnpay = this.vnpayService.taoUrlThanhToanVnpay({
                maDonHang: maDonHangMoi,
                soTien: thanhTienCuoi,
                ipKhachHang,
            });
            paymentUrl = ketQuaVnpay.paymentUrl;
        }

        return {
            thongBao:
                duLieu.phuongThucThanhToan === PhuongThucThanhToan.TRUYEN_TUYEN
                    ? 'Đặt hàng thành công! Đang chuyển sang cổng thanh toán VNPay...'
                    : 'Đặt hàng thành công!',
            duLieu: chuyenDoiDuLieuDonHang(donHangVuaTao),
            paymentUrl,
        };
    }

    // 2. Lấy danh sách đơn hàng của Khách hàng đang đăng nhập: GET /orders/my-orders
    async layDanhSachDonCuaKhach(taiKhoanId: string) {
        await this.tuDongHoanTatDonQuaHanChoXacNhan();
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const danhSach = await this.prisma.donHang.findMany({
            where: { nguoiDungId: taiKhoan.nguoiDung.id },
            include: layCauHinhIncludeDonHang(),
            orderBy: { ngayTao: 'desc' },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(chuyenDoiDuLieuDonHang(danhSach[i]));
        }
        return ketQua;
    }

    // 3. Xem chi tiết 1 đơn hàng: GET /orders/:id
    async layChiTietDonHang(
        taiKhoanId: string,
        vaiTro: string,
        donHangId: string,
    ) {
        await this.tuDongHoanTatDonQuaHanChoXacNhan();
        const donHang = await this.prisma.donHang.findUnique({
            where: { id: donHangId },
            include: layCauHinhIncludeDonHang(),
        });

        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng này');
        }

        if (vaiTro === 'KHACH_HANG') {
            const taiKhoan = await this.prisma.taiKhoan.findUnique({
                where: { id: taiKhoanId },
                include: { nguoiDung: true },
            });

            if (
                taiKhoan === null ||
                taiKhoan.nguoiDung === null ||
                donHang.nguoiDungId !== taiKhoan.nguoiDung.id
            ) {
                throw new ForbiddenException(
                    'Bạn không có quyền xem đơn hàng của người khác',
                );
            }
        }

        return chuyenDoiDuLieuDonHang(donHang);
    }

    // 4-5. Ủy quyền vòng đời đơn hàng (Hủy đơn, Xác nhận nhận hàng) sang OrdersLifecycleService
    huyDonHangBoiKhach(taiKhoanId: string, donHangId: string, lyDo?: string) {
        return this.ordersLifecycleService.huyDonHangBoiKhach(
            taiKhoanId,
            donHangId,
            lyDo,
        );
    }

    xacNhanDaNhanHangBoiKhach(taiKhoanId: string, donHangId: string) {
        return this.ordersLifecycleService.xacNhanDaNhanHangBoiKhach(
            taiKhoanId,
            donHangId,
        );
    }

    // 6-8. Ủy quyền thanh toán VNPay sang OrdersVnpayService
    taoLinkThanhToanVnpayChoDon(
        taiKhoanId: string,
        donHangId: string,
        ipKhachHang?: string,
    ) {
        return this.ordersVnpayService.taoLinkThanhToanVnpayChoDon(
            taiKhoanId,
            donHangId,
            ipKhachHang,
        );
    }

    xuLyKetQuaVnpay(queryParams: Record<string, any>, laIpn: boolean = false) {
        return this.ordersVnpayService.xuLyKetQuaVnpay(queryParams, laIpn);
    }

    // 9-11. Ủy quyền đồng bộ & Webhook GHN sang OrdersGhnService
    apDungTrangThaiTuGhn(
        maVanDon: string,
        ghnStatusRaw: string,
        lyDoThem?: string,
    ) {
        return this.ordersGhnService.apDungTrangThaiTuGhn(
            maVanDon,
            ghnStatusRaw,
            lyDoThem,
        );
    }

    dongBoTrangThaiGhnChoKhach(taiKhoanId: string, donHangId: string) {
        return this.ordersGhnService.dongBoTrangThaiGhnChoKhach(
            taiKhoanId,
            donHangId,
        );
    }

    apDungTrangThaiThuHoiTuGhn(
        yeuCauId: string,
        maVanDonThuHoi: string,
        ghnStatusRaw: string,
    ) {
        return this.ordersGhnService.apDungTrangThaiThuHoiTuGhn(
            yeuCauId,
            maVanDonThuHoi,
            ghnStatusRaw,
        );
    }
}

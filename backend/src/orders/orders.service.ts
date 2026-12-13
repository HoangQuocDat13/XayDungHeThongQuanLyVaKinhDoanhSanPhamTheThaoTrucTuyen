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
    TrangThaiDoiTra,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';
import { CreateOrderDto } from './dto/order.dto.js';
import { GhnService } from './ghn.service.js';
import { VnpayService } from './vnpay.service.js';

const SO_NGAY_CHO_XAC_NHAN_NHAN_HANG = 3;

@Injectable()
export class OrdersService implements OnModuleInit, OnModuleDestroy {
    private boHenGioTuDongHoanTat: ReturnType<typeof setInterval> | null = null;
    private lanKiemTraTuDongCuoi = 0;

    constructor(
        private readonly prisma: PrismaService,
        private readonly ghnService: GhnService,
        private readonly vnpayService: VnpayService,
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

    uocTinhKhoiLuongGram(loaiSanPham?: LoaiSanPham | null): number {
        if (loaiSanPham === LoaiSanPham.GIAY) return 800;
        if (loaiSanPham === LoaiSanPham.DUNG_CU) return 500;
        if (loaiSanPham === LoaiSanPham.QUAN_AO) return 300;
        return 200;
    }

    taoMaDonHang(): string {
        const ngayHienTai = new Date();
        const nam: string = String(ngayHienTai.getFullYear());
        const thang: string = String(ngayHienTai.getMonth() + 1).padStart(2, '0');
        const ngay: string = String(ngayHienTai.getDate()).padStart(2, '0');
        const soNgauNhien: string = String(Math.floor(1000 + Math.random() * 9000));
        return 'DH' + nam + thang + ngay + '-' + soNgauNhien;
    }

    layCauHinhIncludeDonHang() {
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

    // Chuẩn hóa dữ liệu đơn hàng bằng Spread Operator (...) để không phải khai báo lại các cột
    chuyenDoiDuLieuDonHang(donTho: any) {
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
                this.uocTinhKhoiLuongGram(bienThe.sanPham.loaiSanPham) *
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

        let maDonHangMoi: string = this.taoMaDonHang();
        for (let thu = 0; thu < 5; thu = thu + 1) {
            const trungMaDon = await this.prisma.donHang.findUnique({
                where: { maDonHang: maDonHangMoi },
            });
            if (trungMaDon === null) {
                break;
            }
            maDonHangMoi = this.taoMaDonHang();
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
                include: this.layCauHinhIncludeDonHang(),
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
            duLieu: this.chuyenDoiDuLieuDonHang(donHangVuaTao),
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
            include: this.layCauHinhIncludeDonHang(),
            orderBy: { ngayTao: 'desc' },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(this.chuyenDoiDuLieuDonHang(danhSach[i]));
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
            include: this.layCauHinhIncludeDonHang(),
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

        return this.chuyenDoiDuLieuDonHang(donHang);
    }

    // 4. Khách hàng Hủy đơn ngay (CHO_XAC_NHAN) hoặc Gửi yêu cầu hủy có điều kiện (DANG_CHUAN_BI / DANG_VAN_CHUYEN)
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
                    include: this.layCauHinhIncludeDonHang(),
                });
            });

            return {
                thongBao: daThanhToanTruoc
                    ? 'Đã hủy đơn hàng thành công! Số tiền đã thanh toán được chuyển sang trạng thái Hoàn tiền.'
                    : 'Đã hủy đơn hàng ngay thành công!',
                duLieu: this.chuyenDoiDuLieuDonHang(donDaHuy),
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
            include: this.layCauHinhIncludeDonHang(),
        });

        return {
            thongBao:
                'Đã gửi yêu cầu hủy đơn hàng! Vì đơn đang trong quá trình xử lý/vận chuyển nên cần chờ người bán chấp nhận.',
            duLieu: this.chuyenDoiDuLieuDonHang(donSauYeuCau),
        };
    }

    // 5. Khách hàng bấm "Đã nhận được hàng" (Khi đơn đang ở DANG_VAN_CHUYEN)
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
                include: this.layCauHinhIncludeDonHang(),
            });
        });

        return {
            thongBao: 'Đã xác nhận nhận hàng thành công.',
            duLieu: this.chuyenDoiDuLieuDonHang(donHoanThanh),
        };
    }

    // 6. Tạo link thanh toán (hoặc thanh toán lại) qua cổng VNPay Sandbox cho đơn hàng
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

    // 8. Xác thực chữ ký VNPay (ReturnURL & IPN) và tự động cập nhật trạng thái thanh toán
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
                include: this.layCauHinhIncludeDonHang(),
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
                donHang: this.chuyenDoiDuLieuDonHang(donDayDu),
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
                    include: this.layCauHinhIncludeDonHang(),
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
                donHang: this.chuyenDoiDuLieuDonHang(donCapNhat),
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
            include: this.layCauHinhIncludeDonHang(),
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
            donHang: this.chuyenDoiDuLieuDonHang(donHienTai),
        };
    }

    // 9. Áp dụng trạng thái vận chuyển nhận được từ GHN (dùng chung cho cả GHN Webhook & Polling Sync)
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
                include: this.layCauHinhIncludeDonHang(),
            });
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
                duLieu: this.chuyenDoiDuLieuDonHang(donHienTai),
            };
        }

        // Bảng thứ tự tiến trình GHN để tuyệt đối không cho trạng thái cũ ghi đè ngược lùi trạng thái mới hơn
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
                include: this.layCauHinhIncludeDonHang(),
            });
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
                duLieu: this.chuyenDoiDuLieuDonHang(donHienTai),
            };
        }

        // Nếu trạng thái chi tiết từ GHN không đổi và không có lý do mới thì trả về luôn tránh ghi lặp lịch sử
        if (trangThaiGhnCu === anhXa.trangThaiGhn && !lyDoThem) {
            const donHienTai = await this.prisma.donHang.findUnique({
                where: { id: donHang.id },
                include: this.layCauHinhIncludeDonHang(),
            });
            return {
                thongBao: 'Đã cập nhật trạng thái thành công.',
                daThayDoi: false,
                duLieu: this.chuyenDoiDuLieuDonHang(donHienTai),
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

            // Nếu GHN báo giao thành công (delivered) -> Tự động chốt thanh toán COD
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

            // Nếu GHN báo hủy hoặc đã hoàn hàng về kho (cancel / returned) -> Tự động cộng lại tồn kho & hoàn tiền nếu đã trả trước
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
                include: this.layCauHinhIncludeDonHang(),
            });
        });

        return {
            thongBao: 'Đã cập nhật trạng thái thành công.',
            daThayDoi: true,
            duLieu: this.chuyenDoiDuLieuDonHang(donCapNhat),
        };
    }

    // 10. Khách hàng chủ động kéo trạng thái vận đơn mới nhất từ GHN Sandbox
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

    // 11. Áp dụng trạng thái GHN cho vận đơn thu hồi đổi/trả (Khách -> Kho SportZone)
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

        // Khi GHN giao hàng hoàn thành công về tới kho SportZone (delivered) -> tự chuyển sang Đang xử lý chờ nhân viên kiểm hàng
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
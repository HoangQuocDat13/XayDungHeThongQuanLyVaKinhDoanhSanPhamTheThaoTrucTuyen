import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { LoaiKhuyenMai, TrangThaiDon } from '@prisma/client';
import { CheckCouponDto, SavePromotionDto } from './dto/promotion.dto.js';

@Injectable()
export class PromotionsService {
    constructor(private readonly prisma: PrismaService) { }

    // Hàm chuẩn hóa dữ liệu khuyến mãi trả về cho Frontend
    chuyenDoiDuLieuKhuyenMai(kmTho: any) {
        const danhSachSanPhamIds: string[] = [];
        if (Array.isArray(kmTho.sanPham)) {
            for (let i = 0; i < kmTho.sanPham.length; i = i + 1) {
                danhSachSanPhamIds.push(kmTho.sanPham[i].sanPhamId);
            }
        }

        let soDonSuDung: number = 0;
        if (kmTho._count !== undefined && kmTho._count.donHang !== undefined) {
            soDonSuDung = kmTho._count.donHang;
        }

        return {
            id: kmTho.id,
            ten: kmTho.ten,
            maGiamGia: kmTho.maGiamGia,
            loai: kmTho.loai,
            giaTri: Number(kmTho.giaTri),
            giaTriDonToiThieu:
                kmTho.giaTriDonToiThieu !== null && kmTho.giaTriDonToiThieu !== undefined
                    ? Number(kmTho.giaTriDonToiThieu)
                    : null,
            giamToiDa:
                kmTho.giamToiDa !== null && kmTho.giamToiDa !== undefined
                    ? Number(kmTho.giamToiDa)
                    : null,
            soLuotToiDa:
                kmTho.soLuotToiDa !== null && kmTho.soLuotToiDa !== undefined
                    ? Number(kmTho.soLuotToiDa)
                    : null,
            thoiGianBatDau: kmTho.thoiGianBatDau,
            thoiGianKetThuc: kmTho.thoiGianKetThuc,
            kichHoat: kmTho.kichHoat,
            sanPhamIds: danhSachSanPhamIds,
            soSanPhamApDung: danhSachSanPhamIds.length,
            soDonSuDung: soDonSuDung,
        };
    }

    // 1. Lấy danh sách toàn bộ chương trình khuyến mãi cho trang Admin
    async layDanhSachKhuyenMaiAdmin() {
        const danhSach = await this.prisma.khuyenMai.findMany({
            include: {
                sanPham: true,
                _count: {
                    select: {
                        donHang: true,
                    },
                },
            },
            orderBy: {
                thoiGianBatDau: 'desc',
            },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(this.chuyenDoiDuLieuKhuyenMai(danhSach[i]));
        }
        return ketQua;
    }

    // 2. Tạo chương trình khuyến mãi mới
    async taoKhuyenMaiMoi(duLieu: SavePromotionDto) {
        const tenDaCat: string = duLieu.ten.trim();
        if (tenDaCat === '') {
            throw new BadRequestException('Tên chương trình không được để trống');
        }

        let maGiamGiaLuu: string | null = null;
        if (duLieu.maGiamGia !== undefined && duLieu.maGiamGia !== null) {
            const maTam: string = duLieu.maGiamGia.trim().toUpperCase();
            if (maTam !== '') {
                maGiamGiaLuu = maTam;
            }
        }

        // Kiểm tra trùng mã giảm giá (nếu có nhập mã)
        if (maGiamGiaLuu !== null) {
            const trungMa = await this.prisma.khuyenMai.findUnique({
                where: {
                    maGiamGia: maGiamGiaLuu,
                },
            });
            if (trungMa !== null) {
                throw new ConflictException(
                    'Mã giảm giá "' + maGiamGiaLuu + '" đã tồn tại trong hệ thống',
                );
            }
        }

        const giaTriSo: number = Number(duLieu.giaTri);
        if (duLieu.loai === LoaiKhuyenMai.PHAN_TRAM && giaTriSo > 90) {
            throw new BadRequestException(
                'Mức giảm theo phần trăm không được vượt quá 90%',
            );
        }

        const ngayBatDau = new Date(duLieu.thoiGianBatDau);
        const ngayKetThuc = new Date(duLieu.thoiGianKetThuc);
        if (ngayKetThuc < ngayBatDau) {
            throw new BadRequestException(
                'Thời gian kết thúc phải sau hoặc bằng thời gian bắt đầu',
            );
        }

        let trangThaiKichHoat: boolean = true;
        if (duLieu.kichHoat !== undefined) {
            trangThaiKichHoat = duLieu.kichHoat;
        }

        const danhSachIdSanPham: string[] = [];
        if (Array.isArray(duLieu.sanPhamIds)) {
            for (let i = 0; i < duLieu.sanPhamIds.length; i = i + 1) {
                const spId = duLieu.sanPhamIds[i];
                if (danhSachIdSanPham.includes(spId) === false) {
                    danhSachIdSanPham.push(spId);
                }
            }
        }

        const khuyenMaiMoi = await this.prisma.$transaction(async (prisma) => {
            const kmTao = await prisma.khuyenMai.create({
                data: {
                    ten: tenDaCat,
                    maGiamGia: maGiamGiaLuu,
                    loai: duLieu.loai,
                    giaTri: giaTriSo,
                    giaTriDonToiThieu:
                        duLieu.giaTriDonToiThieu !== undefined &&
                        duLieu.giaTriDonToiThieu !== null &&
                        Number(duLieu.giaTriDonToiThieu) > 0
                            ? Number(duLieu.giaTriDonToiThieu)
                            : null,
                    giamToiDa:
                        duLieu.giamToiDa !== undefined &&
                        duLieu.giamToiDa !== null &&
                        Number(duLieu.giamToiDa) > 0
                            ? Number(duLieu.giamToiDa)
                            : null,
                    soLuotToiDa:
                        duLieu.soLuotToiDa !== undefined &&
                        duLieu.soLuotToiDa !== null &&
                        Number(duLieu.soLuotToiDa) > 0
                            ? Number(duLieu.soLuotToiDa)
                            : null,
                    thoiGianBatDau: ngayBatDau,
                    thoiGianKetThuc: ngayKetThuc,
                    kichHoat: trangThaiKichHoat,
                },
            });

            // Lưu các sản phẩm được chọn vào bảng trung gian khuyen_mai_san_pham
            for (let i = 0; i < danhSachIdSanPham.length; i = i + 1) {
                await prisma.khuyenMaiSanPham.create({
                    data: {
                        khuyenMaiId: kmTao.id,
                        sanPhamId: danhSachIdSanPham[i],
                    },
                });
            }

            const kmDayDu = await prisma.khuyenMai.findUnique({
                where: {
                    id: kmTao.id,
                },
                include: {
                    sanPham: true,
                    _count: {
                        select: {
                            donHang: true,
                        },
                    },
                },
            });

            return kmDayDu;
        });

        return {
            thongBao: 'Đã tạo chương trình khuyến mãi mới thành công',
            duLieu: this.chuyenDoiDuLieuKhuyenMai(khuyenMaiMoi),
        };
    }

    // 3. Cập nhật chương trình khuyến mãi
    async capNhatKhuyenMai(id: string, duLieu: SavePromotionDto) {
        const kmHienTai = await this.prisma.khuyenMai.findUnique({
            where: {
                id: id,
            },
        });
        if (kmHienTai === null) {
            throw new NotFoundException('Không tìm thấy chương trình khuyến mãi');
        }

        const tenDaCat: string = duLieu.ten.trim();

        let maGiamGiaLuu: string | null = null;
        if (duLieu.maGiamGia !== undefined && duLieu.maGiamGia !== null) {
            const maTam: string = duLieu.maGiamGia.trim().toUpperCase();
            if (maTam !== '') {
                maGiamGiaLuu = maTam;
            }
        }

        if (maGiamGiaLuu !== null) {
            const trungMa = await this.prisma.khuyenMai.findFirst({
                where: {
                    maGiamGia: maGiamGiaLuu,
                    NOT: {
                        id: id,
                    },
                },
            });
            if (trungMa !== null) {
                throw new ConflictException(
                    'Mã giảm giá "' + maGiamGiaLuu + '" đã được sử dụng ở chương trình khác',
                );
            }
        }

        const giaTriSo: number = Number(duLieu.giaTri);
        if (duLieu.loai === LoaiKhuyenMai.PHAN_TRAM && giaTriSo > 90) {
            throw new BadRequestException(
                'Mức giảm theo phần trăm không được vượt quá 90%',
            );
        }

        const ngayBatDau = new Date(duLieu.thoiGianBatDau);
        const ngayKetThuc = new Date(duLieu.thoiGianKetThuc);
        if (ngayKetThuc < ngayBatDau) {
            throw new BadRequestException(
                'Thời gian kết thúc phải sau hoặc bằng thời gian bắt đầu',
            );
        }

        let trangThaiKichHoat: boolean = kmHienTai.kichHoat;
        if (duLieu.kichHoat !== undefined) {
            trangThaiKichHoat = duLieu.kichHoat;
        }

        const danhSachIdSanPham: string[] = [];
        if (Array.isArray(duLieu.sanPhamIds)) {
            for (let i = 0; i < duLieu.sanPhamIds.length; i = i + 1) {
                const spId = duLieu.sanPhamIds[i];
                if (danhSachIdSanPham.includes(spId) === false) {
                    danhSachIdSanPham.push(spId);
                }
            }
        }

        const kmDaCapNhat = await this.prisma.$transaction(async (prisma) => {
            await prisma.khuyenMai.update({
                where: {
                    id: id,
                },
                data: {
                    ten: tenDaCat,
                    maGiamGia: maGiamGiaLuu,
                    loai: duLieu.loai,
                    giaTri: giaTriSo,
                    giaTriDonToiThieu:
                        duLieu.giaTriDonToiThieu !== undefined &&
                        duLieu.giaTriDonToiThieu !== null &&
                        Number(duLieu.giaTriDonToiThieu) > 0
                            ? Number(duLieu.giaTriDonToiThieu)
                            : null,
                    giamToiDa:
                        duLieu.giamToiDa !== undefined &&
                        duLieu.giamToiDa !== null &&
                        Number(duLieu.giamToiDa) > 0
                            ? Number(duLieu.giamToiDa)
                            : null,
                    soLuotToiDa:
                        duLieu.soLuotToiDa !== undefined &&
                        duLieu.soLuotToiDa !== null &&
                        Number(duLieu.soLuotToiDa) > 0
                            ? Number(duLieu.soLuotToiDa)
                            : null,
                    thoiGianBatDau: ngayBatDau,
                    thoiGianKetThuc: ngayKetThuc,
                    kichHoat: trangThaiKichHoat,
                },
            });

            // Xóa các liên kết sản phẩm cũ và tạo lại liên kết mới
            await prisma.khuyenMaiSanPham.deleteMany({
                where: {
                    khuyenMaiId: id,
                },
            });

            for (let i = 0; i < danhSachIdSanPham.length; i = i + 1) {
                await prisma.khuyenMaiSanPham.create({
                    data: {
                        khuyenMaiId: id,
                        sanPhamId: danhSachIdSanPham[i],
                    },
                });
            }

            const kmDayDu = await prisma.khuyenMai.findUnique({
                where: {
                    id: id,
                },
                include: {
                    sanPham: true,
                    _count: {
                        select: {
                            donHang: true,
                        },
                    },
                },
            });

            return kmDayDu;
        });

        return {
            thongBao: 'Đã cập nhật chương trình khuyến mãi thành công',
            duLieu: this.chuyenDoiDuLieuKhuyenMai(kmDaCapNhat),
        };
    }

    // 4. Bật / Tắt nhanh trạng thái kích hoạt của chương trình khuyến mãi
    async doiTrangThaiKichHoat(id: string, kichHoatMoi: boolean) {
        const kmHienTai = await this.prisma.khuyenMai.findUnique({
            where: {
                id: id,
            },
        });
        if (kmHienTai === null) {
            throw new NotFoundException('Không tìm thấy chương trình khuyến mãi');
        }

        const kmCapNhat = await this.prisma.khuyenMai.update({
            where: {
                id: id,
            },
            data: {
                kichHoat: kichHoatMoi,
            },
            include: {
                sanPham: true,
                _count: {
                    select: {
                        donHang: true,
                    },
                },
            },
        });

        let thongBao: string = 'Đã tạm tắt chương trình khuyến mãi';
        if (kichHoatMoi === true) {
            thongBao = 'Đã kích hoạt chương trình khuyến mãi';
        }

        return {
            thongBao: thongBao,
            duLieu: this.chuyenDoiDuLieuKhuyenMai(kmCapNhat),
        };
    }

    // 5. Xóa chương trình khuyến mãi
    async xoaKhuyenMai(id: string) {
        const kmHienTai = await this.prisma.khuyenMai.findUnique({
            where: {
                id: id,
            },
            include: {
                _count: {
                    select: {
                        donHang: true,
                    },
                },
            },
        });

        if (kmHienTai === null) {
            throw new NotFoundException('Không tìm thấy chương trình khuyến mãi cần xóa');
        }

        if (kmHienTai._count.donHang > 0) {
            throw new BadRequestException(
                'Chương trình này đã được áp dụng trong ' +
                kmHienTai._count.donHang +
                ' đơn hàng. Vui lòng chọn "Tắt" thay vì xóa!',
            );
        }

        await this.prisma.khuyenMai.delete({
            where: {
                id: id,
            },
        });

        return {
            thongBao: 'Đã xóa chương trình khuyến mãi thành công',
            idDaXoa: id,
        };
    }

    // 6. Kiểm tra và tính số tiền giảm khi Khách hàng nhập mã giảm giá ở Giỏ hàng / Thanh toán
    async kiemTraMaGiamGia(duLieu: CheckCouponDto) {
        const maTimKiem: string = duLieu.maGiamGia.trim().toUpperCase();
        if (maTimKiem === '') {
            throw new BadRequestException('Vui lòng nhập mã giảm giá');
        }

        const khuyenMai = await this.prisma.khuyenMai.findUnique({
            where: {
                maGiamGia: maTimKiem,
            },
            include: {
                sanPham: true,
            },
        });

        if (khuyenMai === null) {
            throw new NotFoundException('Mã giảm giá "' + maTimKiem + '" không tồn tại');
        }

        if (khuyenMai.kichHoat === false) {
            throw new BadRequestException('Mã giảm giá này hiện đang tạm ngưng hoạt động');
        }

        const thoiDiemHienTai = new Date();
        if (new Date(khuyenMai.thoiGianBatDau) > thoiDiemHienTai) {
            throw new BadRequestException('Chương trình khuyến mãi này chưa đến ngày bắt đầu');
        }
        if (new Date(khuyenMai.thoiGianKetThuc) < thoiDiemHienTai) {
            throw new BadRequestException('Mã giảm giá này đã hết hạn sử dụng');
        }

        // Kiểm tra giới hạn số lượt sử dụng tối đa
        if (khuyenMai.soLuotToiDa !== null && khuyenMai.soLuotToiDa > 0) {
            const soDonDaDung = await this.prisma.donHang.count({
                where: {
                    khuyenMaiId: khuyenMai.id,
                    trangThai: { not: TrangThaiDon.DA_HUY },
                },
            });
            if (soDonDaDung >= khuyenMai.soLuotToiDa) {
                throw new BadRequestException('Mã giảm giá này đã hết lượt sử dụng');
            }
        }

        // Kiểm tra giá trị đơn hàng tối thiểu
        if (
            khuyenMai.giaTriDonToiThieu !== null &&
            Number(khuyenMai.giaTriDonToiThieu) > 0 &&
            Number(duLieu.tamTinh) < Number(khuyenMai.giaTriDonToiThieu)
        ) {
            throw new BadRequestException(
                'Đơn hàng chưa đạt giá trị tối thiểu (' +
                Number(khuyenMai.giaTriDonToiThieu).toLocaleString('vi-VN') +
                'đ) để áp dụng mã giảm giá này',
            );
        }

        // Nếu mã giảm giá chỉ giới hạn cho một số sản phẩm cụ thể
        let tamTinhHopLe: number = Number(duLieu.tamTinh);
        if (Array.isArray(khuyenMai.sanPham) && khuyenMai.sanPham.length > 0) {
            const tapSanPhamDuocApDung = new Set<string>(
                khuyenMai.sanPham.map((sp) => sp.sanPhamId),
            );

            if (
                Array.isArray(duLieu.danhSachSanPham) &&
                duLieu.danhSachSanPham.length > 0
            ) {
                let tongTienSpHopLe: number = 0;
                for (let i = 0; i < duLieu.danhSachSanPham.length; i = i + 1) {
                    const item = duLieu.danhSachSanPham[i];
                    if (
                        item.sanPhamId &&
                        tapSanPhamDuocApDung.has(item.sanPhamId)
                    ) {
                        tongTienSpHopLe =
                            tongTienSpHopLe +
                            Number(item.gia ?? 0) * Number(item.soLuong ?? 1);
                    }
                }

                if (tongTienSpHopLe <= 0) {
                    throw new BadRequestException(
                        'Mã giảm giá "' +
                        maTimKiem +
                        '" không áp dụng cho các sản phẩm trong giỏ hàng của bạn',
                    );
                }
                tamTinhHopLe = tongTienSpHopLe;
            }
        }

        const giaTriKhuyenMai: number = Number(khuyenMai.giaTri);
        let soTienGiam: number = 0;

        if (khuyenMai.loai === LoaiKhuyenMai.PHAN_TRAM) {
            soTienGiam = Math.round((tamTinhHopLe * giaTriKhuyenMai) / 100);
            if (khuyenMai.giamToiDa !== null && Number(khuyenMai.giamToiDa) > 0) {
                soTienGiam = Math.min(soTienGiam, Number(khuyenMai.giamToiDa));
            }
        } else {
            soTienGiam = giaTriKhuyenMai;
        }

        if (soTienGiam > tamTinhHopLe) {
            soTienGiam = tamTinhHopLe;
        }

        return {
            thongBao: 'Áp dụng mã ' + maTimKiem + ' thành công',
            khuyenMaiId: khuyenMai.id,
            maGiamGia: khuyenMai.maGiamGia,
            ten: khuyenMai.ten,
            loai: khuyenMai.loai,
            giaTri: giaTriKhuyenMai,
            soTienGiam: soTienGiam,
        };
    }
}
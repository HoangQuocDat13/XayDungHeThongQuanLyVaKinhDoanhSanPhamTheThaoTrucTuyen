import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CreateSportDto, UpdateSportDto } from './dto/sport.dto.js';

@Injectable()
export class SportsService {
    constructor(private readonly prisma: PrismaService) { }

    // Hàm hỗ trợ chuyển chuỗi tiếng Việt có dấu thành đường dẫn ngắn (slug)
    taoDuongDanNganTuTen(chuoiGoc: string): string {
        const chuoiKhongDau: string = chuoiGoc
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd')
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');

        return chuoiKhongDau;
    }

    // Danh sách 4 môn thể thao cốt lõi của hệ thống SportZone
    private readonly DANH_SACH_4_MON_CHUAN = [
        { ten: 'Bóng đá', duongDanNgan: 'bong-da' },
        { ten: 'Bóng chuyền', duongDanNgan: 'bong-chuyen' },
        { ten: 'Cầu lông', duongDanNgan: 'cau-long' },
        { ten: 'Chạy bộ', duongDanNgan: 'chay-bo' },
    ];

    // Đảm bảo 4 môn thể thao cốt lõi luôn tồn tại và gộp các môn ngoài phạm vi (nếu có) về 4 môn này
    async damBao4MonTheThaoChuan() {
        for (let i = 0; i < this.DANH_SACH_4_MON_CHUAN.length; i = i + 1) {
            const monChuan = this.DANH_SACH_4_MON_CHUAN[i];
            const daCo = await this.prisma.monTheThao.findFirst({
                where: {
                    OR: [
                        { duongDanNgan: monChuan.duongDanNgan },
                        { ten: monChuan.ten },
                    ],
                },
            });
            if (daCo === null) {
                await this.prisma.monTheThao.create({
                    data: {
                        ten: monChuan.ten,
                        duongDanNgan: monChuan.duongDanNgan,
                    },
                });
            }
        }

        const tapSlugChuan = new Set<string>(
            this.DANH_SACH_4_MON_CHUAN.map((m) => m.duongDanNgan),
        );
        const tatCaMon = await this.prisma.monTheThao.findMany();
        const monChayBo = tatCaMon.find((m) => m.duongDanNgan === 'chay-bo');
        const monCauLong = tatCaMon.find((m) => m.duongDanNgan === 'cau-long');

        for (let i = 0; i < tatCaMon.length; i = i + 1) {
            const mon = tatCaMon[i];
            if (!tapSlugChuan.has(mon.duongDanNgan)) {
                const monDich =
                    mon.duongDanNgan.includes('tennis') ||
                    mon.duongDanNgan.includes('vot')
                        ? (monCauLong ?? monChayBo)
                        : (monChayBo ?? monCauLong);

                if (monDich && monDich.id !== mon.id) {
                    await this.prisma.sanPham.updateMany({
                        where: { monTheThaoId: mon.id },
                        data: { monTheThaoId: monDich.id },
                    });
                    await this.prisma.monTheThao.delete({
                        where: { id: mon.id },
                    });
                }
            }
        }
    }

    // 1. Lấy danh sách toàn bộ môn thể thao (kèm số lượng sản phẩm)
    async layDanhSachMonTheThao() {
        await this.damBao4MonTheThaoChuan();
        const danhSach = await this.prisma.monTheThao.findMany({
            include: {
                _count: {
                    select: {
                        sanPham: true,
                    },
                },
            },
            orderBy: {
                ten: 'asc',
            },
        });
        return danhSach;
    }

    // 2. Lấy chi tiết 1 môn thể thao theo đường dẫn ngắn (slug)
    async layChiTietTheoSlug(slug: string) {
        const monTheThao = await this.prisma.monTheThao.findUnique({
            where: {
                duongDanNgan: slug,
            },
            include: {
                _count: {
                    select: {
                        sanPham: true,
                    },
                },
            },
        });

        if (monTheThao === null) {
            throw new NotFoundException('Không tìm thấy môn thể thao này');
        }

        return monTheThao;
    }

    // 3. Thêm môn thể thao mới (Dành cho Admin / Nhân viên)
    async taoMonTheThao(duLieu: CreateSportDto) {
        const tenDaCat: string = duLieu.ten.trim();
        if (tenDaCat === '') {
            throw new BadRequestException('Tên môn thể thao không được để trống');
        }

        let slugLuu: string = '';
        if (duLieu.duongDanNgan !== undefined && duLieu.duongDanNgan.trim() !== '') {
            slugLuu = this.taoDuongDanNganTuTen(duLieu.duongDanNgan);
        } else {
            slugLuu = this.taoDuongDanNganTuTen(tenDaCat);
        }

        if (slugLuu === '') {
            throw new BadRequestException('Đường dẫn ngắn (slug) không hợp lệ');
        }

        // Kiểm tra trùng tên môn thể thao
        const trungTen = await this.prisma.monTheThao.findUnique({
            where: {
                ten: tenDaCat,
            },
        });
        if (trungTen !== null) {
            throw new ConflictException('Tên môn thể thao này đã tồn tại trong hệ thống');
        }

        // Kiểm tra trùng đường dẫn ngắn (slug)
        const trungSlug = await this.prisma.monTheThao.findUnique({
            where: {
                duongDanNgan: slugLuu,
            },
        });
        if (trungSlug !== null) {
            throw new ConflictException('Đường dẫn ngắn (slug) này đã tồn tại');
        }

        const monMoi = await this.prisma.monTheThao.create({
            data: {
                ten: tenDaCat,
                duongDanNgan: slugLuu,
            },
            include: {
                _count: {
                    select: {
                        sanPham: true,
                    },
                },
            },
        });

        return {
            thongBao: 'Thêm môn thể thao mới thành công',
            duLieu: monMoi,
        };
    }

    // 4. Cập nhật môn thể thao (Dành cho Admin / Nhân viên)
    async capNhatMonTheThao(id: string, duLieu: UpdateSportDto) {
        const monHienTai = await this.prisma.monTheThao.findUnique({
            where: {
                id: id,
            },
        });
        if (monHienTai === null) {
            throw new NotFoundException('Không tìm thấy môn thể thao cần chỉnh sửa');
        }

        const tenDaCat: string = duLieu.ten.trim();
        if (tenDaCat === '') {
            throw new BadRequestException('Tên môn thể thao không được để trống');
        }

        let slugLuu: string = '';
        if (duLieu.duongDanNgan !== undefined && duLieu.duongDanNgan.trim() !== '') {
            slugLuu = this.taoDuongDanNganTuTen(duLieu.duongDanNgan);
        } else {
            slugLuu = this.taoDuongDanNganTuTen(tenDaCat);
        }

        // Kiểm tra xem tên mới có trùng với môn thể thao khác không
        const trungTen = await this.prisma.monTheThao.findFirst({
            where: {
                ten: tenDaCat,
                NOT: {
                    id: id,
                },
            },
        });
        if (trungTen !== null) {
            throw new ConflictException('Tên môn thể thao này đã được sử dụng');
        }

        // Kiểm tra xem slug mới có trùng với môn thể thao khác không
        const trungSlug = await this.prisma.monTheThao.findFirst({
            where: {
                duongDanNgan: slugLuu,
                NOT: {
                    id: id,
                },
            },
        });
        if (trungSlug !== null) {
            throw new ConflictException('Đường dẫn ngắn (slug) này đã được sử dụng');
        }

        const monDaCapNhat = await this.prisma.monTheThao.update({
            where: {
                id: id,
            },
            data: {
                ten: tenDaCat,
                duongDanNgan: slugLuu,
            },
            include: {
                _count: {
                    select: {
                        sanPham: true,
                    },
                },
            },
        });

        return {
            thongBao: 'Cập nhật môn thể thao thành công',
            duLieu: monDaCapNhat,
        };
    }

    // 5. Xóa môn thể thao (Dành cho Admin / Nhân viên)
    async xoaMonTheThao(id: string) {
        const monHienTai = await this.prisma.monTheThao.findUnique({
            where: {
                id: id,
            },
            include: {
                _count: {
                    select: {
                        sanPham: true,
                    },
                },
            },
        });

        if (monHienTai === null) {
            throw new NotFoundException('Không tìm thấy môn thể thao cần xóa');
        }

        // Không cho xóa nếu đang có sản phẩm thuộc môn thể thao này
        if (monHienTai._count.sanPham > 0) {
            throw new BadRequestException(
                'Không thể xóa môn thể thao này vì đang có ' +
                monHienTai._count.sanPham +
                ' sản phẩm thuộc bộ môn này',
            );
        }

        await this.prisma.monTheThao.delete({
            where: {
                id: id,
            },
        });

        return {
            thongBao: 'Đã xóa môn thể thao thành công',
            idDaXoa: id,
        };
    }
}
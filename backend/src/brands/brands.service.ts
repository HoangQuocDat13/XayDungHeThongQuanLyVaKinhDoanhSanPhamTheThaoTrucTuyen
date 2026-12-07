import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto.js';
import 'multer';

@Injectable()
export class BrandsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
    ) { }

    // Hàm kiểm tra định dạng và dung lượng file ảnh logo
    kiemTraFileAnhLogo(fileAnh: Express.Multer.File) {
        const dinhDangChoPhep: string[] = [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/jpg',
        ];
        const hopLeDinhDang: boolean = dinhDangChoPhep.includes(fileAnh.mimetype);
        if (hopLeDinhDang === false) {
            throw new BadRequestException(
                'Logo thương hiệu chỉ chấp nhận định dạng JPG, PNG hoặc WEBP',
            );
        }

        const dungLuongToiDa: number = 5 * 1024 * 1024;
        if (fileAnh.size > dungLuongToiDa) {
            throw new BadRequestException('Dung lượng ảnh logo không được vượt quá 5MB');
        }
    }

    // 1. Lấy danh sách toàn bộ thương hiệu (kèm số lượng sản phẩm)
    async layDanhSachThuongHieu() {
        const danhSach = await this.prisma.thuongHieu.findMany({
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

    // 2. Thêm thương hiệu mới (Có thể upload file logo lên Cloudinary hoặc truyền link)
    async taoThuongHieu(
        duLieu: CreateBrandDto,
        fileLogo: Express.Multer.File | undefined,
    ) {
        const tenDaCat: string = duLieu.ten.trim();
        if (tenDaCat === '') {
            throw new BadRequestException('Tên thương hiệu không được để trống');
        }

        const trungTen = await this.prisma.thuongHieu.findUnique({
            where: {
                ten: tenDaCat,
            },
        });
        if (trungTen !== null) {
            throw new ConflictException('Thương hiệu này đã tồn tại trong hệ thống');
        }

        let duongDanLogoLuu: string | null = null;
        if (fileLogo !== undefined) {
            this.kiemTraFileAnhLogo(fileLogo);
            duongDanLogoLuu = await this.cloudinaryService.taiAnhLenCloudinary(
                fileLogo.buffer,
                'sportzone/brands',
            );
        } else if (duLieu.anhLogo !== undefined && duLieu.anhLogo.trim() !== '') {
            duongDanLogoLuu = duLieu.anhLogo.trim();
        }

        const thuongHieuMoi = await this.prisma.thuongHieu.create({
            data: {
                ten: tenDaCat,
                anhLogo: duongDanLogoLuu,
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
            thongBao: 'Thêm thương hiệu mới thành công',
            duLieu: thuongHieuMoi,
        };
    }

    // 3. Cập nhật thương hiệu (Tự động xóa logo cũ trên Cloudinary nếu tải lên logo mới)
    async capNhatThuongHieu(
        id: string,
        duLieu: UpdateBrandDto,
        fileLogo: Express.Multer.File | undefined,
    ) {
        const thuongHieuHienTai = await this.prisma.thuongHieu.findUnique({
            where: {
                id: id,
            },
        });
        if (thuongHieuHienTai === null) {
            throw new NotFoundException('Không tìm thấy thương hiệu cần chỉnh sửa');
        }

        const tenDaCat: string = duLieu.ten.trim();
        if (tenDaCat === '') {
            throw new BadRequestException('Tên thương hiệu không được để trống');
        }

        const trungTen = await this.prisma.thuongHieu.findFirst({
            where: {
                ten: tenDaCat,
                NOT: {
                    id: id,
                },
            },
        });
        if (trungTen !== null) {
            throw new ConflictException('Tên thương hiệu này đã được sử dụng');
        }

        const anhLogoCu: string | null = thuongHieuHienTai.anhLogo;
        let duongDanLogoMoi: string | null = anhLogoCu;

        if (fileLogo !== undefined) {
            this.kiemTraFileAnhLogo(fileLogo);
            duongDanLogoMoi = await this.cloudinaryService.taiAnhLenCloudinary(
                fileLogo.buffer,
                'sportzone/brands',
            );
        } else if (duLieu.anhLogo !== undefined) {
            if (duLieu.anhLogo.trim() !== '') {
                duongDanLogoMoi = duLieu.anhLogo.trim();
            } else {
                duongDanLogoMoi = null;
            }
        }

        const thuongHieuDaCapNhat = await this.prisma.thuongHieu.update({
            where: {
                id: id,
            },
            data: {
                ten: tenDaCat,
                anhLogo: duongDanLogoMoi,
            },
            include: {
                _count: {
                    select: {
                        sanPham: true,
                    },
                },
            },
        });

        // Nếu ảnh logo đã bị thay đổi sang ảnh khác (hoặc bị xóa trắng), xóa ảnh cũ trên Cloudinary
        if (
            anhLogoCu !== null &&
            anhLogoCu !== '' &&
            anhLogoCu !== duongDanLogoMoi
        ) {
            await this.cloudinaryService.xoaAnhTrenCloudinary(anhLogoCu);
        }

        return {
            thongBao: 'Cập nhật thương hiệu thành công',
            duLieu: thuongHieuDaCapNhat,
        };
    }

    // 4. Xóa thương hiệu (Đồng thời xóa ảnh logo trên Cloudinary)
    async xoaThuongHieu(id: string) {
        const thuongHieuHienTai = await this.prisma.thuongHieu.findUnique({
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

        if (thuongHieuHienTai === null) {
            throw new NotFoundException('Không tìm thấy thương hiệu cần xóa');
        }

        if (thuongHieuHienTai._count.sanPham > 0) {
            throw new BadRequestException(
                'Không thể xóa thương hiệu này vì đang có ' +
                thuongHieuHienTai._count.sanPham +
                ' sản phẩm thuộc thương hiệu này',
            );
        }

        const anhLogoCanXoa: string | null = thuongHieuHienTai.anhLogo;

        await this.prisma.thuongHieu.delete({
            where: {
                id: id,
            },
        });

        // Xóa ảnh logo trên Cloudinary để giải phóng dung lượng
        if (anhLogoCanXoa !== null && anhLogoCanXoa !== '') {
            await this.cloudinaryService.xoaAnhTrenCloudinary(anhLogoCanXoa);
        }

        return {
            thongBao: 'Đã xóa thương hiệu thành công',
            idDaXoa: id,
        };
    }
}
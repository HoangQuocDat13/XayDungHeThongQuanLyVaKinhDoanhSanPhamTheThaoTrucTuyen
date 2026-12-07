import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { TrangThaiDon } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { CreateReviewDto } from './dto/review.dto.js';
import 'multer';

@Injectable()
export class ReviewsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
    ) { }

    // 1. Khách hàng gửi đánh giá mới cho sản phẩm (tối đa 3 ảnh): POST /reviews
    async taoDanhGiaMoi(
        taiKhoanId: string,
        duLieu: CreateReviewDto,
        danhSachFileAnh: Express.Multer.File[] | undefined,
    ) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: {
                id: taiKhoanId,
            },
            include: {
                nguoiDung: true,
            },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const sanPham = await this.prisma.sanPham.findUnique({
            where: {
                id: duLieu.sanPhamId,
            },
        });
        if (sanPham === null) {
            throw new NotFoundException('Không tìm thấy sản phẩm cần đánh giá');
        }

        // Kiểm tra khách hàng đã từng mua và nhận hàng thành công (HOAN_THANH) sản phẩm này chưa
        const donDaMuaSanPham = await this.prisma.donHang.findFirst({
            where: {
                nguoiDungId: taiKhoan.nguoiDung.id,
                trangThai: TrangThaiDon.HOAN_THANH,
                chiTiet: {
                    some: {
                        bienThe: {
                            sanPhamId: duLieu.sanPhamId,
                        },
                    },
                },
            },
        });

        if (donDaMuaSanPham === null) {
            throw new BadRequestException(
                'Bạn chỉ có thể đánh giá sản phẩm sau khi đã mua và nhận hàng thành công',
            );
        }

        // Kiểm tra mỗi khách hàng chỉ đánh giá 1 lần trên mỗi sản phẩm
        const daDanhGiaTruocDo = await this.prisma.danhGia.findFirst({
            where: {
                sanPhamId: duLieu.sanPhamId,
                nguoiDungId: taiKhoan.nguoiDung.id,
            },
        });
        if (daDanhGiaTruocDo !== null) {
            throw new BadRequestException('Bạn đã gửi đánh giá cho sản phẩm này trước đó');
        }

        const soSaoSo: number = Number(duLieu.soSao);
        if (Number.isNaN(soSaoSo) || soSaoSo < 1 || soSaoSo > 5) {
            throw new BadRequestException('Số sao đánh giá phải từ 1 đến 5 sao');
        }

        let duongDanAnh: string | null = null;
        if (Array.isArray(danhSachFileAnh) && danhSachFileAnh.length > 0) {
            if (danhSachFileAnh.length > 3) {
                throw new BadRequestException(
                    'Mỗi đánh giá chỉ được đính kèm tối đa 3 hình ảnh thực tế',
                );
            }
            const dinhDangChoPhep: string[] = [
                'image/jpeg',
                'image/png',
                'image/webp',
                'image/jpg',
            ];
            for (let i = 0; i < danhSachFileAnh.length; i = i + 1) {
                const fileAnh = danhSachFileAnh[i];
                if (!dinhDangChoPhep.includes(fileAnh.mimetype)) {
                    throw new BadRequestException(
                        'Chỉ chấp nhận file ảnh định dạng JPG, PNG hoặc WEBP',
                    );
                }
                if (fileAnh.size > 5 * 1024 * 1024) {
                    throw new BadRequestException(
                        'Dung lượng mỗi ảnh đánh giá không được vượt quá 5MB',
                    );
                }
            }

            const danhSachUrlDaTai: string[] = [];
            for (let i = 0; i < danhSachFileAnh.length; i = i + 1) {
                const url = await this.cloudinaryService.taiAnhLenCloudinary(
                    danhSachFileAnh[i].buffer,
                    'sportzone/reviews',
                );
                danhSachUrlDaTai.push(url);
            }
            duongDanAnh = danhSachUrlDaTai.join(',');
        } else if (duLieu.hinhAnh !== undefined && duLieu.hinhAnh.trim() !== '') {
            duongDanAnh = duLieu.hinhAnh.trim();
        }

        let binhLuanLuu: string | null = null;
        if (duLieu.binhLuan !== undefined && duLieu.binhLuan.trim() !== '') {
            binhLuanLuu = duLieu.binhLuan.trim();
        }

        const danhGiaMoi = await this.prisma.danhGia.create({
            data: {
                sanPhamId: duLieu.sanPhamId,
                nguoiDungId: taiKhoan.nguoiDung.id,
                soSao: soSaoSo,
                binhLuan: binhLuanLuu,
                hinhAnh: duongDanAnh,
            },
            include: {
                nguoiDung: true,
                sanPham: true,
            },
        });

        return {
            thongBao: 'Cảm ơn bạn đã gửi đánh giá sản phẩm!',
            duLieu: danhGiaMoi,
        };
    }

    // 2. Lấy danh sách đánh giá mà Khách hàng hiện tại đã gửi: GET /reviews/my-reviews
    async layDanhGiaCuaKhach(taiKhoanId: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: {
                id: taiKhoanId,
            },
            include: {
                nguoiDung: true,
            },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            return [];
        }

        const danhSach = await this.prisma.danhGia.findMany({
            where: {
                nguoiDungId: taiKhoan.nguoiDung.id,
            },
            include: {
                sanPham: true,
                nguoiDung: true,
            },
            orderBy: {
                ngayTao: 'desc',
            },
        });

        return danhSach;
    }

    // 3. Lấy toàn bộ đánh giá cho trang Admin: GET /reviews/admin/all
    async layTatCaDanhGiaAdmin() {
        const danhSach = await this.prisma.danhGia.findMany({
            include: {
                sanPham: true,
                nguoiDung: true,
            },
            orderBy: {
                ngayTao: 'desc',
            },
        });

        return danhSach;
    }

    // 4. Admin xóa đánh giá (Đồng thời xóa ảnh trên Cloudinary nếu có): DELETE /reviews/admin/:id
    async xoaDanhGiaAdmin(id: string) {
        const danhGia = await this.prisma.danhGia.findUnique({
            where: {
                id: id,
            },
        });

        if (danhGia === null) {
            throw new NotFoundException('Không tìm thấy đánh giá cần xóa');
        }

        const anhCanXoa: string | null = danhGia.hinhAnh;

        await this.prisma.danhGia.delete({
            where: {
                id: id,
            },
        });

        if (anhCanXoa !== null && anhCanXoa !== '') {
            const cacDuongDan: string[] = anhCanXoa.split(',');
            for (let i = 0; i < cacDuongDan.length; i = i + 1) {
                const url = cacDuongDan[i].trim();
                if (url !== '') {
                    await this.cloudinaryService.xoaAnhTrenCloudinary(url);
                }
            }
        }

        return {
            thongBao: 'Đã gỡ đánh giá sản phẩm thành công',
            idDaXoa: id,
        };
    }
}
import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { VaiTro } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { SaveNewsDto } from './dto/news.dto.js';
import 'multer';

@Injectable()
export class NewsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
    ) { }

    // Hàm tạo đường dẫn ngắn (slug) tiếng Việt không dấu
    taoSlugTuTieuDe(chuoiGoc: string): string {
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

    // Hàm chuẩn hóa nội dung bài viết (bọc thẻ <p> nếu là văn bản thuần)
    chuanHoaNoiDungHtml(noiDungTho: string): string {
        const daCat: string = noiDungTho.trim();
        if (daCat.startsWith('<')) {
            return daCat;
        }

        const cacDoanVan: string[] = daCat.split(/\n{2,}/);
        const cacTheP: string[] = [];
        for (let i = 0; i < cacDoanVan.length; i = i + 1) {
            const doan: string = cacDoanVan[i].trim();
            if (doan !== '') {
                cacTheP.push('<p>' + doan + '</p>');
            }
        }
        return cacTheP.join('\n');
    }

    // 1. Lấy danh sách toàn bộ bài viết tin tức: GET /news
    async layDanhSachTinTuc() {
        const danhSach = await this.prisma.tinTuc.findMany({
            include: {
                tacGia: true,
            },
            orderBy: {
                ngayDang: 'desc',
            },
        });
        return danhSach;
    }

    // 2. Lấy chi tiết 1 bài viết theo đường dẫn ngắn (slug): GET /news/slug/:slug
    async layChiTietTheoSlug(slug: string) {
        const baiViet = await this.prisma.tinTuc.findUnique({
            where: {
                duongDanNgan: slug,
            },
            include: {
                tacGia: true,
            },
        });

        if (baiViet === null) {
            throw new NotFoundException('Không tìm thấy bài viết này');
        }

        return baiViet;
    }

    // 3. Soạn và đăng bài viết mới: POST /news
    async taoBaiVietMoi(
        taiKhoanDangNhapId: string,
        duLieu: SaveNewsDto,
        fileAnhBia: Express.Multer.File | undefined,
    ) {
        const tieuDeDaCat: string = duLieu.tieuDe.trim();
        if (tieuDeDaCat === '') {
            throw new BadRequestException('Tiêu đề bài viết không được để trống');
        }

        let slugLuu: string = '';
        if (duLieu.duongDanNgan !== undefined && duLieu.duongDanNgan.trim() !== '') {
            slugLuu = this.taoSlugTuTieuDe(duLieu.duongDanNgan);
        } else {
            slugLuu = this.taoSlugTuTieuDe(tieuDeDaCat);
        }

        const trungSlug = await this.prisma.tinTuc.findUnique({
            where: {
                duongDanNgan: slugLuu,
            },
        });
        if (trungSlug !== null) {
            throw new ConflictException(
                'Đường dẫn ngắn (slug) của bài viết này đã tồn tại',
            );
        }

        // Luôn xác định tác giả từ chính tài khoản Quản trị viên / Nhân viên đang đăng nhập
        const nguoiDangNhap = await this.prisma.nguoiDung.findUnique({
            where: { taiKhoanId: taiKhoanDangNhapId },
            include: { taiKhoan: true },
        });
        if (nguoiDangNhap === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ tác giả');
        }
        if (
            nguoiDangNhap.taiKhoan.vaiTro !== VaiTro.QUAN_TRI_VIEN &&
            nguoiDangNhap.taiKhoan.vaiTro !== VaiTro.NHAN_VIEN
        ) {
            throw new ForbiddenException(
                'Chỉ Quản trị viên hoặc Nhân viên mới được phép đăng tin tức cửa hàng',
            );
        }
        const idNguoiDungTacGia: string = nguoiDangNhap.id;

        let duongDanAnhBia: string | null = null;
        if (fileAnhBia !== undefined) {
            duongDanAnhBia = await this.cloudinaryService.taiAnhLenCloudinary(
                fileAnhBia.buffer,
                'sportzone/news',
            );
        } else if (duLieu.anhBia !== undefined && duLieu.anhBia.trim() !== '') {
            duongDanAnhBia = duLieu.anhBia.trim();
        }

        const noiDungLuu: string = this.chuanHoaNoiDungHtml(duLieu.noiDung);

        const baiVietMoi = await this.prisma.tinTuc.create({
            data: {
                tieuDe: tieuDeDaCat,
                duongDanNgan: slugLuu,
                noiDung: noiDungLuu,
                anhBia: duongDanAnhBia,
                tacGiaId: idNguoiDungTacGia,
            },
            include: {
                tacGia: true,
            },
        });

        return {
            thongBao: 'Đã đăng bài viết mới thành công',
            duLieu: baiVietMoi,
        };
    }

    // 4. Cập nhật bài viết: PATCH /news/:id
    async capNhatBaiViet(
        id: string,
        duLieu: SaveNewsDto,
        fileAnhBia: Express.Multer.File | undefined,
    ) {
        const baiVietHienTai = await this.prisma.tinTuc.findUnique({
            where: {
                id: id,
            },
        });
        if (baiVietHienTai === null) {
            throw new NotFoundException('Không tìm thấy bài viết cần chỉnh sửa');
        }

        const tieuDeDaCat: string = duLieu.tieuDe.trim();
        let slugLuu: string = '';
        if (duLieu.duongDanNgan !== undefined && duLieu.duongDanNgan.trim() !== '') {
            slugLuu = this.taoSlugTuTieuDe(duLieu.duongDanNgan);
        } else {
            slugLuu = this.taoSlugTuTieuDe(tieuDeDaCat);
        }

        const trungSlug = await this.prisma.tinTuc.findFirst({
            where: {
                duongDanNgan: slugLuu,
                NOT: {
                    id: id,
                },
            },
        });
        if (trungSlug !== null) {
            throw new ConflictException(
                'Đường dẫn ngắn (slug) này đã được sử dụng ở bài viết khác',
            );
        }

        const anhBiaCu: string | null = baiVietHienTai.anhBia;
        let duongDanAnhBiaMoi: string | null = anhBiaCu;

        if (fileAnhBia !== undefined) {
            duongDanAnhBiaMoi = await this.cloudinaryService.taiAnhLenCloudinary(
                fileAnhBia.buffer,
                'sportzone/news',
            );
        } else if (duLieu.anhBia !== undefined) {
            if (duLieu.anhBia.trim() !== '') {
                duongDanAnhBiaMoi = duLieu.anhBia.trim();
            } else {
                duongDanAnhBiaMoi = null;
            }
        }

        const idTacGiaMoi: string = baiVietHienTai.tacGiaId;

        const noiDungLuu: string = this.chuanHoaNoiDungHtml(duLieu.noiDung);

        const baiVietDaCapNhat = await this.prisma.tinTuc.update({
            where: {
                id: id,
            },
            data: {
                tieuDe: tieuDeDaCat,
                duongDanNgan: slugLuu,
                noiDung: noiDungLuu,
                anhBia: duongDanAnhBiaMoi,
                tacGiaId: idTacGiaMoi,
            },
            include: {
                tacGia: true,
            },
        });

        // Xóa ảnh bìa cũ trên Cloudinary nếu đã thay sang ảnh mới
        if (
            anhBiaCu !== null &&
            anhBiaCu !== '' &&
            anhBiaCu !== duongDanAnhBiaMoi
        ) {
            await this.cloudinaryService.xoaAnhTrenCloudinary(anhBiaCu);
        }

        return {
            thongBao: 'Đã cập nhật bài viết thành công',
            duLieu: baiVietDaCapNhat,
        };
    }

    // 5. Xóa bài viết (Đồng thời xóa ảnh bìa trên Cloudinary): DELETE /news/:id
    async xoaBaiViet(id: string) {
        const baiViet = await this.prisma.tinTuc.findUnique({
            where: {
                id: id,
            },
        });
        if (baiViet === null) {
            throw new NotFoundException('Không tìm thấy bài viết cần xóa');
        }

        const anhBiaCanXoa: string | null = baiViet.anhBia;

        await this.prisma.tinTuc.delete({
            where: {
                id: id,
            },
        });

        if (anhBiaCanXoa !== null && anhBiaCanXoa !== '') {
            await this.cloudinaryService.xoaAnhTrenCloudinary(anhBiaCanXoa);
        }

        return {
            thongBao: 'Đã xóa bài viết thành công',
            idDaXoa: id,
        };
    }
}
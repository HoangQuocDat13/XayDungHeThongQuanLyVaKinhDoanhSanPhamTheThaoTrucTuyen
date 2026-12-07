import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Req,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VaiTro } from '@prisma/client';
import { NewsService } from './news.service.js';
import { SaveNewsDto } from './dto/news.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { Roles } from '../guards/roles.decorator.js';
import type { Request } from 'express';

interface RequestCoNguoiDung extends Request {
    user: {
        taiKhoanId: string;
        email: string;
        vaiTro: string;
    };
}

@Controller('news')
export class NewsController {
    constructor(private readonly newsService: NewsService) { }

    // 1. Lấy danh sách toàn bộ bài viết (Công khai): GET /news
    @Get()
    async layDanhSachTinTuc() {
        const ketQua = await this.newsService.layDanhSachTinTuc();
        return ketQua;
    }

    // 2. Lấy chi tiết bài viết theo slug (Công khai): GET /news/slug/:slug
    @Get('slug/:slug')
    async layChiTietTheoSlug(@Param('slug') slug: string) {
        const ketQua = await this.newsService.layChiTietTheoSlug(slug);
        return ketQua;
    }

    // 3. Đăng bài viết mới kèm upload ảnh bìa (Admin / Nhân viên): POST /news
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(FileInterceptor('file'))
    async taoBaiVietMoi(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: SaveNewsDto,
        @UploadedFile() fileAnhBia: Express.Multer.File | undefined,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.newsService.taoBaiVietMoi(
            taiKhoanId,
            duLieu,
            fileAnhBia,
        );
        return ketQua;
    }

    // 4. Cập nhật bài viết kèm upload ảnh bìa mới (Admin / Nhân viên): PATCH /news/:id
    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(FileInterceptor('file'))
    async capNhatBaiViet(
        @Param('id') id: string,
        @Body() duLieu: SaveNewsDto,
        @UploadedFile() fileAnhBia: Express.Multer.File | undefined,
    ) {
        const ketQua = await this.newsService.capNhatBaiViet(
            id,
            duLieu,
            fileAnhBia,
        );
        return ketQua;
    }

    // 5. Xóa bài viết (Admin / Nhân viên): DELETE /news/:id
    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async xoaBaiViet(@Param('id') id: string) {
        const ketQua = await this.newsService.xoaBaiViet(id);
        return ketQua;
    }
}
import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Post,
    Req,
    UploadedFiles,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { FilesInterceptor } from '@nestjs/platform-express';
import { VaiTro } from '@prisma/client';
import { ReviewsService } from './reviews.service.js';
import { CreateReviewDto } from './dto/review.dto.js';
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

@Controller('reviews')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReviewsController {
    constructor(private readonly reviewsService: ReviewsService) { }

    // 1. Khách hàng gửi đánh giá sản phẩm (hỗ trợ tối đa 3 ảnh thực tế): POST /reviews
    @Post()
    @UseInterceptors(FilesInterceptor('files', 3))
    async taoDanhGiaMoi(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: CreateReviewDto,
        @UploadedFiles() danhSachFileAnh: Express.Multer.File[] | undefined,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.reviewsService.taoDanhGiaMoi(
            taiKhoanId,
            duLieu,
            danhSachFileAnh,
        );
        return ketQua;
    }

    // 2. Lấy danh sách đánh giá đã gửi của Khách hàng: GET /reviews/my-reviews
    @Get('my-reviews')
    async layDanhGiaCuaKhach(@Req() req: RequestCoNguoiDung) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.reviewsService.layDanhGiaCuaKhach(taiKhoanId);
        return ketQua;
    }

    // 3. Lấy toàn bộ đánh giá cho Admin / Nhân viên: GET /reviews/admin/all
    @Get('admin/all')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async layTatCaDanhGiaAdmin() {
        const ketQua = await this.reviewsService.layTatCaDanhGiaAdmin();
        return ketQua;
    }

    // 4. Admin / Nhân viên gỡ đánh giá: DELETE /reviews/admin/:id
    @Delete('admin/:id')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async xoaDanhGiaAdmin(@Param('id') id: string) {
        const ketQua = await this.reviewsService.xoaDanhGiaAdmin(id);
        return ketQua;
    }
}
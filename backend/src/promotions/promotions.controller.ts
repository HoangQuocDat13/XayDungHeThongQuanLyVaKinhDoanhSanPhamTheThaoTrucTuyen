import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    UseGuards,
} from '@nestjs/common';
import { VaiTro } from '@prisma/client';
import { PromotionsService } from './promotions.service.js';
import {
    CheckCouponDto,
    SavePromotionDto,
    TogglePromotionDto,
} from './dto/promotion.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { Roles } from '../guards/roles.decorator.js';

@Controller('promotions')
export class PromotionsController {
    constructor(private readonly promotionsService: PromotionsService) { }

    // 1. Lấy danh sách toàn bộ khuyến mãi (Dành cho Admin / Nhân viên): GET /promotions/admin/all
    @Get('admin/all')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async layDanhSachKhuyenMaiAdmin() {
        const ketQua = await this.promotionsService.layDanhSachKhuyenMaiAdmin();
        return ketQua;
    }

    // 2. Tạo chương trình khuyến mãi mới (Admin / Nhân viên): POST /promotions
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async taoKhuyenMaiMoi(@Body() duLieu: SavePromotionDto) {
        const ketQua = await this.promotionsService.taoKhuyenMaiMoi(duLieu);
        return ketQua;
    }

    // 3. Cập nhật chương trình khuyến mãi (Admin / Nhân viên): PATCH /promotions/:id
    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async capNhatKhuyenMai(
        @Param('id') id: string,
        @Body() duLieu: SavePromotionDto,
    ) {
        const ketQua = await this.promotionsService.capNhatKhuyenMai(id, duLieu);
        return ketQua;
    }

    // 4. Bật / Tắt trạng thái kích hoạt khuyến mãi (Admin / Nhân viên): PATCH /promotions/:id/toggle
    @Patch(':id/toggle')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async doiTrangThaiKichHoat(
        @Param('id') id: string,
        @Body() duLieu: TogglePromotionDto,
    ) {
        const ketQua = await this.promotionsService.doiTrangThaiKichHoat(
            id,
            duLieu.kichHoat,
        );
        return ketQua;
    }

    // 5. Xóa chương trình khuyến mãi (Admin / Nhân viên): DELETE /promotions/:id
    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async xoaKhuyenMai(@Param('id') id: string) {
        const ketQua = await this.promotionsService.xoaKhuyenMai(id);
        return ketQua;
    }

    // 6. Khách hàng kiểm tra mã giảm giá: POST /promotions/check-coupon
    @Post('check-coupon')
    async kiemTraMaGiamGia(@Body() duLieu: CheckCouponDto) {
        const ketQua = await this.promotionsService.kiemTraMaGiamGia(duLieu);
        return ketQua;
    }
}
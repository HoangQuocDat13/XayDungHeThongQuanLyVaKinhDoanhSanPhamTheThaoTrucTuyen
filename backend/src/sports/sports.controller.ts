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
import { SportsService } from './sports.service.js';
import { CreateSportDto, UpdateSportDto } from './dto/sport.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { Roles } from '../guards/roles.decorator.js';

@Controller('sports')
export class SportsController {
    constructor(private readonly sportsService: SportsService) { }

    // 1. Lấy danh sách tất cả môn thể thao (Công khai): GET /sports
    @Get()
    async layDanhSachMonTheThao() {
        const ketQua = await this.sportsService.layDanhSachMonTheThao();
        return ketQua;
    }

    // 2. Lấy chi tiết môn thể thao theo slug (Công khai): GET /sports/:slug
    @Get(':slug')
    async layChiTietTheoSlug(@Param('slug') slug: string) {
        const ketQua = await this.sportsService.layChiTietTheoSlug(slug);
        return ketQua;
    }

    // 3. Thêm môn thể thao mới (Admin / Nhân viên): POST /sports
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async taoMonTheThao(@Body() duLieu: CreateSportDto) {
        const ketQua = await this.sportsService.taoMonTheThao(duLieu);
        return ketQua;
    }

    // 4. Cập nhật môn thể thao (Admin / Nhân viên): PATCH /sports/:id
    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async capNhatMonTheThao(
        @Param('id') id: string,
        @Body() duLieu: UpdateSportDto,
    ) {
        const ketQua = await this.sportsService.capNhatMonTheThao(id, duLieu);
        return ketQua;
    }

    // 5. Xóa môn thể thao (Admin / Nhân viên): DELETE /sports/:id
    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async xoaMonTheThao(@Param('id') id: string) {
        const ketQua = await this.sportsService.xoaMonTheThao(id);
        return ketQua;
    }
}
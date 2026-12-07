import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    UploadedFile,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { VaiTro } from '@prisma/client';
import { BrandsService } from './brands.service.js';
import { CreateBrandDto, UpdateBrandDto } from './dto/brand.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { Roles } from '../guards/roles.decorator.js';

@Controller('brands')
export class BrandsController {
    constructor(private readonly brandsService: BrandsService) { }

    // 1. Lấy danh sách tất cả thương hiệu (Công khai): GET /brands
    @Get()
    async layDanhSachThuongHieu() {
        const ketQua = await this.brandsService.layDanhSachThuongHieu();
        return ketQua;
    }

    // 2. Thêm thương hiệu mới kèm upload logo (Admin / Nhân viên): POST /brands
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(FileInterceptor('file'))
    async taoThuongHieu(
        @Body() duLieu: CreateBrandDto,
        @UploadedFile() fileLogo: Express.Multer.File | undefined,
    ) {
        const ketQua = await this.brandsService.taoThuongHieu(duLieu, fileLogo);
        return ketQua;
    }

    // 3. Cập nhật thương hiệu kèm upload logo mới (Admin / Nhân viên): PATCH /brands/:id
    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(FileInterceptor('file'))
    async capNhatThuongHieu(
        @Param('id') id: string,
        @Body() duLieu: UpdateBrandDto,
        @UploadedFile() fileLogo: Express.Multer.File | undefined,
    ) {
        const ketQua = await this.brandsService.capNhatThuongHieu(
            id,
            duLieu,
            fileLogo,
        );
        return ketQua;
    }

    // 4. Xóa thương hiệu (Admin / Nhân viên): DELETE /brands/:id
    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async xoaThuongHieu(@Param('id') id: string) {
        const ketQua = await this.brandsService.xoaThuongHieu(id);
        return ketQua;
    }
}
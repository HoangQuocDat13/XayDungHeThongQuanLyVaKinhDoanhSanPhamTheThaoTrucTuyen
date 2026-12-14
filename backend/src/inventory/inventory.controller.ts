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
import type { Request } from 'express';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { Roles } from '../guards/roles.decorator.js';
import { InventoryService } from './inventory.service.js';
import {
    CreateImportReceiptDto,
    CreateSupplierDto,
    UpdateSupplierDto,
} from './dto/inventory.dto.js';

interface RequestCoNguoiDung extends Request {
    user: {
        taiKhoanId: string;
        email: string;
        vaiTro: string;
    };
}

@Controller('inventory')
@UseGuards(JwtAuthGuard, RolesGuard)
@Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
export class InventoryController {
    constructor(private readonly inventoryService: InventoryService) {}

    // 1. Quản lý Nhà cung cấp
    @Get('suppliers')
    async layDanhSachNhaCungCap() {
        return this.inventoryService.layDanhSachNhaCungCap();
    }

    @Post('suppliers')
    async taoNhaCungCap(@Body() duLieu: CreateSupplierDto) {
        return this.inventoryService.taoNhaCungCap(duLieu);
    }

    @Patch('suppliers/:id')
    async capNhatNhaCungCap(
        @Param('id') id: string,
        @Body() duLieu: UpdateSupplierDto,
    ) {
        return this.inventoryService.capNhatNhaCungCap(id, duLieu);
    }

    @Delete('suppliers/:id')
    @Roles(VaiTro.QUAN_TRI_VIEN)
    async xoaNhaCungCap(@Param('id') id: string) {
        return this.inventoryService.xoaNhaCungCap(id);
    }

    // 2. Quản lý Phiếu nhập kho
    @Get('receipts')
    async layDanhSachPhieuNhapKho() {
        return this.inventoryService.layDanhSachPhieuNhapKho();
    }

    @Post('receipts')
    @UseInterceptors(FileInterceptor('file'))
    async taoPhieuNhapKho(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: CreateImportReceiptDto,
        @UploadedFile() fileChungTu?: Express.Multer.File,
    ) {
        return this.inventoryService.taoPhieuNhapKho(
            req.user.taiKhoanId,
            duLieu,
            fileChungTu,
        );
    }
}

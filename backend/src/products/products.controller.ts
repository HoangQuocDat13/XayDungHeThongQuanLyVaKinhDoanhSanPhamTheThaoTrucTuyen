import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Query,
    Req,
    UploadedFile,
    UploadedFiles,
    UseGuards,
    UseInterceptors,
} from '@nestjs/common';
import {
    FileFieldsInterceptor,
    FileInterceptor,
} from '@nestjs/platform-express';
import { VaiTro } from '@prisma/client';
import { ProductsService } from './products.service.js';
import { ProductVariantsService } from './product-variants.service.js';
import {
    AdjustStockDto,
    CreateProductDto,
    SaveVariantDto,
    ToggleVisibilityDto,
    UpdateProductDto,
} from './dto/product.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { Roles } from '../guards/roles.decorator.js';
import type { Request } from 'express';

interface RequestCoNguoiDung extends Request {
    user?: {
        taiKhoanId: string;
        email: string;
        vaiTro: string;
    };
}

@Controller('products')
export class ProductsController {
    constructor(
        private readonly productsService: ProductsService,
        private readonly productVariantsService: ProductVariantsService,
    ) { }

    // 1. Lấy danh sách sản phẩm công khai cho Khách hàng: GET /products
    @Get()
    async layDanhSachSanPhamCongKhai() {
        const ketQua = await this.productsService.layDanhSachSanPhamCongKhai();
        return ketQua;
    }

    // 2. Lấy toàn bộ sản phẩm cho Admin / Nhân viên: GET /products/admin/all
    @Get('admin/all')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async layDanhSachSanPhamChoAdmin() {
        const ketQua = await this.productsService.layDanhSachSanPhamChoAdmin();
        return ketQua;
    }

    // 2b. Lấy lịch sử biến động tồn kho cho Admin / Nhân viên: GET /products/admin/inventory-logs
    @Get('admin/inventory-logs')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async layLichSuBienDongKho(@Query('bienTheId') bienTheId?: string) {
        const ketQua =
            await this.productVariantsService.layLichSuBienDongKho(bienTheId);
        return ketQua;
    }

    // 3. Lấy chi tiết 1 sản phẩm theo slug: GET /products/slug/:slug
    @Get('slug/:slug')
    async layChiTietSanPhamTheoSlug(@Param('slug') slug: string) {
        const ketQua =
            await this.productsService.layChiTietSanPhamTheoSlug(slug);
        return ketQua;
    }

    // 4. Tạo sản phẩm mới kèm upload ảnh đại diện chính và tối đa 5 ảnh phụ: POST /products
    @Post()
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(
        FileFieldsInterceptor([
            { name: 'file', maxCount: 1 },
            { name: 'galleryFiles', maxCount: 5 },
        ]),
    )
    async taoSanPhamMoi(
        @Body() duLieu: CreateProductDto,
        @UploadedFiles()
        tapFile?: {
            file?: Express.Multer.File[];
            galleryFiles?: Express.Multer.File[];
        },
    ) {
        const fileAnhChinh = tapFile?.file?.[0];
        const danhSachFileAnhPhu = tapFile?.galleryFiles ?? [];
        const ketQua = await this.productsService.taoSanPhamMoi(
            duLieu,
            fileAnhChinh,
            danhSachFileAnhPhu,
        );
        return ketQua;
    }

    // 5. Cập nhật thông tin sản phẩm kèm upload ảnh đại diện và danh sách ảnh phụ: PATCH /products/:id
    @Patch(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(
        FileFieldsInterceptor([
            { name: 'file', maxCount: 1 },
            { name: 'galleryFiles', maxCount: 5 },
        ]),
    )
    async capNhatSanPham(
        @Param('id') id: string,
        @Body() duLieu: UpdateProductDto,
        @UploadedFiles()
        tapFile?: {
            file?: Express.Multer.File[];
            galleryFiles?: Express.Multer.File[];
        },
    ) {
        const fileAnhChinh = tapFile?.file?.[0];
        const danhSachFileAnhPhu = tapFile?.galleryFiles ?? [];
        const ketQua = await this.productsService.capNhatSanPham(
            id,
            duLieu,
            fileAnhChinh,
            danhSachFileAnhPhu,
        );
        return ketQua;
    }

    // 6. Bật / Tắt hiển thị nhanh sản phẩm: PATCH /products/:id/visibility
    @Patch(':id/visibility')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async doiTrangThaiAnHien(
        @Param('id') id: string,
        @Body() duLieu: ToggleVisibilityDto,
    ) {
        const ketQua = await this.productsService.doiTrangThaiAnHien(
            id,
            duLieu.anHien,
        );
        return ketQua;
    }

    // 7. Xóa sản phẩm: DELETE /products/:id
    @Delete(':id')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async xoaSanPham(@Param('id') id: string) {
        const ketQua = await this.productsService.xoaSanPham(id);
        return ketQua;
    }

    // 8. Thêm biến thể mới cho sản phẩm: POST /products/:productId/variants
    @Post(':productId/variants')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(FileInterceptor('file'))
    async themBienThe(
        @Req() req: RequestCoNguoiDung,
        @Param('productId') sanPhamId: string,
        @Body() duLieu: SaveVariantDto,
        @UploadedFile() fileAnhBienThe: Express.Multer.File | undefined,
    ) {
        const ketQua = await this.productVariantsService.themBienThe(
            sanPhamId,
            duLieu,
            fileAnhBienThe,
            req.user?.taiKhoanId,
        );
        return ketQua;
    }

    // 9. Cập nhật biến thể sản phẩm: PATCH /products/:productId/variants/:variantId
    @Patch(':productId/variants/:variantId')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    @UseInterceptors(FileInterceptor('file'))
    async capNhatBienThe(
        @Req() req: RequestCoNguoiDung,
        @Param('productId') sanPhamId: string,
        @Param('variantId') bienTheId: string,
        @Body() duLieu: SaveVariantDto,
        @UploadedFile() fileAnhBienThe: Express.Multer.File | undefined,
    ) {
        const ketQua = await this.productVariantsService.capNhatBienThe(
            sanPhamId,
            bienTheId,
            duLieu,
            fileAnhBienThe,
            req.user?.taiKhoanId,
        );
        return ketQua;
    }

    // 9b. Nhập kho / Điều chỉnh kiểm kê tồn kho cho biến thể: POST /products/:productId/variants/:variantId/stock
    @Post(':productId/variants/:variantId/stock')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async dieuChinhTonKhoBienThe(
        @Req() req: RequestCoNguoiDung,
        @Param('productId') sanPhamId: string,
        @Param('variantId') bienTheId: string,
        @Body() duLieu: AdjustStockDto,
    ) {
        const ketQua =
            await this.productVariantsService.dieuChinhTonKhoBienThe(
                sanPhamId,
                bienTheId,
                duLieu,
                req.user?.taiKhoanId,
            );
        return ketQua;
    }

    // 10. Xóa biến thể sản phẩm: DELETE /products/:productId/variants/:variantId
    @Delete(':productId/variants/:variantId')
    @UseGuards(JwtAuthGuard, RolesGuard)
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async xoaBienThe(
        @Param('productId') sanPhamId: string,
        @Param('variantId') bienTheId: string,
    ) {
        const ketQua = await this.productVariantsService.xoaBienThe(
            sanPhamId,
            bienTheId,
        );
        return ketQua;
    }
}
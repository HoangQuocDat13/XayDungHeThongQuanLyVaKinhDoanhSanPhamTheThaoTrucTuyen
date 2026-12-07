import {
    Body,
    Controller,
    Delete,
    Get,
    Param,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import { CartService } from './cart.service.js';
import {
    AddCartItemDto,
    SyncCartDto,
    UpdateCartItemDto,
} from './dto/cart.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import type { Request } from 'express';

interface RequestCoNguoiDung extends Request {
    user: {
        taiKhoanId: string;
        email: string;
        vaiTro: string;
    };
}

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
    constructor(private readonly cartService: CartService) { }

    // 1. Lấy giỏ hàng từ Database của người dùng hiện tại: GET /cart
    @Get()
    async layGioHang(@Req() req: RequestCoNguoiDung) {
        return this.cartService.layGioHangCuaNguoiDung(req.user.taiKhoanId);
    }

    // 2. Thêm sản phẩm vào giỏ hàng Database: POST /cart/items
    @Post('items')
    async themSanPhamVaoGio(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: AddCartItemDto,
    ) {
        return this.cartService.themSanPhamVaoGio(req.user.taiKhoanId, duLieu);
    }

    // 3. Đồng bộ giỏ hàng từ trình duyệt lên Database: POST /cart/sync
    @Post('sync')
    async dongBoGioHang(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: SyncCartDto,
    ) {
        return this.cartService.dongBoGioHangTuClient(
            req.user.taiKhoanId,
            duLieu,
        );
    }

    // 4. Cập nhật số lượng sản phẩm trong giỏ: PATCH /cart/items/:bienTheId
    @Patch('items/:bienTheId')
    async capNhatSoLuong(
        @Req() req: RequestCoNguoiDung,
        @Param('bienTheId') bienTheId: string,
        @Body() duLieu: UpdateCartItemDto,
    ) {
        return this.cartService.capNhatSoLuongTrongGio(
            req.user.taiKhoanId,
            bienTheId,
            duLieu,
        );
    }

    // 5. Xóa 1 sản phẩm khỏi giỏ hàng: DELETE /cart/items/:bienTheId
    @Delete('items/:bienTheId')
    async xoaSanPhamKhoiGio(
        @Req() req: RequestCoNguoiDung,
        @Param('bienTheId') bienTheId: string,
    ) {
        return this.cartService.xoaSanPhamKhoiGio(
            req.user.taiKhoanId,
            bienTheId,
        );
    }

    // 6. Làm trống toàn bộ giỏ hàng: DELETE /cart
    @Delete()
    async xoaToanBoGioHang(@Req() req: RequestCoNguoiDung) {
        return this.cartService.xoaToanBoGioHang(req.user.taiKhoanId);
    }
}

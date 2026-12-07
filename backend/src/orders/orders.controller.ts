import {
    Body,
    Controller,
    Get,
    Param,
    Patch,
    Post,
    Req,
    UseGuards,
} from '@nestjs/common';
import { VaiTro } from '@prisma/client';
import { OrdersService } from './orders.service.js';
import { OrdersAdminService } from './orders-admin.service.js';
import { GhnService } from './ghn.service.js';
import {
    CalculateShippingDto,
    CancelOrderRequestDto,
    CreateOrderDto,
    HandleCancelRequestAdminDto,
    UpdateOrderStatusDto,
    UpdatePaymentDto,
} from './dto/order.dto.js';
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

@Controller('orders')
@UseGuards(JwtAuthGuard, RolesGuard)
export class OrdersController {
    constructor(
        private readonly ordersService: OrdersService,
        private readonly ordersAdminService: OrdersAdminService,
        private readonly ghnService: GhnService,
    ) { }

    // 0. Tính phí vận chuyển trực tiếp qua API GHN Sandbox: POST /orders/calculate-shipping
    @Post('calculate-shipping')
    async tinhPhiVanChuyen(@Body() duLieu: CalculateShippingDto) {
        const ketQua = await this.ghnService.tinhPhiVanChuyenGhn({
            toDistrictId: duLieu.maQuanGhn,
            toWardCode: duLieu.maPhuongGhn,
            weight: duLieu.khoiLuongGram,
            insuranceValue: duLieu.giaTriHang,
        });
        return ketQua;
    }

    // 1. Khách hàng Đặt hàng mới: POST /orders
    @Post()
    async taoDonHangMoi(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: CreateOrderDto,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ipKhach =
            (req.headers['x-forwarded-for'] as string) ||
            req.socket?.remoteAddress ||
            '127.0.0.1';
        const ketQua = await this.ordersService.taoDonHangMoi(
            taiKhoanId,
            duLieu,
            ipKhach,
        );
        return ketQua;
    }

    // 2. Lấy danh sách đơn hàng của Khách hàng hiện tại: GET /orders/my-orders
    @Get('my-orders')
    async layDanhSachDonCuaKhach(@Req() req: RequestCoNguoiDung) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua =
            await this.ordersService.layDanhSachDonCuaKhach(taiKhoanId);
        return ketQua;
    }

    // 3. Lấy toàn bộ đơn hàng cho Admin / Nhân viên: GET /orders/admin/all
    @Get('admin/all')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async layTatCaDonHangAdmin() {
        const ketQua = await this.ordersAdminService.layTatCaDonHangAdmin();
        return ketQua;
    }

    // 4. Xem chi tiết 1 đơn hàng: GET /orders/:id
    @Get(':id')
    async layChiTietDonHang(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const vaiTro: string = req.user.vaiTro;
        const ketQua = await this.ordersService.layChiTietDonHang(
            taiKhoanId,
            vaiTro,
            donHangId,
        );
        return ketQua;
    }

    // 5. Khách hàng Hủy đơn ngay (khi CHO_XAC_NHAN) hoặc Gửi yêu cầu xin hủy (khi DANG_CHUAN_BI / DANG_VAN_CHUYEN): PATCH /orders/:id/cancel
    @Patch(':id/cancel')
    async huyDonHangBoiKhach(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
        @Body() duLieu?: CancelOrderRequestDto,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        let lyDoGuiLen: string | undefined = undefined;
        if (duLieu !== undefined && duLieu !== null) {
            lyDoGuiLen = duLieu.lyDo;
        }
        const ketQua = await this.ordersService.huyDonHangBoiKhach(
            taiKhoanId,
            donHangId,
            lyDoGuiLen,
        );
        return ketQua;
    }

    // 6. Admin / Nhân viên chấp nhận hoặc từ chối yêu cầu xin hủy đơn của khách: PATCH /orders/admin/:id/handle-cancel-request
    @Patch('admin/:id/handle-cancel-request')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async phanHoiYeuCauHuyDonAdmin(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
        @Body() duLieu: HandleCancelRequestAdminDto,
    ) {
        const taiKhoanNhanVienId: string = req.user.taiKhoanId;
        const ketQua =
            await this.ordersAdminService.phanHoiYeuCauHuyDonAdmin(
                taiKhoanNhanVienId,
                donHangId,
                duLieu.chapNhan,
                duLieu.ghiChu,
            );
        return ketQua;
    }

    // 7. Khách hàng xác nhận "Đã nhận được hàng" (khi đơn đang DANG_VAN_CHUYEN): PATCH /orders/:id/confirm-received
    @Patch(':id/confirm-received')
    async xacNhanDaNhanHangBoiKhach(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.ordersService.xacNhanDaNhanHangBoiKhach(
            taiKhoanId,
            donHangId,
        );
        return ketQua;
    }

    // 8. Khách hàng tạo link thanh toán (hoặc thanh toán lại) qua cổng VNPay Sandbox: POST /orders/:id/vnpay-url
    @Post(':id/vnpay-url')
    async taoLinkThanhToanVnpay(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ipKhach =
            (req.headers['x-forwarded-for'] as string) ||
            req.socket?.remoteAddress ||
            '127.0.0.1';
        return this.ordersService.taoLinkThanhToanVnpayChoDon(
            taiKhoanId,
            donHangId,
            ipKhach,
        );
    }

    // 8c. Khách hàng đồng bộ trạng thái vận đơn mới nhất từ GHN Sandbox: POST /orders/:id/ghn-sync
    @Post(':id/ghn-sync')
    async dongBoTrangThaiGhnChoKhach(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        return this.ordersService.dongBoTrangThaiGhnChoKhach(
            taiKhoanId,
            donHangId,
        );
    }

    // 9. Admin / Nhân viên cập nhật trạng thái đơn hàng: PATCH /orders/admin/:id/status
    @Patch('admin/:id/status')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async capNhatTrangThaiDonAdmin(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
        @Body() duLieu: UpdateOrderStatusDto,
    ) {
        const taiKhoanNhanVienId: string = req.user.taiKhoanId;
        const ketQua = await this.ordersAdminService.capNhatTrangThaiDonAdmin(
            taiKhoanNhanVienId,
            donHangId,
            duLieu,
        );
        return ketQua;
    }

    // 9b. Admin / Nhân viên tạo vận đơn thật trên GHN Sandbox: POST /orders/admin/:id/ghn-create
    @Post('admin/:id/ghn-create')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async taoVanDonGhnAdmin(
        @Req() req: RequestCoNguoiDung,
        @Param('id') donHangId: string,
    ) {
        const taiKhoanNhanVienId: string = req.user.taiKhoanId;
        return this.ordersAdminService.taoVanDonGhnAdmin(
            taiKhoanNhanVienId,
            donHangId,
        );
    }

    // 9c. Admin / Nhân viên đồng bộ trạng thái vận đơn từ GHN Sandbox: POST /orders/admin/:id/ghn-sync
    @Post('admin/:id/ghn-sync')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async dongBoTrangThaiGhnAdmin(@Param('id') donHangId: string) {
        return this.ordersAdminService.dongBoTrangThaiGhnAdmin(donHangId);
    }

    // 10. Admin / Nhân viên cập nhật thông tin Thanh toán: PATCH /orders/admin/payments/:paymentId
    @Patch('admin/payments/:paymentId')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async capNhatThanhToanAdmin(
        @Param('paymentId') paymentId: string,
        @Body() duLieu: UpdatePaymentDto,
    ) {
        const ketQua = await this.ordersAdminService.capNhatThanhToanAdmin(
            paymentId,
            duLieu,
        );
        return ketQua;
    }
}
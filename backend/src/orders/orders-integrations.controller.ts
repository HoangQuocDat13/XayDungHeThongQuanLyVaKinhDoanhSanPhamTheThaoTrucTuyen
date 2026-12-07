import { Body, Controller, Get, Post, Query } from '@nestjs/common';
import { GhnService } from './ghn.service.js';
import { OrdersService } from './orders.service.js';

// Controller công khai cho Master Data GHN, GHN Webhook và VNPay ReturnURL / IPN
@Controller('integrations')
export class OrdersIntegrationsController {
    constructor(
        private readonly ghnService: GhnService,
        private readonly ordersService: OrdersService,
    ) { }

    // 1. Lấy danh sách Tỉnh / Thành phố chuẩn GHN: GET /integrations/ghn/provinces
    @Get('ghn/provinces')
    async layDanhSachTinhGhn() {
        return this.ghnService.layDanhSachTinh();
    }

    // 2. Lấy danh sách Quận / Huyện theo ProvinceID: GET /integrations/ghn/districts?provinceId=...
    @Get('ghn/districts')
    async layDanhSachQuanGhn(@Query('provinceId') provinceId: string) {
        return this.ghnService.layDanhSachQuan(Number(provinceId));
    }

    // 3. Lấy danh sách Phường / Xã theo DistrictID: GET /integrations/ghn/wards?districtId=...
    @Get('ghn/wards')
    async layDanhSachPhuongGhn(@Query('districtId') districtId: string) {
        return this.ghnService.layDanhSachPhuong(Number(districtId));
    }

    // 4. Endpoint Webhook nhận trạng thái đơn hàng tự động từ GHN Sandbox: POST /integrations/ghn/webhook
    @Post('ghn/webhook')
    async nhanWebhookTuGhn(@Body() payload: any) {
        const maVanDon = String(
            payload?.OrderCode || payload?.order_code || '',
        ).trim();
        const trangThaiGhn = String(
            payload?.Status || payload?.status || '',
        ).trim();
        const lyDo = payload?.Reason || payload?.Description || undefined;

        if (!maVanDon || !trangThaiGhn) {
            return {
                code: 200,
                message: 'Bỏ qua payload GHN không chứa OrderCode/Status',
            };
        }

        try {
            const ketQua = await this.ordersService.apDungTrangThaiTuGhn(
                maVanDon,
                trangThaiGhn,
                lyDo,
            );
            return {
                code: 200,
                message: ketQua.thongBao,
            };
        } catch (err: any) {
            // GHN yêu cầu trả HTTP 200 để tránh retry vô hạn với đơn test không tồn tại trong DB
            return {
                code: 200,
                message: err?.message || 'Đã ghi nhận webhook GHN',
            };
        }
    }

    // 5. Frontend gọi sau khi VNPay redirect khách về /payment/vnpay-return: GET /integrations/vnpay/verify-return
    @Get('vnpay/verify-return')
    async xacThucVnpayReturn(@Query() queryParams: Record<string, string>) {
        return this.ordersService.xuLyKetQuaVnpay(queryParams, false);
    }

    // 6. VNPay Server gọi tự động (IPN): GET /integrations/vnpay/ipn
    @Get('vnpay/ipn')
    async nhanVnpayIpn(@Query() queryParams: Record<string, string>) {
        const ketQua = await this.ordersService.xuLyKetQuaVnpay(
            queryParams,
            true,
        );
        return {
            RspCode: ketQua.rspCode,
            Message: ketQua.message,
        };
    }
}

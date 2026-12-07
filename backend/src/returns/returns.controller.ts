import {
    Body,
    Controller,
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
import { ReturnsService } from './returns.service.js';
import { CreateReturnDto, UpdateReturnStatusDto } from './dto/return.dto.js';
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

@Controller('returns')
@UseGuards(JwtAuthGuard, RolesGuard)
export class ReturnsController {
    constructor(private readonly returnsService: ReturnsService) { }

    // 1. Khách hàng gửi yêu cầu đổi/trả kèm ảnh minh chứng: POST /returns
    @Post()
    @UseInterceptors(FileInterceptor('file'))
    async taoYeuCauDoiTra(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: CreateReturnDto,
        @UploadedFile() fileMinhChung: Express.Multer.File | undefined,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.returnsService.taoYeuCauDoiTra(
            taiKhoanId,
            duLieu,
            fileMinhChung,
        );
        return ketQua;
    }

    // 2. Lấy danh sách yêu cầu đổi/trả của Khách hàng: GET /returns/my-returns
    @Get('my-returns')
    async layDanhSachDoiTraCuaKhach(@Req() req: RequestCoNguoiDung) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua =
            await this.returnsService.layDanhSachDoiTraCuaKhach(taiKhoanId);
        return ketQua;
    }

    // 3. Lấy toàn bộ yêu cầu đổi/trả cho Admin / Nhân viên: GET /returns/admin/all
    @Get('admin/all')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async layTatCaDoiTraAdmin() {
        const ketQua = await this.returnsService.layTatCaDoiTraAdmin();
        return ketQua;
    }

    // 4. Xem chi tiết 1 yêu cầu đổi/trả: GET /returns/:id
    @Get(':id')
    async layChiTietDoiTra(
        @Req() req: RequestCoNguoiDung,
        @Param('id') yeuCauId: string,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const vaiTro: string = req.user.vaiTro;
        const ketQua = await this.returnsService.layChiTietDoiTra(
            taiKhoanId,
            vaiTro,
            yeuCauId,
        );
        return ketQua;
    }

    // 5. Admin / Nhân viên cập nhật trạng thái xử lý đổi/trả: PATCH /returns/admin/:id/status
    @Patch('admin/:id/status')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async capNhatTrangThaiDoiTraAdmin(
        @Req() req: RequestCoNguoiDung,
        @Param('id') yeuCauId: string,
        @Body() duLieu: UpdateReturnStatusDto,
    ) {
        const taiKhoanNhanVienId: string = req.user.taiKhoanId;
        const ketQua = await this.returnsService.capNhatTrangThaiDoiTraAdmin(
            taiKhoanNhanVienId,
            yeuCauId,
            duLieu,
        );
        return ketQua;
    }

    // 6. Admin / Nhân viên tạo vận đơn GHN chiều ngược (thu hồi hàng hoàn từ khách về kho): POST /returns/admin/:id/ghn-pickup
    @Post('admin/:id/ghn-pickup')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async taoVanDonThuHoiGhn(
        @Req() req: RequestCoNguoiDung,
        @Param('id') yeuCauId: string,
    ) {
        return this.returnsService.taoVanDonThuHoiGhnAdmin(
            req.user.taiKhoanId,
            yeuCauId,
        );
    }

    // 7. Admin / Nhân viên đồng bộ trạng thái vận đơn thu hồi từ GHN: POST /returns/admin/:id/ghn-sync
    @Post('admin/:id/ghn-sync')
    @Roles(VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN)
    async dongBoTrangThaiThuHoiGhn(@Param('id') yeuCauId: string) {
        return this.returnsService.dongBoTrangThaiThuHoiGhnAdmin(yeuCauId);
    }
}
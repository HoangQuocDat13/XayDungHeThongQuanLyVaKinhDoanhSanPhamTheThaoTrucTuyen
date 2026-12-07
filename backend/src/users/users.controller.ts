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
import { UsersService } from './users.service.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { RolesGuard } from '../guards/roles.guard.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { CreateAddressDto } from './dto/create-address.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import type { Request } from 'express';
import { Roles } from '../guards/roles.decorator.js';
import { VaiTro } from '@prisma/client';
import { UpdateUserStatusDto } from './dto/update-user-status.dto.js';
import { UpdateUserRoleDto } from './dto/update-user-role.dto.js';
import { AdminCreateUserDto } from './dto/admin-create-user.dto.js';

interface RequestCoNguoiDung extends Request {
    user: {
        taiKhoanId: string;
        email: string;
        vaiTro: string;
    };
}

@Controller('users')
@UseGuards(JwtAuthGuard, RolesGuard)
export class UsersController {
    constructor(private readonly usersService: UsersService) { }

    // 1. Lấy thông tin hồ sơ cá nhân và sổ địa chỉ: GET /api/users/profile
    @Get('profile')
    async layHoSoCaNhan(@Req() req: RequestCoNguoiDung) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.layHoSoCaNhan(taiKhoanId);
        return ketQua;
    }

    // 2. Cập nhật thông tin cá nhân & chỉ số thể chất: PATCH /api/users/profile
    @Patch('profile')
    async capNhatHoSoCaNhan(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: UpdateProfileDto,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.capNhatHoSoCaNhan(taiKhoanId, duLieu);
        return ketQua;
    }

    // 3. Upload và thay đổi ảnh đại diện: POST /api/users/profile/avatar
    @Post('profile/avatar')
    @UseInterceptors(FileInterceptor('file'))
    async capNhatAnhDaiDien(
        @Req() req: RequestCoNguoiDung,
        @UploadedFile() fileAnh: Express.Multer.File | undefined,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.capNhatAnhDaiDien(taiKhoanId, fileAnh);
        return ketQua;
    }

    // 4. Thêm địa chỉ nhận hàng mới: POST /api/users/addresses
    @Post('addresses')
    async themDiaChiMoi(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: CreateAddressDto,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.themDiaChiMoi(taiKhoanId, duLieu);
        return ketQua;
    }

    // 5. Đặt địa chỉ mặc định: PATCH /api/users/addresses/:id/default
    @Patch('addresses/:id/default')
    async datDiaChiMacDinh(
        @Req() req: RequestCoNguoiDung,
        @Param('id') diaChiId: string,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.datDiaChiMacDinh(taiKhoanId, diaChiId);
        return ketQua;
    }

    // 5b. Cập nhật thông tin địa chỉ nhận hàng: PATCH /api/users/addresses/:id
    @Patch('addresses/:id')
    async capNhatDiaChi(
        @Req() req: RequestCoNguoiDung,
        @Param('id') diaChiId: string,
        @Body() duLieu: CreateAddressDto,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.capNhatDiaChi(taiKhoanId, diaChiId, duLieu);
        return ketQua;
    }

    // 6. Xóa địa chỉ nhận hàng: DELETE /api/users/addresses/:id
    @Delete('addresses/:id')
    async xoaDiaChi(
        @Req() req: RequestCoNguoiDung,
        @Param('id') diaChiId: string,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.xoaDiaChi(taiKhoanId, diaChiId);
        return ketQua;
    }

    // 7. Đổi mật khẩu: PATCH /api/users/change-password
    @Patch('change-password')
    async doiMatKhau(
        @Req() req: RequestCoNguoiDung,
        @Body() duLieu: ChangePasswordDto,
    ) {
        const taiKhoanId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.doiMatKhau(taiKhoanId, duLieu);
        return ketQua;
    }
    // 8. Lấy danh sách toàn bộ người dùng: GET /users/admin/all
    @Get('admin/all')
    @Roles(VaiTro.QUAN_TRI_VIEN)
    async layDanhSachNguoiDungChoAdmin() {
        const ketQua = await this.usersService.layDanhSachNguoiDungChoAdmin();
        return ketQua;
    }
    // 9. Khóa / Mở khóa tài khoản: PATCH /users/admin/:id/status
    @Patch('admin/:id/status')
    @Roles(VaiTro.QUAN_TRI_VIEN)
    async capNhatTrangThaiTaiKhoan(
        @Req() req: RequestCoNguoiDung,
        @Param('id') idTaiKhoanCanCapNhat: string,
        @Body() duLieu: UpdateUserStatusDto,
    ) {
        const adminId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.capNhatTrangThaiTaiKhoan(
            adminId,
            idTaiKhoanCanCapNhat,
            duLieu.trangThai,
        );
        return ketQua;
    }
    // 10. Đổi vai trò tài khoản: PATCH /users/admin/:id/role
    @Patch('admin/:id/role')
    @Roles(VaiTro.QUAN_TRI_VIEN)
    async capNhatVaiTroTaiKhoan(
        @Req() req: RequestCoNguoiDung,
        @Param('id') idTaiKhoanCanCapNhat: string,
        @Body() duLieu: UpdateUserRoleDto,
    ) {
        const adminId: string = req.user.taiKhoanId;
        const ketQua = await this.usersService.capNhatVaiTroTaiKhoan(
            adminId,
            idTaiKhoanCanCapNhat,
            duLieu.vaiTro,
        );
        return ketQua;
    }

    // 11. Admin tạo tài khoản mới (Nhân viên / Quản trị viên / Khách hàng): POST /users/admin/create
    @Post('admin/create')
    @Roles(VaiTro.QUAN_TRI_VIEN)
    async taoTaiKhoanBoiAdmin(@Body() duLieu: AdminCreateUserDto) {
        const ketQua = await this.usersService.taoTaiKhoanBoiAdmin(duLieu);
        return ketQua;
    }
}
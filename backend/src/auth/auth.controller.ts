import { Body, Controller, HttpCode, HttpStatus, Post, Req, UseGuards } from '@nestjs/common';
import { AuthService } from './auth.service.js';
import { RegisterDto } from './dto/register.dto.js';
import { LoginDto } from './dto/login.dto.js';
import { JwtAuthGuard } from '../guards/jwt-auth.guard.js';
import { request } from 'http';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto.js';

@Controller('auth')
export class AuthController {
    constructor(private readonly authService: AuthService) { }
    @Post('register')
    @HttpCode(HttpStatus.CREATED)
    async dangKy(@Body() duLieuDangKy: RegisterDto) {
        const ketQua = await this.authService.dangKy(duLieuDangKy);
        return ketQua;
    }

    @Post('login')
    @HttpCode(HttpStatus.OK)
    async dangNhap(@Body() duLieuDangNhap: LoginDto) {
        const ketQua = await this.authService.dangNhap(duLieuDangNhap);
        return ketQua;
    }

    @Post('google')
    @HttpCode(HttpStatus.OK)
    async dangNhapBangGoogle(@Body() duLieuGoogle: GoogleLoginDto) {
        const ketQua = await this.authService.dangNhapBangGoogle(duLieuGoogle);
        return ketQua;
    }

    @UseGuards(JwtAuthGuard)
    @Post('logout')
    @HttpCode(HttpStatus.OK)
    async dangXuat(@Req() request: any) {

        const tokenHienTai: string = request.user.tokenHienTai;
        const thoiDiemHetHanToken: number | undefined = request.user.thoiDiemHetHanToken;
        const ketQua = await this.authService.dangXuat(tokenHienTai, thoiDiemHetHanToken);
        return ketQua;
    }

    @UseGuards(JwtAuthGuard)
    @Post('profile')
    @HttpCode(HttpStatus.OK)
    async layThongTinCaNhan(@Req() request: any) {
        return {
            thongBao: 'Lấy thông tin người dùng thành công',
            nguoiDung: {
                taiKhoanId: request.user.taiKhoanId,
                email: request.user.email,
                vaiTro: request.user.vaiTro,
                phuongThuc: request.user.phuongThuc,
                hoSo: request.user.nguoiDung,
            },
        };
    }
    @Post('forgot-password')
    @HttpCode(HttpStatus.OK)
    async yeuCauKhoiPhucMatKhau(@Body() duLieu: ForgotPasswordDto) {
        const ketQua = await this.authService.yeuCauKhoiPhucMatKhau(duLieu);
        return ketQua;
    }
    @Post('reset-password')
    @HttpCode(HttpStatus.OK)
    async datLaiMatKhauMoi(@Body() duLieu: ResetPasswordDto) {
        const ketQua = await this.authService.datLaiMatKhauMoi(duLieu);
        return ketQua;
    }
}

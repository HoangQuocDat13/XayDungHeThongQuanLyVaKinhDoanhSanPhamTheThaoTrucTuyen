import { BadRequestException, ConflictException, ForbiddenException, Inject, Injectable, UnauthorizedException, NotFoundException, InternalServerErrorException } from '@nestjs/common';
import { OAuth2Client } from 'google-auth-library';
import { UsersService } from '../users/users.service.js';
import { JwtService } from '@nestjs/jwt';
import { CACHE_MANAGER } from '@nestjs/cache-manager';
import type { Cache } from 'cache-manager';
import { RegisterDto } from './dto/register.dto.js';
import * as bcrypt from 'bcryptjs';
import { PhuongThucDangNhap } from '@prisma/client';
import { LoginDto } from './dto/login.dto.js';
import { GoogleLoginDto } from './dto/google-login.dto.js';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/forgot-password.dto.js';
import { PrismaService } from '../prisma/prisma.service.js';
import * as nodemailer from 'nodemailer';
@Injectable()
export class AuthService {
    private googleClient: OAuth2Client;
    constructor(
        private readonly usersService: UsersService,
        private readonly jwtService: JwtService,
        private readonly prisma: PrismaService,
        @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    ) {
        //Khoi tao Google OAuth2 Client de xac thuc idToken voi may chu Google
        const googleClientId: string | undefined = process.env.GOOGLE_CLIENT_ID;
        this.googleClient = new OAuth2Client(googleClientId);
    }
    //Dang ky tai khoan he thong
    async dangKy(duLieuDangKy: RegisterDto) {
        const emailDangKy: string = duLieuDangKy.email.trim().toLowerCase();
        const hoTenDangKy: string = duLieuDangKy.hoTen.trim();

        let soDienThoaiDangKy: string | null = null;
        if (duLieuDangKy.soDienThoai !== undefined && duLieuDangKy.soDienThoai !== '') {
            soDienThoaiDangKy = duLieuDangKy.soDienThoai.trim();
        }

        //Kiem tra email da ton tai chua
        const taiKhoanTrungEmail = await this.usersService.timTaiKhoanTheoEmail(emailDangKy);
        if (taiKhoanTrungEmail) {
            throw new ConflictException('Địa chỉ Email đã được sử dụng');
        }
        const soVongMaHoa: number = 10;
        const matKhauDaMaHoa: string = await bcrypt.hash(duLieuDangKy.matKhau, soVongMaHoa);
        const ketQuaTao = await this.usersService.taoTaiKhoanVaNguoiDung({
            email: emailDangKy,
            matKhauDaMaHoa: matKhauDaMaHoa,
            phuongThuc: PhuongThucDangNhap.HE_THONG,
            hoTen: hoTenDangKy,
            soDienThoai: soDienThoaiDangKy,
            anhDaiDien: null,
        });
        //Tao JWT Access Token de nguoi dung dang nhap luon sau khi dang ky thanh cong
        const payLoadToken = {
            sub: ketQuaTao.taiKhoan.id,
            email: ketQuaTao.taiKhoan.email,
            vaiTro: ketQuaTao.taiKhoan.vaiTro,
        };
        const accessToken: string = await this.jwtService.signAsync(payLoadToken);
        return {
            thongBao: 'Đăng ký tài khoản thành công',
            accessToken: accessToken,
            nguoiDung: {
                taiKhoanId: ketQuaTao.taiKhoan.id,
                nguoiDungId: ketQuaTao.nguoiDung.id,
                email: ketQuaTao.taiKhoan.email,
                hoTen: ketQuaTao.nguoiDung.hoTen,
                soDienThoai: ketQuaTao.nguoiDung.soDienThoai,
                anhDaiDien: ketQuaTao.nguoiDung.anhDaiDien,
                vaiTro: ketQuaTao.taiKhoan.vaiTro,
                phuongThuc: ketQuaTao.taiKhoan.phuongThuc,
            }
        };
    }
    //Dang nhap bang Email va mat khau
    async dangNhap(duLieuDangNhap: LoginDto) {
        const emailNhapVao: string = duLieuDangNhap.email.trim().toLowerCase();
        const matKhauNhapVao: string = duLieuDangNhap.matKhau;
        const taiKhoan = await this.usersService.timTaiKhoanTheoEmail(emailNhapVao);
        if (taiKhoan === null) {
            throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
        }
        if (taiKhoan.trangThai === false) {
            throw new ForbiddenException('Tài khoản đã bị khóa');
        }
        if (taiKhoan.matKhau === null) {
            throw new BadRequestException(
                'Tài khoản này được tạo bằng Google. Vui lòng chọn chức năng Đăng nhập bằng Google.',
            );
        }
        const matKhauKhop: boolean = await bcrypt.compare(matKhauNhapVao, taiKhoan.matKhau);
        if (matKhauKhop === false) {
            throw new UnauthorizedException('Email hoặc mật khẩu không chính xác');
        }
        //Tao JWT Access Token 
        const payLoadToken = {
            sub: taiKhoan.id,
            email: taiKhoan.email,
            vaiTro: taiKhoan.vaiTro,
        };
        const accessToken: string = await this.jwtService.signAsync(payLoadToken);
        return {
            thongBao: 'Đăng nhập thành công',
            accessToken: accessToken,
            nguoiDung: {
                taiKhoanId: taiKhoan.id,
                nguoiDungId: taiKhoan.nguoiDung !== null ? taiKhoan.nguoiDung.id : null,
                email: taiKhoan.email,
                hoTen: taiKhoan.nguoiDung !== null ? taiKhoan.nguoiDung.hoTen : '',
                soDienThoai: taiKhoan.nguoiDung !== null ? taiKhoan.nguoiDung.soDienThoai : null,
                anhDaiDien: taiKhoan.nguoiDung !== null ? taiKhoan.nguoiDung.anhDaiDien : null,
                vaiTro: taiKhoan.vaiTro,
                phuongThuc: taiKhoan.phuongThuc,
            },
        };
    }
    //Dang nhap/ dang ky bang tai khoan Google
    async dangNhapBangGoogle(duLieuGoogle: GoogleLoginDto) {
        const googleClientId: string | undefined = process.env.GOOGLE_CLIENT_ID;
        if (googleClientId === undefined || googleClientId === '') {
            throw new BadRequestException('Hệ thống chưa cấu hình GOOGLE_CLIENT_ID');
        }
        //Xac thuc idToken truc tiep voi may chu Google
        let thongTinTuGoogle;
        try {
            const ticket = await this.googleClient.verifyIdToken({
                idToken: duLieuGoogle.idToken,
                audience: googleClientId,
            });
            thongTinTuGoogle = ticket.getPayload();
        } catch (error) {
            throw new UnauthorizedException('Mã xác thực Google không hợp lệ hoặc đã hết hạn');
        }
        //Kiem tra tinh hop le cua du lieu tra ve tu Google
        if (thongTinTuGoogle === undefined || thongTinTuGoogle.email === undefined) {
            throw new UnauthorizedException('Không thể xác minh thông tin tài khoản Google');
        }
        if (thongTinTuGoogle.email_verified !== true) {
            throw new UnauthorizedException('Tài khoản Google của bạn chưa được xác minh Email');
        }
        const emailGoogle: string = thongTinTuGoogle.email.trim().toLowerCase();
        let hoTenGoogle: string = 'Người dùng Google';
        if (thongTinTuGoogle.name !== undefined && thongTinTuGoogle.name.trim() !== '') {
            hoTenGoogle = thongTinTuGoogle.name.trim();
        }
        let anhDaiDienGoogle: string | null = null;
        if (thongTinTuGoogle.picture !== undefined && thongTinTuGoogle.picture.trim() !== '') {
            anhDaiDienGoogle = thongTinTuGoogle.picture.trim();
        }
        //Kiem tra Email da co trong db hay chua
        const taiKhoanHienCo = await this.usersService.timTaiKhoanTheoEmail(emailGoogle);
        let idTaiKhoan: string;
        let emailTaiKhoan: string;
        let vaiTroTaiKhoan: string;
        let phuongThucTaiKhoan: string;
        let idNguoiDung: string | null;
        let hoTenNguoiDung: string;
        let soDienThoaiNguoiDung: string | null;
        let anhDaiDienNguoiDung: string | null;
        if (taiKhoanHienCo === null) {
            //Neu chua co tai khoan thi dang ky voi phuong thuc Google
            const ketQuaTaoMoi = await this.usersService.taoTaiKhoanVaNguoiDung({
                email: emailGoogle,
                matKhauDaMaHoa: null,
                phuongThuc: PhuongThucDangNhap.GOOGLE,
                hoTen: hoTenGoogle,
                soDienThoai: null,
                anhDaiDien: anhDaiDienGoogle,
            });
            idTaiKhoan = ketQuaTaoMoi.taiKhoan.id;
            emailTaiKhoan = ketQuaTaoMoi.taiKhoan.email;
            vaiTroTaiKhoan = ketQuaTaoMoi.taiKhoan.vaiTro;
            phuongThucTaiKhoan = ketQuaTaoMoi.taiKhoan.phuongThuc;
            idNguoiDung = ketQuaTaoMoi.nguoiDung.id;
            hoTenNguoiDung = ketQuaTaoMoi.nguoiDung.hoTen;
            soDienThoaiNguoiDung = ketQuaTaoMoi.nguoiDung.soDienThoai;
            anhDaiDienNguoiDung = ketQuaTaoMoi.nguoiDung.anhDaiDien;
        } else {
            //Da co tai khoan
            if (taiKhoanHienCo.trangThai === false) {
                throw new ForbiddenException('Tài khoản của bạn đã bị khóa');
            }
            idTaiKhoan = taiKhoanHienCo.id;
            emailTaiKhoan = taiKhoanHienCo.email;
            vaiTroTaiKhoan = taiKhoanHienCo.vaiTro;
            phuongThucTaiKhoan = taiKhoanHienCo.phuongThuc;
            if (taiKhoanHienCo.nguoiDung != null) {
                idNguoiDung = taiKhoanHienCo.nguoiDung.id;
                hoTenNguoiDung = taiKhoanHienCo.nguoiDung.hoTen;
                soDienThoaiNguoiDung = taiKhoanHienCo.nguoiDung.soDienThoai;
                if (taiKhoanHienCo.nguoiDung.anhDaiDien !== null && taiKhoanHienCo.nguoiDung.anhDaiDien !== '') {
                    anhDaiDienNguoiDung = taiKhoanHienCo.nguoiDung.anhDaiDien;
                } else {
                    anhDaiDienNguoiDung = anhDaiDienGoogle;
                }
            }
            else {
                idNguoiDung = null;
                hoTenNguoiDung = hoTenGoogle;
                soDienThoaiNguoiDung = null;
                anhDaiDienNguoiDung = anhDaiDienGoogle;
            }
        }
        //Cap JWT Access Token cua he thong
        const payLoadToken = {
            sub: idTaiKhoan,
            email: emailTaiKhoan,
            vaiTro: vaiTroTaiKhoan,
        };
        const accessToken: string = await this.jwtService.signAsync(payLoadToken);
        return {
            thongBao: 'Đăng nhập bằng Google thành công',
            accessToken: accessToken,
            nguoiDung: {
                taiKhoanId: idTaiKhoan,
                nguoiDungId: idNguoiDung,
                email: emailTaiKhoan,
                hoTen: hoTenNguoiDung,
                soDienThoai: soDienThoaiNguoiDung,
                anhDaiDien: anhDaiDienNguoiDung,
                vaiTro: vaiTroTaiKhoan,
                phuongThuc: phuongThucTaiKhoan,
            },
        };
    }
    //Dang Xuat
    async dangXuat(tokenHienTai: string, thoiDiemHetHanToken: number | undefined) {
        //Tinh thoi gian con lai cua Token (mili-giay)
        const thoiGianHienTaiGiay: number = Math.floor(Date.now() / 1000);
        let thoiGianConLaiMs: number = 7200 * 1000;//Mac dinh 2h neu khong doc duoc exp
        if (thoiDiemHetHanToken !== undefined) {
            const soGiayConLai: number = thoiDiemHetHanToken - thoiGianHienTaiGiay;
            if (soGiayConLai > 0) {
                thoiGianConLaiMs = soGiayConLai * 1000;
            } else {
                thoiGianConLaiMs = 1000;
            }
        }
        //Luu token vao bo nho cache blacklist cho den khi token tu het han
        const khoaBlacklist: string = 'blacklist_token: ' + tokenHienTai;
        await this.cacheManager.set(khoaBlacklist, 'da_dang_xuat', thoiGianConLaiMs);
        return {
            thongBao: 'Đăng xuất thành công'
        };
    }
    //Yeu cau ma OTP khoi phuc mat khau
    // Yêu cầu mã OTP khôi phục mật khẩu và gửi về Gmail người dùng
    async yeuCauKhoiPhucMatKhau(duLieu: ForgotPasswordDto) {
        const emailChuanHoa: string = duLieu.email.trim().toLowerCase();
        const taiKhoan = await this.usersService.timTaiKhoanTheoEmail(emailChuanHoa);
        if (taiKhoan === null) {
            throw new NotFoundException('Không tìm thấy tài khoản nào đăng ký với địa chỉ Email này');
        }
        if (taiKhoan.phuongThuc === PhuongThucDangNhap.GOOGLE && taiKhoan.matKhau === null) {
            throw new BadRequestException(
                'Tài khoản này đăng nhập bằng Google nên không sử dụng mật khẩu hệ thống',
            );
        }

        const mailUser: string | undefined = process.env.MAIL_USER;
        const mailPass: string | undefined = process.env.MAIL_PASS;
        if (!mailUser || !mailPass) {
            throw new InternalServerErrorException(
                'Hệ thống chưa cấu hình MAIL_USER và MAIL_PASS trong file .env để gửi email',
            );
        }

        // Sinh mã OTP 6 chữ số ngẫu nhiên (từ 100000 đến 999999)
        const maOtpNgauNhien: string = String(
            Math.floor(100000 + Math.random() * 900000),
        );

        // Băm (hash) mã OTP trước khi lưu vào cột maKhoiPhucMatKhau trong Database
        const soVongSalt: number = 10;
        const maOtpDaMaHoa: string = await bcrypt.hash(maOtpNgauNhien, soVongSalt);

        // Thời hạn hiệu lực của mã OTP là 15 phút kể từ hiện tại
        const thoiHan15Phut = new Date(Date.now() + 15 * 60 * 1000);

        await this.prisma.taiKhoan.update({
            where: {
                id: taiKhoan.id,
            },
            data: {
                maKhoiPhucMatKhau: maOtpDaMaHoa,
                thoiHanKhoiPhuc: thoiHan15Phut,
            },
        });

        // Khởi tạo bộ gửi thư qua dịch vụ Gmail SMTP
        const transporter = nodemailer.createTransport({
            service: 'gmail',
            auth: {
                user: mailUser.trim(),
                pass: mailPass.replace(/\s+/g, ''),
            },
        });

        const tenNguoiNhan: string = taiKhoan.nguoiDung ? taiKhoan.nguoiDung.hoTen : emailChuanHoa;

        const noiDungHtml: string =
            '<div style="font-family: Arial, sans-serif; max-width: 520px; margin: 0 auto; padding: 24px; border: 1px solid #e2e8f0; border-radius: 16px;">' +
            '<h2 style="color: #0d9488; margin-top: 0;">SportZone - Khôi phục mật khẩu</h2>' +
            '<p>Xin chào <strong>' + tenNguoiNhan + '</strong>,</p>' +
            '<p>Chúng tôi nhận được yêu cầu đặt lại mật khẩu cho tài khoản liên kết với địa chỉ email này.</p>' +
            '<p>Mã xác nhận OTP gồm 6 chữ số của bạn là:</p>' +
            '<div style="background-color: #f0fdfa; border: 1px dashed #0d9488; border-radius: 12px; padding: 16px; text-align: center; margin: 20px 0;">' +
            '<span style="font-size: 28px; font-weight: bold; letter-spacing: 6px; color: #0f766e;">' + maOtpNgauNhien + '</span>' +
            '</div>' +
            '<p style="color: #64748b; font-size: 13px;">Mã xác nhận này có hiệu lực trong vòng <strong>15 phút</strong>. Tuyệt đối không chia sẻ mã này cho bất kỳ ai.</p>' +
            '</div>';

        try {
            await transporter.sendMail({
                from: '"SportZone Support" <' + mailUser.trim() + '>',
                to: emailChuanHoa,
                subject: '[SportZone] Mã OTP khôi phục mật khẩu của bạn',
                html: noiDungHtml,
            });
        } catch (error) {
            console.error('Lỗi gửi email OTP:', error);
            throw new InternalServerErrorException(
                'Không thể gửi email xác nhận. Vui lòng kiểm tra lại cấu hình MAIL_USER và MAIL_PASS trong file .env',
            );
        }

        return {
            thongBao: 'Mã xác thực OTP đã được gửi đến hộp thư Gmail của bạn!',
            email: emailChuanHoa,
        };
    }
    // Xác thực mã OTP và Đặt lại mật khẩu mới: POST /auth/reset-password
    async datLaiMatKhauMoi(duLieu: ResetPasswordDto) {
        const emailChuanHoa: string = duLieu.email.trim().toLowerCase();
        const taiKhoan = await this.usersService.timTaiKhoanTheoEmail(emailChuanHoa);
        if (taiKhoan === null) {
            throw new NotFoundException('Không tìm thấy tài khoản với địa chỉ Email này');
        }
        if (
            taiKhoan.maKhoiPhucMatKhau === null ||
            taiKhoan.thoiHanKhoiPhuc === null
        ) {
            throw new BadRequestException(
                'Tài khoản này chưa có yêu cầu khôi phục mật khẩu nào',
            );
        }
        // Kiểm tra xem mã OTP đã quá hạn 15 phút chưa
        const thoiDiemHienTai = new Date();
        if (thoiDiemHienTai > new Date(taiKhoan.thoiHanKhoiPhuc)) {
            throw new BadRequestException(
                'Mã xác nhận OTP đã hết hạn (quá 15 phút). Vui lòng yêu cầu mã mới!',
            );
        }
        // Đối chiếu mã OTP người dùng nhập với bản băm trong Database
        const khopMaOtp: boolean = await bcrypt.compare(
            duLieu.maOtp.trim(),
            taiKhoan.maKhoiPhucMatKhau,
        );
        if (khopMaOtp === false) {
            throw new BadRequestException('Mã xác nhận OTP không chính xác');
        }
        // Mã hóa mật khẩu mới và xóa mã khôi phục đã dùng
        const soVongSalt: number = 10;
        const matKhauMoiDaMaHoa: string = await bcrypt.hash(
            duLieu.matKhauMoi,
            soVongSalt,
        );
        await this.prisma.taiKhoan.update({
            where: {
                id: taiKhoan.id,
            },
            data: {
                matKhau: matKhauMoiDaMaHoa,
                maKhoiPhucMatKhau: null,
                thoiHanKhoiPhuc: null,
            },
        });
        return {
            thongBao: 'Đặt lại mật khẩu mới thành công! Bạn có thể đăng nhập ngay bây giờ.',
        };
    }
}

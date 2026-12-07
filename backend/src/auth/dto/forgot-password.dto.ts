import { IsEmail, IsNotEmpty, IsString, MinLength } from 'class-validator';

export class ForgotPasswordDto {
    @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ Email của bạn' })
    @IsEmail({}, { message: 'Địa chỉ Email không đúng định dạng' })
    email!: string;
}

export class ResetPasswordDto {
    @IsNotEmpty({ message: 'Địa chỉ Email không được để trống' })
    @IsEmail({}, { message: 'Địa chỉ Email không đúng định dạng' })
    email!: string;

    @IsNotEmpty({ message: 'Vui lòng nhập mã xác nhận OTP 6 chữ số' })
    @IsString({ message: 'Mã OTP phải là chuỗi ký tự' })
    maOtp!: string;

    @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu mới' })
    @IsString({ message: 'Mật khẩu mới phải là chuỗi ký tự' })
    @MinLength(6, { message: 'Mật khẩu mới phải có ít nhất 6 ký tự' })
    matKhauMoi!: string;
}
import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength, MinLength } from 'class-validator';

export class RegisterDto {
    @IsNotEmpty({ message: 'Email không được để trống' })
    @IsEmail({}, { message: 'Định dạng Email không hợp lệ' })
    email!: string;

    @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
    @IsString({ message: 'Mật khẩu phải là chuỗi ký tự' })
    @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
    @MaxLength(50, { message: 'Mật khẩu không được vượt quá 50 ký tự' })
    matKhau!: string;

    @IsNotEmpty({ message: 'Họ tên không được để trống' })
    @IsString({ message: 'Họ tên phải là chuỗi ký tự' })
    @MinLength(2, { message: 'Họ tên phải có ít nhất 2 ký tự' })
    @MaxLength(100, { message: 'Họ tên không được vượt quá 100 ký tự' })
    hoTen!: string;

    @IsOptional()
    @IsString({ message: 'Số điện thoại phải là chuỗi ký tự' })
    @Matches(/^(0|\+84)[0-9]{9}$/, {
        message: 'Số điện thoại không đúng định dạng Việt Nam (10 chữ số)',
    })
    soDienThoai?: string;
}

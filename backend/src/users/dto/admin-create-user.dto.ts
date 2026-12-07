import {
    IsEmail,
    IsEnum,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    MinLength,
} from 'class-validator';
import { VaiTro } from '@prisma/client';

export class AdminCreateUserDto {
    @IsNotEmpty({ message: 'Họ và tên không được để trống' })
    @IsString({ message: 'Họ và tên phải là chuỗi ký tự' })
    @MaxLength(100, { message: 'Họ và tên không được vượt quá 100 ký tự' })
    hoTen!: string;

    @IsNotEmpty({ message: 'Email không được để trống' })
    @IsEmail({}, { message: 'Địa chỉ email không đúng định dạng' })
    email!: string;

    @IsNotEmpty({ message: 'Mật khẩu không được để trống' })
    @IsString({ message: 'Mật khẩu phải là chuỗi ký tự' })
    @MinLength(6, { message: 'Mật khẩu phải có ít nhất 6 ký tự' })
    matKhau!: string;

    @IsOptional()
    @IsString({ message: 'Số điện thoại phải là chuỗi ký tự' })
    @MaxLength(20, { message: 'Số điện thoại không được vượt quá 20 ký tự' })
    soDienThoai?: string | null;

    @IsNotEmpty({ message: 'Vui lòng chọn vai trò tài khoản' })
    @IsEnum(VaiTro, { message: 'Vai trò tài khoản không hợp lệ' })
    vaiTro!: VaiTro;
}

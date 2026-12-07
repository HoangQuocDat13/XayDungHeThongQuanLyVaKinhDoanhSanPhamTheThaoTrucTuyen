import { IsEmail, IsNotEmpty, IsString } from 'class-validator';

export class LoginDto {
    @IsNotEmpty({ message: 'Vui lòng nhập địa chỉ Email' })
    @IsEmail({}, { message: 'Định dạng Email không hợp lệ' })
    email!: string;

    @IsNotEmpty({ message: 'Vui lòng nhập mật khẩu' })
    @IsString({ message: 'Mật khẩu phải là chuỗi ký tự' })
    matKhau!: string;
}

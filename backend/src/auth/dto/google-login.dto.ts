import { IsNotEmpty, IsString } from 'class-validator';

export class GoogleLoginDto {
    @IsNotEmpty({ message: 'Mã xác thực Google (idToken) không được để trống' })
    @IsString({ message: 'Mã xác thực Google (idToken) phải là chuỗi ký tự' })
    idToken: string;
}
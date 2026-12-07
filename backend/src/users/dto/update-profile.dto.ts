import { IsEnum, IsNotEmpty, IsNumber, IsOptional, IsString, Max, MaxLength, Min } from 'class-validator';
import { GioiTinh } from '@prisma/client';

export class UpdateProfileDto {
    @IsNotEmpty({ message: 'Họ và tên không được để trống' })
    @IsString({ message: 'Họ và tên phải là chuỗi ký tự' })
    @MaxLength(100, { message: 'Họ và tên không được vượt quá 100 ký tự' })
    hoTen!: string;

    @IsOptional()
    @IsString({ message: 'Số điện thoại phải là chuỗi ký tự' })
    soDienThoai?: string | null;

    @IsOptional()
    @IsEnum(GioiTinh, { message: 'Giới tính chỉ nhận giá trị NAM hoặc NU' })
    gioiTinh?: GioiTinh | null;

    @IsOptional()
    @IsNumber({}, { message: 'Chiều cao phải là một số' })
    @Min(80, { message: 'Chiều cao tối thiểu là 80 cm' })
    @Max(250, { message: 'Chiều cao tối đa là 250 cm' })
    chieuCao?: number | null;

    @IsOptional()
    @IsNumber({}, { message: 'Cân nặng phải là một số' })
    @Min(20, { message: 'Cân nặng tối thiểu là 20 kg' })
    @Max(250, { message: 'Cân nặng tối đa là 250 kg' })
    canNang?: number | null;
}
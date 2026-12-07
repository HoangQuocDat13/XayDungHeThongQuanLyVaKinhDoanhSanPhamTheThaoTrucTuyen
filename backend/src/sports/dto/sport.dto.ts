import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateSportDto {
    @IsNotEmpty({ message: 'Tên môn thể thao không được để trống' })
    @IsString({ message: 'Tên môn thể thao phải là chuỗi ký tự' })
    @MaxLength(100, { message: 'Tên môn thể thao không được vượt quá 100 ký tự' })
    ten!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ngắn (slug) phải là chuỗi ký tự' })
    @MaxLength(120, { message: 'Đường dẫn ngắn không được vượt quá 120 ký tự' })
    duongDanNgan?: string;
}

export class UpdateSportDto {
    @IsNotEmpty({ message: 'Tên môn thể thao không được để trống' })
    @IsString({ message: 'Tên môn thể thao phải là chuỗi ký tự' })
    @MaxLength(100, { message: 'Tên môn thể thao không được vượt quá 100 ký tự' })
    ten!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ngắn (slug) phải là chuỗi ký tự' })
    @MaxLength(120, { message: 'Đường dẫn ngắn không được vượt quá 120 ký tự' })
    duongDanNgan?: string;
}
import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class CreateBrandDto {
    @IsNotEmpty({ message: 'Tên thương hiệu không được để trống' })
    @IsString({ message: 'Tên thương hiệu phải là chuỗi ký tự' })
    @MaxLength(100, { message: 'Tên thương hiệu không được vượt quá 100 ký tự' })
    ten!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ảnh logo phải là chuỗi ký tự' })
    anhLogo?: string;
}

export class UpdateBrandDto {
    @IsNotEmpty({ message: 'Tên thương hiệu không được để trống' })
    @IsString({ message: 'Tên thương hiệu phải là chuỗi ký tự' })
    @MaxLength(100, { message: 'Tên thương hiệu không được vượt quá 100 ký tự' })
    ten!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ảnh logo phải là chuỗi ký tự' })
    anhLogo?: string;
}
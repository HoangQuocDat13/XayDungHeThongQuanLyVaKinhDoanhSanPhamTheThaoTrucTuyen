import { IsNotEmpty, IsOptional, IsString, MaxLength } from 'class-validator';

export class SaveNewsDto {
    @IsNotEmpty({ message: 'Tiêu đề bài viết không được để trống' })
    @IsString({ message: 'Tiêu đề bài viết phải là chuỗi ký tự' })
    @MaxLength(250, { message: 'Tiêu đề bài viết không vượt quá 250 ký tự' })
    tieuDe!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ngắn (slug) phải là chuỗi ký tự' })
    duongDanNgan?: string;

    @IsNotEmpty({ message: 'Nội dung bài viết không được để trống' })
    @IsString({ message: 'Nội dung bài viết phải là chuỗi ký tự' })
    noiDung!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ảnh bìa phải là chuỗi ký tự' })
    anhBia?: string;

    @IsOptional()
    @IsString({ message: 'Mã tác giả phải là chuỗi ký tự' })
    tacGiaId?: string;
}
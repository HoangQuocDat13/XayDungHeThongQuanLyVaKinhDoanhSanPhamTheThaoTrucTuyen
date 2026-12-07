import { IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateReviewDto {
    @IsNotEmpty({ message: 'Mã sản phẩm không được để trống' })
    @IsString({ message: 'Mã sản phẩm phải là chuỗi ký tự' })
    sanPhamId!: string;

    @IsNotEmpty({ message: 'Số sao đánh giá không được để trống' })
    soSao!: string | number;

    @IsOptional()
    @IsString({ message: 'Nội dung bình luận phải là chuỗi ký tự' })
    binhLuan?: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn hình ảnh phải là chuỗi ký tự' })
    hinhAnh?: string;
}
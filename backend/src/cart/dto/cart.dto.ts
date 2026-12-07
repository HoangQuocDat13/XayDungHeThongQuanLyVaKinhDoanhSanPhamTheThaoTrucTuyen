import {
    IsArray,
    IsInt,
    IsNotEmpty,
    IsString,
    Min,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class AddCartItemDto {
    @IsNotEmpty({ message: 'Mã biến thể sản phẩm không được để trống' })
    @IsString({ message: 'Mã biến thể sản phẩm phải là chuỗi ký tự' })
    bienTheId!: string;

    @IsNotEmpty({ message: 'Số lượng không được để trống' })
    @IsInt({ message: 'Số lượng phải là số nguyên' })
    @Min(1, { message: 'Số lượng thêm vào giỏ tối thiểu là 1' })
    soLuong!: number;
}

export class UpdateCartItemDto {
    @IsNotEmpty({ message: 'Số lượng không được để trống' })
    @IsInt({ message: 'Số lượng phải là số nguyên' })
    @Min(0, { message: 'Số lượng không được âm' })
    soLuong!: number;
}

export class SyncCartDto {
    @IsArray({ message: 'Danh sách đồng bộ giỏ hàng phải là một mảng' })
    @ValidateNested({ each: true })
    @Type(() => AddCartItemDto)
    danhSachSanPham!: AddCartItemDto[];
}

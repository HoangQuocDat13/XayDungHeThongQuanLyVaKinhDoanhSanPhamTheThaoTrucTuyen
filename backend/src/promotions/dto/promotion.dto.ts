import {
    IsArray,
    IsBoolean,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    MaxLength,
    Min,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import { LoaiKhuyenMai } from '@prisma/client';

export class SavePromotionDto {
    @IsNotEmpty({ message: 'Tên chương trình khuyến mãi không được để trống' })
    @IsString({ message: 'Tên chương trình phải là chuỗi ký tự' })
    @MaxLength(150, { message: 'Tên chương trình không vượt quá 150 ký tự' })
    ten!: string;

    @IsOptional()
    @IsString({ message: 'Mã giảm giá phải là chuỗi ký tự' })
    @MaxLength(50, { message: 'Mã giảm giá không vượt quá 50 ký tự' })
    maGiamGia?: string | null;

    @IsNotEmpty({ message: 'Loại khuyến mãi không được để trống' })
    @IsEnum(LoaiKhuyenMai, {
        message: 'Loại khuyến mãi chỉ nhận PHAN_TRAM hoặc SO_TIEN',
    })
    loai!: LoaiKhuyenMai;

    @IsNotEmpty({ message: 'Giá trị giảm không được để trống' })
    @IsNumber({}, { message: 'Giá trị giảm phải là một con số' })
    @Min(1, { message: 'Giá trị giảm phải lớn hơn 0' })
    giaTri!: number;

    @IsNotEmpty({ message: 'Thời gian bắt đầu không được để trống' })
    @IsString({ message: 'Thời gian bắt đầu không hợp lệ' })
    thoiGianBatDau!: string;

    @IsNotEmpty({ message: 'Thời gian kết thúc không được để trống' })
    @IsString({ message: 'Thời gian kết thúc không hợp lệ' })
    thoiGianKetThuc!: string;

    @IsOptional()
    @IsBoolean({ message: 'Trạng thái kích hoạt phải là kiểu boolean' })
    kichHoat?: boolean;

    @IsOptional()
    @IsArray({ message: 'Danh sách mã sản phẩm áp dụng phải là một mảng' })
    @IsString({ each: true, message: 'Mỗi mã sản phẩm phải là chuỗi ký tự' })
    sanPhamIds?: string[];

    @IsOptional()
    @IsNumber({}, { message: 'Giá trị đơn tối thiểu phải là số' })
    @Min(0, { message: 'Giá trị đơn tối thiểu không được âm' })
    giaTriDonToiThieu?: number | null;

    @IsOptional()
    @IsNumber({}, { message: 'Mức giảm tối đa phải là số' })
    @Min(0, { message: 'Mức giảm tối đa không được âm' })
    giamToiDa?: number | null;

    @IsOptional()
    @IsNumber({}, { message: 'Số lượt sử dụng tối đa phải là số' })
    @Min(1, { message: 'Số lượt sử dụng tối đa phải lớn hơn 0' })
    soLuotToiDa?: number | null;
}

export class TogglePromotionDto {
    @IsNotEmpty({ message: 'Trạng thái kích hoạt không được để trống' })
    @IsBoolean({ message: 'Trạng thái kích hoạt phải là kiểu boolean' })
    kichHoat!: boolean;
}

export class CheckCouponItemDto {
    @IsOptional()
    @IsString()
    sanPhamId?: string;

    @IsOptional()
    @IsNumber()
    @Min(0)
    gia?: number;

    @IsOptional()
    @IsNumber()
    @Min(1)
    soLuong?: number;
}

export class CheckCouponDto {
    @IsNotEmpty({ message: 'Vui lòng nhập mã giảm giá' })
    @IsString({ message: 'Mã giảm giá phải là chuỗi ký tự' })
    maGiamGia!: string;

    @IsNotEmpty({ message: 'Tổng tiền tạm tính không được để trống' })
    @IsNumber({}, { message: 'Tổng tiền tạm tính phải là số' })
    @Min(0, { message: 'Tổng tiền tạm tính không hợp lệ' })
    tamTinh!: number;

    @IsOptional()
    @IsArray()
    @ValidateNested({ each: true })
    @Type(() => CheckCouponItemDto)
    danhSachSanPham?: CheckCouponItemDto[];
}
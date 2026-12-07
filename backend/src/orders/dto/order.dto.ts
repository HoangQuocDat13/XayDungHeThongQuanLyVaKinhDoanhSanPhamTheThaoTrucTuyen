import {
    IsArray,
    IsBoolean,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    Min,
    ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';
import {
    PhuongThucThanhToan,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';

export class OrderItemInputDto {
    @IsNotEmpty({ message: 'Mã biến thể sản phẩm không được để trống' })
    @IsString({ message: 'Mã biến thể sản phẩm phải là chuỗi ký tự' })
    bienTheId!: string;

    @IsNotEmpty({ message: 'Số lượng mua không được để trống' })
    @IsInt({ message: 'Số lượng mua phải là số nguyên' })
    @Min(1, { message: 'Số lượng mua tối thiểu là 1' })
    soLuong!: number;
}

export class CreateOrderDto {
    @IsNotEmpty({ message: 'Họ tên người nhận không được để trống' })
    @IsString({ message: 'Họ tên người nhận phải là chuỗi ký tự' })
    tenNguoiNhan!: string;

    @IsNotEmpty({ message: 'Số điện thoại người nhận không được để trống' })
    @IsString({ message: 'Số điện thoại người nhận phải là chuỗi ký tự' })
    soDienThoaiNhan!: string;

    @IsNotEmpty({ message: 'Địa chỉ giao hàng không được để trống' })
    @IsString({ message: 'Địa chỉ giao hàng phải là chuỗi ký tự' })
    diaChiGiaoHang!: string;

    @IsNotEmpty({ message: 'Vui lòng chọn Quận/Huyện chuẩn GHN' })
    @IsInt({ message: 'Mã Quận/Huyện GHN phải là số nguyên' })
    maQuanGhn!: number;

    @IsNotEmpty({ message: 'Vui lòng chọn Phường/Xã chuẩn GHN' })
    @IsString({ message: 'Mã Phường/Xã GHN phải là chuỗi ký tự' })
    maPhuongGhn!: string;

    @IsNotEmpty({ message: 'Vui lòng chọn phương thức thanh toán' })
    @IsEnum(PhuongThucThanhToan, {
        message: 'Phương thức thanh toán chỉ nhận COD hoặc TRUYEN_TUYEN',
    })
    phuongThucThanhToan!: PhuongThucThanhToan;

    @IsOptional()
    @IsString({ message: 'Mã giảm giá phải là chuỗi ký tự' })
    maGiamGia?: string | null;

    @IsOptional()
    @IsString({ message: 'Ghi chú đơn hàng phải là chuỗi ký tự' })
    ghiChu?: string | null;

    @IsArray({ message: 'Danh sách sản phẩm đặt mua phải là một mảng' })
    @ValidateNested({ each: true })
    @Type(() => OrderItemInputDto)
    danhSachSanPham!: OrderItemInputDto[];
}

export class UpdateOrderStatusDto {
    @IsNotEmpty({ message: 'Trạng thái đơn hàng mới không được để trống' })
    @IsEnum(TrangThaiDon, { message: 'Trạng thái đơn hàng không hợp lệ' })
    trangThai!: TrangThaiDon;

    @IsOptional()
    @IsString({ message: 'Ghi chú trạng thái phải là chuỗi ký tự' })
    ghiChu?: string | null;
}

export class UpdatePaymentDto {
    @IsNotEmpty({ message: 'Trạng thái thanh toán không được để trống' })
    @IsEnum(TrangThaiThanhToan, {
        message: 'Trạng thái thanh toán không hợp lệ',
    })
    trangThai!: TrangThaiThanhToan;

    @IsOptional()
    @IsString({ message: 'Mã giao dịch phải là chuỗi ký tự' })
    maGiaoDich?: string | null;
}

export class CalculateShippingDto {
    @IsNotEmpty({ message: 'Vui lòng chọn Quận/Huyện chuẩn GHN' })
    @IsInt({ message: 'Mã Quận/Huyện GHN phải là số nguyên' })
    maQuanGhn!: number;

    @IsNotEmpty({ message: 'Vui lòng chọn Phường/Xã chuẩn GHN' })
    @IsString({ message: 'Mã Phường/Xã GHN phải là chuỗi ký tự' })
    maPhuongGhn!: string;

    @IsOptional()
    @IsInt({ message: 'Khối lượng (gram) phải là số nguyên' })
    @Min(100)
    khoiLuongGram?: number;

    @IsOptional()
    @IsInt({ message: 'Giá trị đơn hàng phải là số nguyên' })
    @Min(0)
    giaTriHang?: number;
}
export class CancelOrderRequestDto {
    @IsOptional()
    @IsString({ message: 'Lý do hủy đơn phải là chuỗi ký tự' })
    lyDo?: string;
}

export class HandleCancelRequestAdminDto {
    @IsNotEmpty({ message: 'Vui lòng chọn quyết định chấp nhận hoặc từ chối' })
    @IsBoolean({ message: 'Quyết định phê duyệt phải là kiểu boolean' })
    chapNhan!: boolean;

    @IsOptional()
    @IsString({ message: 'Ghi chú phản hồi phải là chuỗi ký tự' })
    ghiChu?: string;
}
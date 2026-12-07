import { IsBoolean, IsInt, IsNotEmpty, IsOptional, IsString } from 'class-validator';

export class CreateAddressDto {
    @IsNotEmpty({ message: 'Họ và tên người nhận không được để trống' })
    @IsString({ message: 'Họ và tên người nhận phải là chuỗi ký tự' })
    tenNguoiNhan!: string;

    @IsNotEmpty({ message: 'Số điện thoại người nhận không được để trống' })
    @IsString({ message: 'Số điện thoại người nhận phải là chuỗi ký tự' })
    soDienThoai!: string;

    @IsNotEmpty({ message: 'Số nhà, tên đường không được để trống' })
    @IsString({ message: 'Số nhà, tên đường phải là chuỗi ký tự' })
    duong!: string;

    @IsNotEmpty({ message: 'Phường/Xã không được để trống' })
    @IsString({ message: 'Phường/Xã phải là chuỗi ký tự' })
    phuong!: string;

    @IsNotEmpty({ message: 'Quận/Huyện không được để trống' })
    @IsString({ message: 'Quận/Huyện phải là chuỗi ký tự' })
    quan!: string;

    @IsNotEmpty({ message: 'Tỉnh/Thành phố không được để trống' })
    @IsString({ message: 'Tỉnh/Thành phố phải là chuỗi ký tự' })
    thanhPho!: string;

    @IsOptional()
    @IsInt({ message: 'Mã Tỉnh/Thành GHN phải là số nguyên' })
    maTinhGhn?: number | null;

    @IsOptional()
    @IsInt({ message: 'Mã Quận/Huyện GHN phải là số nguyên' })
    maQuanGhn?: number | null;

    @IsOptional()
    @IsString({ message: 'Mã Phường/Xã GHN phải là chuỗi ký tự' })
    maPhuongGhn?: string | null;

    @IsOptional()
    @IsBoolean({ message: 'Trường mặc định phải là kiểu boolean (true/false)' })
    macDinh?: boolean;
}
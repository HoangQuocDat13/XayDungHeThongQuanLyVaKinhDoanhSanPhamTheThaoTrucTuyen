import {
    IsBoolean,
    IsEmail,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
} from 'class-validator';

export class CreateSupplierDto {
    @IsString()
    @IsNotEmpty({ message: 'Vui lòng nhập tên nhà cung cấp' })
    @MaxLength(200)
    ten!: string;

    @IsOptional()
    @IsString()
    @MaxLength(50)
    maSoThue?: string;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    soDienThoai?: string;

    @IsOptional()
    @IsEmail({}, { message: 'Email nhà cung cấp không hợp lệ' })
    email?: string;

    @IsOptional()
    @IsString()
    @MaxLength(300)
    diaChi?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    ghiChu?: string;

    @IsOptional()
    @IsBoolean()
    kichHoat?: boolean;
}

export class UpdateSupplierDto {
    @IsOptional()
    @IsString()
    @IsNotEmpty({ message: 'Tên nhà cung cấp không được để trống' })
    @MaxLength(200)
    ten?: string;

    @IsOptional()
    @IsString()
    @MaxLength(50)
    maSoThue?: string;

    @IsOptional()
    @IsString()
    @MaxLength(30)
    soDienThoai?: string;

    @IsOptional()
    @IsString()
    @MaxLength(150)
    email?: string;

    @IsOptional()
    @IsString()
    @MaxLength(300)
    diaChi?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    ghiChu?: string;

    @IsOptional()
    @IsBoolean()
    kichHoat?: boolean;
}

export class CreateImportReceiptDto {
    @IsString()
    @IsNotEmpty({ message: 'Vui lòng chọn nhà cung cấp' })
    nhaCungCapId!: string;

    @IsString()
    @IsNotEmpty({ message: 'Vui lòng nhập số hóa đơn GTGT hoặc số chứng từ' })
    @MaxLength(100)
    soHoaDon!: string;

    @IsOptional()
    @IsString()
    anhChungTu?: string;

    @IsOptional()
    @IsString()
    @MaxLength(500)
    ghiChu?: string;

    @IsString()
    @IsNotEmpty({ message: 'Vui lòng chọn ít nhất 1 biến thể sản phẩm để nhập kho' })
    chiTietJson!: string;
}

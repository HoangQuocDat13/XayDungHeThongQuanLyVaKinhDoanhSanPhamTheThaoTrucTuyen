import {
    IsBoolean,
    IsEnum,
    IsInt,
    IsNotEmpty,
    IsOptional,
    IsString,
    MaxLength,
    Min,
} from 'class-validator';
import { LoaiBienDongKho, LoaiSanPham } from '@prisma/client';

export class CreateProductDto {
    @IsNotEmpty({ message: 'Tên sản phẩm không được để trống' })
    @IsString({ message: 'Tên sản phẩm phải là chuỗi ký tự' })
    @MaxLength(200, { message: 'Tên sản phẩm không được vượt quá 200 ký tự' })
    ten!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ngắn phải là chuỗi ký tự' })
    duongDanNgan?: string;

    @IsOptional()
    @IsString({ message: 'Mô tả sản phẩm phải là chuỗi ký tự' })
    moTa?: string;

    @IsOptional()
    @IsEnum(LoaiSanPham, {
        message: 'Loại sản phẩm chỉ nhận GIAY, QUAN_AO, DUNG_CU hoặc PHU_KIEN',
    })
    loaiSanPham?: LoaiSanPham;

    @IsNotEmpty({ message: 'Vui lòng chọn môn thể thao cho sản phẩm' })
    @IsString({ message: 'Mã môn thể thao không hợp lệ' })
    monTheThaoId!: string;

    @IsNotEmpty({ message: 'Vui lòng chọn thương hiệu cho sản phẩm' })
    @IsString({ message: 'Mã thương hiệu không hợp lệ' })
    thuongHieuId!: string;

    @IsOptional()
    @IsString({ message: 'Mã nhà cung cấp không hợp lệ' })
    nhaCungCapId?: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ảnh đại diện phải là chuỗi ký tự' })
    anhDaiDien?: string;

    // Chuỗi JSON chứa mảng URL ảnh phụ giữ lại (nếu có)
    @IsOptional()
    @IsString()
    hinhAnhGiuLaiJson?: string;

    // Khi gửi qua FormData, giá trị boolean có thể là chuỗi 'true'/'false' hoặc boolean
    @IsOptional()
    anHien?: string | boolean;
}

export class UpdateProductDto {
    @IsNotEmpty({ message: 'Tên sản phẩm không được để trống' })
    @IsString({ message: 'Tên sản phẩm phải là chuỗi ký tự' })
    @MaxLength(200, { message: 'Tên sản phẩm không được vượt quá 200 ký tự' })
    ten!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ngắn phải là chuỗi ký tự' })
    duongDanNgan?: string;

    @IsOptional()
    @IsString({ message: 'Mô tả sản phẩm phải là chuỗi ký tự' })
    moTa?: string;

    @IsOptional()
    @IsEnum(LoaiSanPham, {
        message: 'Loại sản phẩm chỉ nhận GIAY, QUAN_AO, DUNG_CU hoặc PHU_KIEN',
    })
    loaiSanPham?: LoaiSanPham;

    @IsNotEmpty({ message: 'Vui lòng chọn môn thể thao cho sản phẩm' })
    @IsString({ message: 'Mã môn thể thao không hợp lệ' })
    monTheThaoId!: string;

    @IsNotEmpty({ message: 'Vui lòng chọn thương hiệu cho sản phẩm' })
    @IsString({ message: 'Mã thương hiệu không hợp lệ' })
    thuongHieuId!: string;

    @IsOptional()
    @IsString({ message: 'Mã nhà cung cấp không hợp lệ' })
    nhaCungCapId?: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ảnh đại diện phải là chuỗi ký tự' })
    anhDaiDien?: string;

    @IsOptional()
    @IsString()
    hinhAnhGiuLaiJson?: string;

    @IsOptional()
    anHien?: string | boolean;
}

export class ToggleVisibilityDto {
    @IsNotEmpty({ message: 'Trạng thái ẩn/hiện không được để trống' })
    @IsBoolean({ message: 'Trạng thái ẩn/hiện phải là kiểu boolean' })
    anHien!: boolean;
}

export class SaveVariantDto {
    @IsNotEmpty({ message: 'Mã SKU không được để trống' })
    @IsString({ message: 'Mã SKU phải là chuỗi ký tự' })
    sku!: string;

    @IsNotEmpty({ message: 'Kích cỡ không được để trống' })
    @IsString({ message: 'Kích cỡ phải là chuỗi ký tự' })
    kichCo!: string;

    @IsNotEmpty({ message: 'Màu sắc không được để trống' })
    @IsString({ message: 'Màu sắc phải là chuỗi ký tự' })
    mauSac!: string;

    @IsNotEmpty({ message: 'Giá bán không được để trống' })
    gia!: string | number;

    @IsNotEmpty({ message: 'Số lượng tồn kho không được để trống' })
    soLuongTon!: string | number;

    @IsOptional()
    @IsString({ message: 'Đường dẫn ảnh biến thể phải là chuỗi ký tự' })
    anhBienThe?: string;
}

export class AdjustStockDto {
    @IsNotEmpty({ message: 'Loại biến động kho không được để trống' })
    @IsEnum(LoaiBienDongKho, {
        message: 'Loại biến động kho chỉ nhận NHAP_KHO hoặc DIEU_CHINH',
    })
    loai!: LoaiBienDongKho;

    @IsNotEmpty({ message: 'Số lượng không được để trống' })
    @IsInt({ message: 'Số lượng phải là số nguyên' })
    @Min(0, { message: 'Số lượng không được âm' })
    soLuong!: number;

    @IsOptional()
    @IsString({ message: 'Ghi chú kho phải là chuỗi ký tự' })
    @MaxLength(250, { message: 'Ghi chú không vượt quá 250 ký tự' })
    ghiChu?: string;
}
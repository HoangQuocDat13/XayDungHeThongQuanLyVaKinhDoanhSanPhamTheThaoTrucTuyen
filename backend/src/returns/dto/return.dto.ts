import {
    IsBoolean,
    IsEnum,
    IsNotEmpty,
    IsNumber,
    IsOptional,
    IsString,
    Min,
} from 'class-validator';
import { TrangThaiDoiTra } from '@prisma/client';

export class CreateReturnDto {
    @IsNotEmpty({ message: 'Mã đơn hàng không được để trống' })
    @IsString({ message: 'Mã đơn hàng phải là chuỗi ký tự' })
    donHangId!: string;

    @IsNotEmpty({ message: 'Vui lòng nhập lý do đổi/trả hàng' })
    @IsString({ message: 'Lý do đổi/trả phải là chuỗi ký tự' })
    lyDo!: string;

    @IsOptional()
    @IsString({ message: 'Đường dẫn minh chứng phải là chuỗi ký tự' })
    minhChung?: string;

    // Chuỗi JSON chứa mảng các sản phẩm cần đổi/trả khi gửi qua FormData
    @IsNotEmpty({ message: 'Danh sách sản phẩm đổi/trả không được để trống' })
    @IsString()
    chiTietJson!: string;

    // Thông tin tài khoản ngân hàng nhận tiền hoàn (bắt buộc khi có sản phẩm Trả hàng hoàn tiền)
    @IsOptional()
    @IsString({ message: 'Tên ngân hàng phải là chuỗi ký tự' })
    tenNganHang?: string;

    @IsOptional()
    @IsString({ message: 'Số tài khoản ngân hàng phải là chuỗi ký tự' })
    soTaiKhoan?: string;

    @IsOptional()
    @IsString({ message: 'Tên chủ tài khoản phải là chuỗi ký tự' })
    chuTaiKhoan?: string;
}

export class UpdateReturnStatusDto {
    @IsNotEmpty({ message: 'Trạng thái xử lý không được để trống' })
    @IsEnum(TrangThaiDoiTra, { message: 'Trạng thái đổi/trả không hợp lệ' })
    trangThai!: TrangThaiDoiTra;

    @IsOptional()
    @IsString({ message: 'Mã nhân viên xử lý phải là chuỗi ký tự' })
    nhanVienXuLyId?: string | null;

    @IsOptional()
    @IsString({ message: 'Ghi chú phản hồi phải là chuỗi ký tự' })
    ghiChu?: string | null;

    @IsOptional()
    @IsBoolean({ message: 'Tùy chọn nhập lại kho phải là kiểu boolean' })
    daNhapLaiKho?: boolean;

    @IsOptional()
    @IsNumber({}, { message: 'Số tiền hoàn phải là một con số' })
    @Min(0, { message: 'Số tiền hoàn không được âm' })
    soTienHoan?: number | null;
}
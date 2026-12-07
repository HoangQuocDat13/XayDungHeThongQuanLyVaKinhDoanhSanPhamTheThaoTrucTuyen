import { IsBoolean, IsNotEmpty } from 'class-validator';
export class UpdateUserStatusDto {
    @IsNotEmpty({ message: 'Trạng thái tài khoản không được để trống' })
    @IsBoolean({ message: 'Trạng thái tài khoản phải là kiểu boolean (true hoặc false)' })
    trangThai!: boolean;
}
import { IsEnum, IsNotEmpty } from 'class-validator';
import { VaiTro } from '@prisma/client';

export class UpdateUserRoleDto {
    @IsNotEmpty({ message: 'Vai trò không được để trống' })
    @IsEnum(VaiTro, { message: 'Vai trò không hợp lệ' })
    vaiTro!: VaiTro;
}
import { SetMetadata } from "@nestjs/common";
import { VaiTro } from "@prisma/client";

export const KHOA_VAI_TRO = 'danh_sach_vai_tro_cho_phep';
export function Roles(...danhSachVaiTro: VaiTro[]) {
    return SetMetadata(KHOA_VAI_TRO, danhSachVaiTro);
}
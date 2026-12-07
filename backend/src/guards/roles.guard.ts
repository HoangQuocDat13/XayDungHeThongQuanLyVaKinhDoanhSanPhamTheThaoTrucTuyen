import { CanActivate, ExecutionContext, ForbiddenException, Injectable } from "@nestjs/common";
import { Reflector } from "@nestjs/core";
import { VaiTro } from "@prisma/client";
import { KHOA_VAI_TRO } from "./roles.decorator.js";

@Injectable()
export class RolesGuard implements CanActivate {
    constructor(private readonly reflector: Reflector) { }
    canActivate(context: ExecutionContext): boolean {
        //lay danh sach vai tro
        const danhSachVaiTroYeuCau = this.reflector.getAllAndOverride<VaiTro[]>(
            KHOA_VAI_TRO,
            [context.getHandler(), context.getClass()],
        );
        // Nếu API không gắn @Roles(...) thì cho phép đi qua
        if (danhSachVaiTroYeuCau === undefined || danhSachVaiTroYeuCau.length === 0) {
            return true;
        }
        // Lấy thông tin người dùng đã được JwtAuthGuard gắn vào request trước đó
        const request = context.switchToHttp().getRequest();
        const nguoiDungHienTai = request.user;
        if (nguoiDungHienTai === undefined || nguoiDungHienTai === null) {
            throw new ForbiddenException('Không xác định được quyền truy cập của người dùng');
        }
        // Kiểm tra xem vai trò của người dùng hiện tại có nằm trong danh sách được phép không
        let duocPhepTruyCap: boolean = false;
        for (let i = 0; i < danhSachVaiTroYeuCau.length; i = i + 1) {
            if (nguoiDungHienTai.vaiTro === danhSachVaiTroYeuCau[i]) {
                duocPhepTruyCap = true;
                break;
            }
        }
        if (duocPhepTruyCap === false) {
            throw new ForbiddenException(
                'Bạn không có quyền thực hiện chức năng dành cho Quản trị viên',
            );
        }
        return true;
    }

}
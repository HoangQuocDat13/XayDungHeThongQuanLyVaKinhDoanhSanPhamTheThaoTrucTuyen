import { Inject, Injectable, UnauthorizedException } from "@nestjs/common";
import { PassportStrategy } from "@nestjs/passport";
import { Strategy, ExtractJwt } from "passport-jwt";
import { UsersService } from "../../users/users.service.js";
import { CACHE_MANAGER } from "@nestjs/cache-manager";
import type { Cache } from "cache-manager";
import type { Request as Requ, Request } from "express";
//Dinh nghia cau truc du lieu ben trong JWT Payload
export interface JwtPayload {
    sub: string; //Id cua TaiKhoan
    email: string; //Email cua TaiKhoan
    vaiTro: string; //Vai tro cua TaiKhoan
    iat?: number; //Thoi diem tao token (Giay)
    exp?: number; //Thoi diem het han token (Giay)
}
@Injectable()
export class JwtStrategy extends PassportStrategy(Strategy, 'jwt') {
    constructor(
        private readonly usersService: UsersService,
        @Inject(CACHE_MANAGER) private readonly cacheManager: Cache,
    ) {
        const jwtSecret: string | undefined = process.env.JWT_SECRET;
        if (jwtSecret === undefined || jwtSecret === '') {
            throw new Error('Chưa cấu hình biến môi trường JWT_SECRET trong file .env');
        }
        super({
            //Lay token tu header Authorization, dang Bearer <token>
            jwtFromRequest: ExtractJwt.fromAuthHeaderAsBearerToken(),
            ignoreExpiration: false, //Khong bo qua kiem tra het han token
            secretOrKey: jwtSecret, //Khoa bi mat de giai
            //Cho phep truyen doi tuong request vao ham validate de lay chuoi token goc
            passReqToCallback: true,
        });
    }
    async validate(req: Request, payload: JwtPayload) {
        //Lay chuoi token goc tu header Authorization
        const authHeader: string | undefined = req.headers['authorization'];
        if (authHeader === undefined) {
            throw new UnauthorizedException('Không tìm thấy thông tin xác thực');
        }
        const cacPhanHeader: string[] = authHeader.split(' ');
        const tokenHienTai: string = cacPhanHeader[1];
        //Kiem tra xem token nay co nam trong danh sach da dang xuat hay khong
        const danhSachDangXuat: string = 'blacklist_token: ' + tokenHienTai;
        const daDangXuat = await this.cacheManager.get(danhSachDangXuat);
        if (daDangXuat !== undefined && daDangXuat !== null) {
            throw new UnauthorizedException('Phiên đăng nhập đã kết thúc. Vui lòng đăng nhập lại để tiếp tục.');
        }
        //Kiem tra tai khoan trong co so du lieu
        const taiKhoan = await this.usersService.timTaiKhoanTheoId(payload.sub);
        if (taiKhoan === null) {
            throw new UnauthorizedException('Tài khoản không tồn tại trong hệ thống');
        }
        //Kiem tra xem tai khoan co dang bi khoa hay khong
        if (taiKhoan.trangThai === false) {
            throw new UnauthorizedException('Tài khoản của bạn đã bị khóa');
        }
        //Tra ve thong tin nguoi dung, sau do NestJS se gan thong tin nay vao req.user de su dung trong cac route can xac thuc
        return {
            taiKhoanId: taiKhoan.id,
            email: taiKhoan.email,
            vaiTro: taiKhoan.vaiTro,
            phuongThuc: taiKhoan.phuongThuc,
            nguoiDung: taiKhoan.nguoiDung,
            tokenHienTai: tokenHienTai,
            thoiDiemHetHanToken: payload.exp,
        };
    }
}
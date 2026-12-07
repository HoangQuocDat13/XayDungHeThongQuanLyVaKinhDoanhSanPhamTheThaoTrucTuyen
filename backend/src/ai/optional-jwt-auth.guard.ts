import { Injectable } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';

/**
 * Guard xác thực JWT tùy chọn:
 * - Nếu người dùng đã đăng nhập (có Bearer Token hợp lệ) -> gắn req.user để AI đọc hồ sơ thể chất.
 * - Nếu là khách vãng lai (không có token hoặc token hết hạn) -> vẫn cho phép chat, req.user = null.
 */
@Injectable()
export class OptionalJwtAuthGuard extends AuthGuard('jwt') {
    handleRequest<TUser = any>(_err: any, user: TUser): TUser {
        return (user || null) as TUser;
    }
}

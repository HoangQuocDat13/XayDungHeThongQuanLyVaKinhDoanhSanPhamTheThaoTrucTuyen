import { BadRequestException, Injectable } from '@nestjs/common';
import * as crypto from 'node:crypto';

export interface KetQuaXacThucVnpay {
    hopLeChuKy: boolean;
    thanhCong: boolean;
    maDonHang: string;
    vnpTxnRef: string;
    maGiaoDichVnpay: string;
    soTien: number;
    maPhanHoi: string;
    thongBao: string;
}

@Injectable()
export class VnpayService {
    private layCauHinhVnpay() {
        const tmnCode = (process.env.VNP_TMN_CODE || '').trim();
        const hashSecret = (process.env.VNP_HASH_SECRET || '').trim();
        const vnpUrl = (
            process.env.VNP_URL ||
            'https://sandbox.vnpayment.vn/paymentv2/vpcpay.html'
        ).trim();
        const returnUrl = (
            process.env.VNP_RETURN_URL ||
            'http://localhost:3000/payment/vnpay-return'
        ).trim();

        if (!tmnCode || !hashSecret) {
            throw new BadRequestException(
                'Chưa cấu hình VNP_TMN_CODE hoặc VNP_HASH_SECRET trong file backend/.env. Vui lòng đăng ký VNPay Sandbox tại sandbox.vnpayment.vn để sử dụng thanh toán trực tuyến.',
            );
        }

        return { tmnCode, hashSecret, vnpUrl, returnUrl };
    }

    // Định dạng thời gian YYYYMMDDHHmmss theo múi giờ Việt Nam (GMT+7) theo chuẩn VNPay 2.1.0
    private dinhDangNgayGioVn(date: Date): string {
        const vnTime = new Date(date.getTime() + 7 * 60 * 60 * 1000);
        const yyyy = vnTime.getUTCFullYear();
        const mm = String(vnTime.getUTCMonth() + 1).padStart(2, '0');
        const dd = String(vnTime.getUTCDate()).padStart(2, '0');
        const hh = String(vnTime.getUTCHours()).padStart(2, '0');
        const min = String(vnTime.getUTCMinutes()).padStart(2, '0');
        const ss = String(vnTime.getUTCSeconds()).padStart(2, '0');
        return `${yyyy}${mm}${dd}${hh}${min}${ss}`;
    }

    // Chuẩn hóa và sắp xếp tham số theo đúng quy tắc của VNPay NodeJS SDK (%20 -> +)
    private sapXepVaMaHoaThamSo(
        obj: Record<string, string | number>,
    ): { queryString: string } {
        const sortedKeys = Object.keys(obj).sort();
        const parts: string[] = [];

        for (let i = 0; i < sortedKeys.length; i = i + 1) {
            const key = sortedKeys[i];
            const rawVal = obj[key];
            if (rawVal === undefined || rawVal === null || String(rawVal) === '') {
                continue;
            }
            const encodedKey = encodeURIComponent(key);
            const encodedVal = encodeURIComponent(String(rawVal)).replace(
                /%20/g,
                '+',
            );
            parts.push(`${encodedKey}=${encodedVal}`);
        }

        return { queryString: parts.join('&') };
    }

    private chuanHoaIp(rawIp?: string): string {
        if (!rawIp) return '127.0.0.1';
        const firstIp = rawIp.split(',')[0].trim();
        if (firstIp === '::1' || firstIp === '::ffff:127.0.0.1') {
            return '127.0.0.1';
        }
        if (firstIp.startsWith('::ffff:')) {
            return firstIp.replace('::ffff:', '');
        }
        return firstIp;
    }

    // 1. Tạo đường dẫn thanh toán VNPay Sandbox có chữ ký HMAC-SHA512
    taoUrlThanhToanVnpay(thamSo: {
        maDonHang: string;
        soTien: number;
        ipKhachHang?: string;
    }): { paymentUrl: string; vnpTxnRef: string } {
        const { tmnCode, hashSecret, vnpUrl, returnUrl } =
            this.layCauHinhVnpay();

        const soTienHopLe = Math.round(Number(thamSo.soTien));
        if (!Number.isFinite(soTienHopLe) || soTienHopLe <= 0) {
            throw new BadRequestException(
                'Số tiền thanh toán VNPay phải lớn hơn 0',
            );
        }

        const now = new Date();
        const expireDate = new Date(now.getTime() + 15 * 60 * 1000); // Hết hạn sau 15 phút
        // Ghép timestamp vào vnp_TxnRef để khách có thể thanh toán lại cùng 1 đơn nếu lần đầu bị hủy/lỗi
        const vnpTxnRef = `${thamSo.maDonHang}_${Date.now()}`;

        const vnpParams: Record<string, string | number> = {
            vnp_Version: '2.1.0',
            vnp_Command: 'pay',
            vnp_TmnCode: tmnCode,
            vnp_Locale: 'vn',
            vnp_CurrCode: 'VND',
            vnp_TxnRef: vnpTxnRef,
            vnp_OrderInfo: `Thanh toan don hang SportZone ${thamSo.maDonHang}`,
            vnp_OrderType: 'other',
            vnp_Amount: soTienHopLe * 100,
            vnp_ReturnUrl: returnUrl,
            vnp_IpAddr: this.chuanHoaIp(thamSo.ipKhachHang),
            vnp_CreateDate: this.dinhDangNgayGioVn(now),
            vnp_ExpireDate: this.dinhDangNgayGioVn(expireDate),
        };

        const { queryString } = this.sapXepVaMaHoaThamSo(vnpParams);
        const hmac = crypto.createHmac('sha512', hashSecret);
        const signed = hmac
            .update(Buffer.from(queryString, 'utf-8'))
            .digest('hex');

        const paymentUrl = `${vnpUrl}?${queryString}&vnp_SecureHash=${signed}`;
        return { paymentUrl, vnpTxnRef };
    }

    // 2. Xác thực chữ ký HMAC-SHA512 và kết quả trả về từ VNPay (dùng cho cả ReturnURL và IPN)
    xacThucKetQuaVnpay(
        queryParams: Record<string, any>,
    ): KetQuaXacThucVnpay {
        const { hashSecret } = this.layCauHinhVnpay();

        const vnpSecureHash = String(queryParams.vnp_SecureHash || '').trim();
        const thamSoKiemTra: Record<string, string> = {};

        for (const key of Object.keys(queryParams)) {
            if (
                key.startsWith('vnp_') &&
                key !== 'vnp_SecureHash' &&
                key !== 'vnp_SecureHashType'
            ) {
                const val = queryParams[key];
                if (val !== undefined && val !== null) {
                    thamSoKiemTra[key] = String(val);
                }
            }
        }

        const { queryString } = this.sapXepVaMaHoaThamSo(thamSoKiemTra);
        const expectedHash = crypto
            .createHmac('sha512', hashSecret)
            .update(Buffer.from(queryString, 'utf-8'))
            .digest('hex');

        let hopLeChuKy = false;
        if (
            vnpSecureHash.length === expectedHash.length &&
            vnpSecureHash.length > 0
        ) {
            hopLeChuKy = crypto.timingSafeEqual(
                Buffer.from(vnpSecureHash.toLowerCase(), 'utf-8'),
                Buffer.from(expectedHash.toLowerCase(), 'utf-8'),
            );
        }

        const vnpTxnRef = String(queryParams.vnp_TxnRef || '');
        const maDonHang = vnpTxnRef.split('_')[0] || '';
        const maGiaoDichVnpay = String(queryParams.vnp_TransactionNo || '');
        const maPhanHoi = String(queryParams.vnp_ResponseCode || '');
        const trangThaiGd = String(queryParams.vnp_TransactionStatus || '00');
        const soTien = Math.round(Number(queryParams.vnp_Amount || 0) / 100);

        const thanhCong =
            hopLeChuKy && maPhanHoi === '00' && trangThaiGd === '00';

        let thongBao = 'Thanh toán VNPay thành công!';
        if (!hopLeChuKy) {
            thongBao = 'Chữ ký bảo mật VNPay không hợp lệ (Checksum failed)';
        } else if (!thanhCong) {
            thongBao = this.layMoTaMaLoiVnpay(maPhanHoi);
        }

        return {
            hopLeChuKy,
            thanhCong,
            maDonHang,
            vnpTxnRef,
            maGiaoDichVnpay,
            soTien,
            maPhanHoi,
            thongBao,
        };
    }

    private layMoTaMaLoiVnpay(code: string): string {
        const bangLoi: Record<string, string> = {
            '00': 'Giao dịch thành công',
            '07': 'Trừ tiền thành công nhưng giao dịch bị nghi ngờ gian lận',
            '09': 'Thẻ/Tài khoản chưa đăng ký dịch vụ InternetBanking tại ngân hàng',
            '10': 'Xác thực thông tin thẻ/tài khoản không đúng quá 3 lần',
            '11': 'Đã hết hạn chờ thanh toán (15 phút). Vui lòng thực hiện lại giao dịch',
            '12': 'Thẻ/Tài khoản của khách hàng bị khóa',
            '13': 'Nhập sai mật khẩu xác thực giao dịch (OTP)',
            '24': 'Khách hàng đã hủy giao dịch thanh toán',
            '51': 'Tài khoản không đủ số dư để thực hiện giao dịch',
            '65': 'Tài khoản đã vượt quá hạn mức giao dịch trong ngày',
            '75': 'Ngân hàng thanh toán đang bảo trì',
            '79': 'Nhập sai mật khẩu thanh toán quá số lần quy định',
        };
        return (
            bangLoi[code] ||
            `Giao dịch thanh toán VNPay thất bại (Mã lỗi: ${code || 'UNKNOWN'})`
        );
    }
}

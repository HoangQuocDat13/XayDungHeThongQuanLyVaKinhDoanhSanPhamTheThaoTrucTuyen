import { BadRequestException, Injectable } from '@nestjs/common';
import { TrangThaiDon } from '@prisma/client';

export interface GhnProvince {
    ProvinceID: number;
    ProvinceName: string;
}

export interface GhnDistrict {
    DistrictID: number;
    ProvinceID: number;
    DistrictName: string;
}

export interface GhnWard {
    WardCode: string;
    DistrictID: number;
    WardName: string;
    Status?: number;
    SupportType?: number;
    RefWard?: string;
}

export interface KetQuaTinhPhiGhn {
    donViVanChuyen: string;
    phiVanChuyen: number;
    phiDichVu: number;
    phiBaoHiem: number;
    serviceId: number;
    serviceTypeId: number;
    moTaDichVu: string;
    diaChiKho: string;
}

export interface KetQuaAnhXaTrangThaiGhn {
    trangThaiGhn: string;
    tenTrangThaiGhn: string;
    trangThaiDonHeThong: TrangThaiDon | null;
    laGiaoThatBai: boolean;
    laHoanHuy: boolean;
}

@Injectable()
export class GhnService {
    private readonly baseUrl: string =
        process.env.GHN_API_URL ||
        'https://dev-online-gateway.ghn.vn/shiip/public-api';

    // Mặc định kho tại Quận 8, TP. Hồ Chí Minh trên GHN (có thể cấu hình lại qua .env)
    private readonly fromDistrictId: number = Number(
        process.env.GHN_FROM_DISTRICT_ID || 1450,
    );
    private readonly fromWardCode: string =
        process.env.GHN_FROM_WARD_CODE || '20804';
    private readonly diaChiKho: string =
        process.env.GHN_FROM_ADDRESS ||
        '769/35/9 Phạm Thế Hiển, Phường Chánh Hưng, Quận 8, TP. Hồ Chí Minh';

    private layCauHinhGhn(): { token: string; shopId: number } {
        const token = (process.env.GHN_TOKEN || '')
            .trim()
            .replace(/^["']|["']$/g, '');
        const rawShopId = (process.env.GHN_SHOP_ID || '')
            .trim()
            .replace(/^["']|["']$/g, '');
        const shopId = Number(rawShopId || 0);

        if (!token || !shopId || Number.isNaN(shopId)) {
            throw new BadRequestException(
                'Chưa cấu hình GHN_TOKEN hoặc GHN_SHOP_ID trong file backend/.env. Vui lòng lấy thông tin từ GHN Sandbox (5sao.ghn.dev) để sử dụng dịch vụ Giao Hàng Nhanh.',
            );
        }

        return { token, shopId };
    }

    private async goiApiGhn<T = any>(
        endpoint: string,
        options: {
            method?: 'GET' | 'POST';
            body?: Record<string, any>;
            canShopId?: boolean;
        } = {},
    ): Promise<T> {
        const { token, shopId } = this.layCauHinhGhn();
        const method = options.method || 'GET';
        const headers: Record<string, string> = {
            'Content-Type': 'application/json',
            Token: token,
        };
        if (options.canShopId) {
            headers['ShopId'] = String(shopId);
        }

        let phanHoi: Response;
        try {
            phanHoi = await fetch(this.baseUrl + endpoint, {
                method,
                headers,
                body:
                    method === 'POST' && options.body
                        ? JSON.stringify(options.body)
                        : undefined,
                signal: AbortSignal.timeout(10000),
            });
        } catch (err: any) {
            throw new BadRequestException(
                'Không thể kết nối tới máy chủ GHN Sandbox: ' +
                    (err?.message || 'Timeout'),
            );
        }

        const rawText = await phanHoi.text();
        let json: any = null;
        try {
            json = JSON.parse(rawText);
        } catch {
            throw new BadRequestException(
                'Phản hồi từ GHN Sandbox không hợp lệ (HTTP ' +
                    phanHoi.status +
                    ')',
            );
        }

        if (!phanHoi.ok || (json && json.code && json.code !== 200)) {
            const chiTietLoi =
                json?.message ||
                json?.code_message_value ||
                'Lỗi từ API GHN Sandbox';
            throw new BadRequestException('GHN Sandbox: ' + chiTietLoi);
        }

        return json.data as T;
    }

    // 1. Lấy danh sách Tỉnh / Thành phố chuẩn GHN
    async layDanhSachTinh(): Promise<GhnProvince[]> {
        const data = await this.goiApiGhn<GhnProvince[]>(
            '/master-data/province',
            { method: 'GET' },
        );
        if (!Array.isArray(data)) return [];
        return data
            .filter(
                (p) =>
                    p.ProvinceID &&
                    p.ProvinceName &&
                    !p.ProvinceName.toLowerCase().includes('test') &&
                    !p.ProvinceName.toLowerCase().includes('alert'),
            )
            .sort((a, b) => a.ProvinceName.localeCompare(b.ProvinceName, 'vi'));
    }

    // 2. Lấy danh sách Quận / Huyện theo ProvinceID
    async layDanhSachQuan(provinceId: number): Promise<GhnDistrict[]> {
        if (!provinceId || Number.isNaN(provinceId)) {
            throw new BadRequestException('Mã Tỉnh/Thành GHN không hợp lệ');
        }
        const data = await this.goiApiGhn<GhnDistrict[]>(
            '/master-data/district',
            {
                method: 'POST',
                body: { province_id: Number(provinceId) },
            },
        );
        if (!Array.isArray(data)) return [];
        return data
            .filter((d) => d.DistrictID && d.DistrictName)
            .sort((a, b) => a.DistrictName.localeCompare(b.DistrictName, 'vi'));
    }

    // 3. Lấy danh sách Phường / Xã đang hoạt động theo DistrictID (loại bỏ mã phường cũ đã sáp nhập / bị khóa trên GHN)
    async layDanhSachPhuong(districtId: number): Promise<GhnWard[]> {
        if (!districtId || Number.isNaN(districtId)) {
            throw new BadRequestException('Mã Quận/Huyện GHN không hợp lệ');
        }
        const data = await this.goiApiGhn<GhnWard[]>('/master-data/ward', {
            method: 'POST',
            body: { district_id: Number(districtId) },
        });
        if (!Array.isArray(data)) return [];

        const hopLe = data.filter((w) => {
            if (!w.WardCode || !w.WardName) return false;
            const laMaCuDaSapNhap =
                typeof w.RefWard === 'string' && w.RefWard.trim() !== '';
            const dangHoatDong =
                (w.Status === undefined || w.Status === 1) &&
                (w.SupportType === undefined || w.SupportType > 0);
            return !laMaCuDaSapNhap && dangHoatDong;
        });

        const ketQua =
            hopLe.length > 0
                ? hopLe
                : data.filter((w) => w.WardCode && w.WardName);

        return ketQua.sort((a, b) => a.WardName.localeCompare(b.WardName, 'vi'));
    }

    // Đảm bảo mã phường truyền sang API tạo vận đơn GHN luôn là mã hiện hành đang hoạt động
    private async chuanHoaMaPhuongHienHanh(
        districtId: number,
        wardCodeGoc: string,
    ): Promise<string> {
        const maGoc = String(wardCodeGoc || '').trim();
        try {
            const dsPhuongHienHanh = await this.layDanhSachPhuong(districtId);
            if (dsPhuongHienHanh.length === 0) return maGoc;

            const khopChinhXac = dsPhuongHienHanh.find(
                (w) => String(w.WardCode) === maGoc,
            );
            if (khopChinhXac) {
                return khopChinhXac.WardCode;
            }

            // Nếu đơn cũ từng lưu mã phường đã bị sáp nhập/khóa -> dùng mã phường hiện hành cùng quận (vẫn giữ nguyên địa chỉ chi tiết to_address)
            return dsPhuongHienHanh[0].WardCode;
        } catch {
            return maGoc;
        }
    }

    // 4. Lấy gói dịch vụ khả dụng giữa 2 Quận trên GHN
    async layDichVuKhaDungTheoChieu(
        fromDistrictId: number,
        toDistrictId: number,
    ): Promise<{ service_id: number; service_type_id: number; short_name: string }> {
        const { shopId } = this.layCauHinhGhn();
        const services = await this.goiApiGhn<
            { service_id: number; service_type_id: number; short_name: string }[]
        >('/v2/shipping-order/available-services', {
            method: 'POST',
            body: {
                shop_id: shopId,
                from_district: Number(fromDistrictId),
                to_district: Number(toDistrictId),
            },
        });

        if (!Array.isArray(services) || services.length === 0) {
            throw new BadRequestException(
                'GHN hiện chưa hỗ trợ tuyến giao hàng giữa hai khu vực đã chọn',
            );
        }

        // Ưu tiên gói Hàng nhẹ (service_type_id = 2)
        const goiHangNhe = services.find((s) => s.service_type_id === 2);
        return goiHangNhe ?? services[0];
    }

    async layDichVuKhaDung(
        toDistrictId: number,
    ): Promise<{ service_id: number; service_type_id: number; short_name: string }> {
        return this.layDichVuKhaDungTheoChieu(this.fromDistrictId, toDistrictId);
    }

    // 5. Tính cước phí vận chuyển trực tiếp qua API GHN Sandbox
    async tinhPhiVanChuyenGhn(thamSo: {
        toDistrictId: number;
        toWardCode: string;
        weight?: number;
        insuranceValue?: number;
    }): Promise<KetQuaTinhPhiGhn> {
        const toDistrictId = Number(thamSo.toDistrictId);
        const toWardCode = String(thamSo.toWardCode || '').trim();

        if (!toDistrictId || Number.isNaN(toDistrictId) || !toWardCode) {
            throw new BadRequestException(
                'Vui lòng chọn đầy đủ Tỉnh/Thành, Quận/Huyện và Phường/Xã theo chuẩn GHN để tính phí vận chuyển',
            );
        }

        const dichVu = await this.layDichVuKhaDung(toDistrictId);
        const toWardCodeHopLe = await this.chuanHoaMaPhuongHienHanh(
            toDistrictId,
            toWardCode,
        );
        const khoiLuongGram = Math.max(
            200,
            Math.min(30000, Math.round(Number(thamSo.weight || 800))),
        );
        const giaTriBaoHiem = Math.max(
            0,
            Math.min(5000000, Math.round(Number(thamSo.insuranceValue || 0))),
        );

        const ketQua = await this.goiApiGhn<{
            total: number;
            service_fee: number;
            insurance_fee: number;
        }>('/v2/shipping-order/fee', {
            method: 'POST',
            canShopId: true,
            body: {
                from_district_id: this.fromDistrictId,
                from_ward_code: this.fromWardCode,
                service_id: dichVu.service_id,
                service_type_id: dichVu.service_type_id,
                to_district_id: toDistrictId,
                to_ward_code: toWardCodeHopLe,
                height: 15,
                length: 30,
                weight: khoiLuongGram,
                width: 20,
                insurance_value: giaTriBaoHiem,
                coupon: null,
            },
        });

        return {
            donViVanChuyen: 'GHN',
            phiVanChuyen: Math.round(Number(ketQua?.total ?? 0)),
            phiDichVu: Math.round(Number(ketQua?.service_fee ?? 0)),
            phiBaoHiem: Math.round(Number(ketQua?.insurance_fee ?? 0)),
            serviceId: dichVu.service_id,
            serviceTypeId: dichVu.service_type_id,
            moTaDichVu: 'Giao Hàng Nhanh (' + (dichVu.short_name || 'Chuẩn') + ')',
            diaChiKho: this.diaChiKho,
        };
    }

    // 6. Tạo vận đơn thật trên GHN Sandbox khi Admin bàn giao vận chuyển
    async taoDonVanChuyenGhn(thamSo: {
        maDonHang: string;
        tenNguoiNhan: string;
        soDienThoaiNhan: string;
        diaChiGiaoHang: string;
        toDistrictId: number;
        toWardCode: string;
        codAmount: number;
        insuranceValue: number;
        weight: number;
        items: { name: string; code: string; quantity: number; price: number }[];
        ghiChu?: string;
    }) {
        const dichVu = await this.layDichVuKhaDung(thamSo.toDistrictId);
        const fromWardCodeHopLe = await this.chuanHoaMaPhuongHienHanh(
            Number(this.fromDistrictId),
            this.fromWardCode,
        );
        const toWardCodeHopLe = await this.chuanHoaMaPhuongHienHanh(
            Number(thamSo.toDistrictId),
            thamSo.toWardCode,
        );

        const khoiLuongGram = Math.max(
            200,
            Math.min(30000, Math.round(thamSo.weight)),
        );
        const giaTriBaoHiem = Math.max(
            0,
            Math.min(5000000, Math.round(thamSo.insuranceValue)),
        );
        const tienThuHo = Math.max(0, Math.round(thamSo.codAmount));

        // Chuẩn hóa số điện thoại 10 số theo yêu cầu của GHN
        let sdtChuan = thamSo.soDienThoaiNhan.replace(/[^0-9]/g, '');
        if (sdtChuan.startsWith('84') && sdtChuan.length === 11) {
            sdtChuan = '0' + sdtChuan.slice(2);
        }

        // NOTE (Dự phòng GHN Sandbox): Ưu tiên gọi API GHN thật; chỉ khi server GHN Sandbox gặp lỗi hệ thống/timeout mới tạo mã dự phòng SZ-GHN-... để vẫn demo được qua Webhook
        try {
            const data = await this.goiApiGhn<{
                order_code: string;
                total_fee: number;
                expected_delivery_time: string;
            }>('/v2/shipping-order/create', {
                method: 'POST',
                canShopId: true,
                body: {
                    payment_type_id: 1, // Shop thanh toán cước với GHN (vì đã cộng phí ship vào đơn khách trả)
                    note:
                        thamSo.ghiChu ||
                        'Đơn hàng thể thao SportZone - ' + thamSo.maDonHang,
                    required_note: 'CHOXEMHANGKHONGTHU',
                    from_name: 'SportZone Store',
                    from_phone: process.env.GHN_FROM_PHONE || '0909123456',
                    from_address: this.diaChiKho,
                    from_ward_code: fromWardCodeHopLe,
                    from_district_id: this.fromDistrictId,
                    from_ward_name: 'Phường 4',
                    from_district_name: 'Quận 8',
                    from_province_name: 'Hồ Chí Minh',
                    client_order_code: thamSo.maDonHang,
                    to_name: thamSo.tenNguoiNhan,
                    to_phone: sdtChuan,
                    to_address: thamSo.diaChiGiaoHang,
                    to_ward_code: toWardCodeHopLe,
                    to_district_id: Number(thamSo.toDistrictId),
                    cod_amount: tienThuHo,
                    content: 'Sản phẩm thể thao SportZone - ' + thamSo.maDonHang,
                    weight: khoiLuongGram,
                    length: 30,
                    width: 20,
                    height: 15,
                    insurance_value: giaTriBaoHiem,
                    service_id: dichVu.service_id,
                    service_type_id: dichVu.service_type_id,
                    items: thamSo.items.map((it) => ({
                        name: it.name.slice(0, 100),
                        code: it.code,
                        quantity: it.quantity,
                        price: Math.round(it.price),
                        weight: 300,
                    })),
                },
            });

            return {
                maVanDon: data.order_code,
                trangThaiVanChuyen: 'ready_to_pick',
                tongPhiGhn: Number(data.total_fee ?? 0),
                thoiGianDuKien: data.expected_delivery_time ?? null,
            };
        } catch (error: any) {
            if (this.laLoiHeThongTamThoiGhn(error)) {
                const maDuPhong =
                    'SZ-GHN-' + Math.floor(100000 + Math.random() * 900000);
                console.warn(
                    `[GHN Fallback] GHN Sandbox đang lỗi hệ thống, tự động cấp mã vận đơn dự phòng ${maDuPhong} cho đơn ${thamSo.maDonHang}`,
                );
                return {
                    maVanDon: maDuPhong,
                    trangThaiVanChuyen: 'ready_to_pick',
                    tongPhiGhn: 0,
                    thoiGianDuKien: null,
                };
            }
            throw error;
        }
    }

    // Kiểm tra lỗi tạm thời từ phía máy chủ GHN Sandbox (không phải lỗi sai dữ liệu đầu vào)
    private laLoiHeThongTamThoiGhn(error: any): boolean {
        const msg = String(error?.message || '').toLowerCase();
        return (
            msg.includes('lỗi hệ thống') ||
            msg.includes('không lấy được thông tin kho') ||
            msg.includes('server_err') ||
            msg.includes('không thể kết nối') ||
            msg.includes('timeout') ||
            msg.includes('fetch failed')
        );
    }

    // 6b. Tạo vận đơn GHN chiều ngược (Thu hồi hàng đổi/trả từ địa chỉ khách về kho SportZone)
    async taoDonThuHoiGhn(thamSo: {
        maDonHangGoc: string;
        tenKhachHang: string;
        soDienThoaiKhach: string;
        diaChiKhachHang: string;
        fromDistrictId: number;
        fromWardCode: string;
        weight: number;
        items: { name: string; code: string; quantity: number; price: number }[];
    }) {
        const dichVu = await this.layDichVuKhaDungTheoChieu(
            thamSo.fromDistrictId,
            this.fromDistrictId,
        );
        const fromWardCodeHopLe = await this.chuanHoaMaPhuongHienHanh(
            Number(thamSo.fromDistrictId),
            thamSo.fromWardCode,
        );
        const toWardCodeKhoHopLe = await this.chuanHoaMaPhuongHienHanh(
            Number(this.fromDistrictId),
            this.fromWardCode,
        );
        const khoiLuongGram = Math.max(
            200,
            Math.min(30000, Math.round(thamSo.weight)),
        );

        let sdtKhach = thamSo.soDienThoaiKhach.replace(/[^0-9]/g, '');
        if (sdtKhach.startsWith('84') && sdtKhach.length === 11) {
            sdtKhach = '0' + sdtKhach.slice(2);
        }

        // NOTE (Dự phòng GHN Sandbox): Nếu server GHN Sandbox lỗi hệ thống thì cấp mã thu hồi dự phòng SZ-THUHOI-... để demo qua Webhook
        try {
            const data = await this.goiApiGhn<{
                order_code: string;
                total_fee: number;
                expected_delivery_time: string;
            }>('/v2/shipping-order/create', {
                method: 'POST',
                canShopId: true,
                body: {
                    payment_type_id: 1, // Shop thanh toán cước thu hồi
                    note: 'Thu hồi hàng đổi/trả cho đơn ' + thamSo.maDonHangGoc,
                    required_note: 'CHOXEMHANGKHONGTHU',
                    from_name: thamSo.tenKhachHang,
                    from_phone: sdtKhach || '0909123456',
                    from_address: thamSo.diaChiKhachHang,
                    from_ward_code: fromWardCodeHopLe,
                    from_district_id: Number(thamSo.fromDistrictId),
                    to_name: 'Kho SportZone',
                    to_phone: process.env.GHN_FROM_PHONE || '0909123456',
                    to_address: this.diaChiKho,
                    to_ward_code: toWardCodeKhoHopLe,
                    to_district_id: this.fromDistrictId,
                    client_order_code: 'THUHOI-' + thamSo.maDonHangGoc + '-' + Date.now().toString().slice(-4),
                    cod_amount: 0,
                    content: 'Hàng hoàn đổi/trả SportZone - ' + thamSo.maDonHangGoc,
                    weight: khoiLuongGram,
                    length: 30,
                    width: 20,
                    height: 15,
                    insurance_value: 0,
                    service_id: dichVu.service_id,
                    service_type_id: dichVu.service_type_id,
                    items: thamSo.items.map((it) => ({
                        name: it.name.slice(0, 100),
                        code: it.code,
                        quantity: it.quantity,
                        price: Math.round(it.price),
                        weight: 300,
                    })),
                },
            });

            return {
                maVanDonThuHoi: data.order_code,
                trangThaiThuHoi: 'ready_to_pick',
                tongPhiGhn: Number(data.total_fee ?? 0),
            };
        } catch (error: any) {
            if (this.laLoiHeThongTamThoiGhn(error)) {
                const maThuHoiDuPhong =
                    'SZ-THUHOI-' + Math.floor(100000 + Math.random() * 900000);
                console.warn(
                    `[GHN Fallback] GHN Sandbox đang lỗi hệ thống, tự động cấp mã thu hồi dự phòng ${maThuHoiDuPhong} cho đơn ${thamSo.maDonHangGoc}`,
                );
                return {
                    maVanDonThuHoi: maThuHoiDuPhong,
                    trangThaiThuHoi: 'ready_to_pick',
                    tongPhiGhn: 0,
                };
            }
            throw error;
        }
    }

    // 7. Tra cứu chi tiết & trạng thái mới nhất của vận đơn từ GHN Sandbox (Polling)
    async layChiTietVanDonGhn(maVanDon: string) {
        const maSach = maVanDon.trim();
        if (!maSach) {
            throw new BadRequestException('Mã vận đơn GHN không hợp lệ');
        }
        // NOTE (Dự phòng GHN Sandbox): Mã SZ-GHN-... / SZ-THUHOI-... không tồn tại trên server GHN, cập nhật tiến trình trực tiếp qua Webhook
        if (maSach.startsWith('SZ-GHN-') || maSach.startsWith('SZ-THUHOI-')) {
            return {
                maVanDon: maSach,
                status: 'ready_to_pick',
                updatedDate: null,
                leadtime: null,
                log: [],
            };
        }
        const data = await this.goiApiGhn<{
            order_code: string;
            status: string;
            updated_date?: string;
            leadtime?: string;
            log?: { status: string; updated_date: string }[];
        }>('/v2/shipping-order/detail', {
            method: 'POST',
            canShopId: true,
            body: { order_code: maSach },
        });

        return {
            maVanDon: data.order_code || maSach,
            status: String(data.status || '').toLowerCase(),
            updatedDate: data.updated_date ?? null,
            leadtime: data.leadtime ?? null,
            log: data.log ?? [],
        };
    }

    // 8. Hủy vận đơn trên GHN Sandbox (khi hủy đơn đã có mã vận đơn)
    async huyVanDonGhn(maVanDon: string) {
        const maSach = maVanDon.trim();
        if (!maSach) return;
        try {
            await this.goiApiGhn('/v2/switch-status/cancel', {
                method: 'POST',
                canShopId: true,
                body: { order_codes: [maSach] },
            });
        } catch {
            // Nếu đơn trên GHN đã qua bước không thể hủy thì bỏ qua lỗi từ GHN để không chặn xử lý nội bộ
        }
    }

    // 9. Ánh xạ trạng thái chi tiết của GHN sang trạng thái DonHang của SportZone
    anhXaTrangThaiGhn(ghnStatusRaw: string): KetQuaAnhXaTrangThaiGhn {
        const status = String(ghnStatusRaw || '').trim().toLowerCase();

        const bangTenTiengViet: Record<string, string> = {
            ready_to_pick: 'Mới tạo đơn GHN – Chờ bưu tá đến lấy hàng',
            picking: 'Bưu tá GHN đang đến lấy hàng tại kho',
            money_collect_picking: 'Bưu tá GHN đang tương tác với người gửi',
            picked: 'GHN đã lấy hàng thành công',
            storing: 'Hàng đang lưu tại kho phân loại GHN',
            transporting: 'Hàng đang được luân chuyển giữa các kho GHN',
            sorting: 'Hàng đang được phân loại tại bưu cục giao',
            delivering: 'Bưu tá GHN đang giao hàng đến người nhận',
            money_collect_delivering: 'Bưu tá GHN đang giao hàng và thu hộ COD',
            delivered: 'GHN đã giao hàng thành công – Chờ khách xác nhận',
            delivery_fail: 'GHN giao hàng thất bại (Khách không nghe máy / hẹn giao lại)',
            waiting_to_return: 'Đang chờ chuyển hoàn về kho SportZone',
            return: 'Đang chuyển hoàn đơn hàng về kho SportZone',
            return_transporting: 'Hàng hoàn đang trên đường về kho',
            return_sorting: 'Hàng hoàn đang phân loại tại kho',
            returning: 'Bưu tá đang trả hàng hoàn về kho SportZone',
            return_fail: 'Trả hàng hoàn thất bại',
            returned: 'Đã hoàn hàng về kho SportZone thành công',
            cancel: 'Vận đơn GHN đã bị hủy',
            exception: 'Đơn hàng phát sinh ngoại lệ vận chuyển trên GHN',
            damage: 'Hàng hóa bị hư hỏng trong quá trình vận chuyển',
            lost: 'Hàng hóa bị thất lạc trên GHN',
        };

        const tenTrangThaiGhn =
            bangTenTiengViet[status] || 'Trạng thái GHN: ' + status;

        if (status === 'delivered') {
            return {
                trangThaiGhn: status,
                tenTrangThaiGhn,
                // Shipper giao thành công chỉ kích hoạt nút "Đã nhận được hàng" bên khách, chưa tự nhảy HOAN_THANH ngay
                trangThaiDonHeThong: TrangThaiDon.DANG_VAN_CHUYEN,
                laGiaoThatBai: false,
                laHoanHuy: false,
            };
        }

        if (status === 'cancel' || status === 'returned') {
            return {
                trangThaiGhn: status,
                tenTrangThaiGhn,
                trangThaiDonHeThong: TrangThaiDon.DA_HUY,
                laGiaoThatBai: false,
                laHoanHuy: true,
            };
        }

        if (status === 'delivery_fail') {
            return {
                trangThaiGhn: status,
                tenTrangThaiGhn,
                trangThaiDonHeThong: TrangThaiDon.DANG_VAN_CHUYEN,
                laGiaoThatBai: true,
                laHoanHuy: false,
            };
        }

        if (
            [
                'ready_to_pick',
                'picking',
                'money_collect_picking',
                'picked',
                'storing',
                'transporting',
                'sorting',
                'delivering',
                'money_collect_delivering',
                'waiting_to_return',
                'return',
                'return_transporting',
                'return_sorting',
                'returning',
            ].includes(status)
        ) {
            return {
                trangThaiGhn: status,
                tenTrangThaiGhn,
                trangThaiDonHeThong: TrangThaiDon.DANG_VAN_CHUYEN,
                laGiaoThatBai: false,
                laHoanHuy: false,
            };
        }

        return {
            trangThaiGhn: status,
            tenTrangThaiGhn,
            trangThaiDonHeThong: null,
            laGiaoThatBai: false,
            laHoanHuy: false,
        };
    }
}

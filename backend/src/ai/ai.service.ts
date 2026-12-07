import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { GioiTinh, LoaiKhuyenMai, LoaiSanPham } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiChatMessageDto, AiChatRequestDto } from './dto/ai-chat.dto.js';

export interface HoSoTheChatNguoiDung {
    hoTen?: string | null;
    gioiTinh?: GioiTinh | null;
    chieuCao?: number | null;
    canNang?: number | null;
}

export interface SanPhamGoiYKetQua {
    id: string;
    ten: string;
    duongDanNgan: string;
    anhDaiDien: string | null;
    thuongHieu: string;
    monTheThao: string;
    loaiSanPham: LoaiSanPham;
    giaHienThi: number;
    giaGoc: number;
    phanTramGiam: number;
    soSaoTrungBinh: number;
    kichCoConHang: string[];
    lyDo: string;
    sizePhuHop: string | null;
}

export interface KetQuaTuVanAi {
    cauTraLoi: string;
    sizeDeXuat: string | null;
    sanPhamGoiY: SanPhamGoiYKetQua[];
    cauHoiGoiY: string[];
    nguonPhanHoi: 'GEMINI' | 'FALLBACK';
    moHinhSuDung: string;
    daDungHoSoTheChat: boolean;
}

interface SanPhamChuanHoa {
    id: string;
    ten: string;
    duongDanNgan: string;
    moTaNgan: string;
    anhDaiDien: string | null;
    loaiSanPham: LoaiSanPham;
    thuongHieu: string;
    monTheThao: string;
    giaGoc: number;
    giaHienThi: number;
    phanTramGiam: number;
    soSaoTrungBinh: number;
    kichCoConHang: string[];
    mauSacConHang: string[];
    tongTonKho: number;
}

interface GeminiJsonPayload {
    cauTraLoi?: string;
    sizeDeXuat?: string | null;
    sanPhamGoiY?: Array<{
        sanPhamId?: string;
        lyDo?: string;
        sizePhuHop?: string | null;
    }>;
    cauHoiGoiY?: string[];
}

const LOAI_SAN_PHAM_NHAN: Record<LoaiSanPham, string> = {
    GIAY: 'Giày thể thao',
    QUAN_AO: 'Quần áo thể thao',
    DUNG_CU: 'Dụng cụ thi đấu',
    PHU_KIEN: 'Phụ kiện thể thao',
};

@Injectable()
export class AiService {
    private readonly logger = new Logger(AiService.name);

    constructor(
        private readonly prisma: PrismaService,
        private readonly configService: ConfigService,
    ) { }

    // 1. Hàm chính xử lý hội thoại tư vấn AI (Gemini API + Smart Fallback)
    async tuVanChat(
        duLieu: AiChatRequestDto,
        hoSoNguoiDung: HoSoTheChatNguoiDung | null,
    ): Promise<KetQuaTuVanAi> {
        const tinNhan = duLieu.tinNhan.trim();
        const lichSu = (duLieu.lichSu ?? []).slice(-8);

        // Bước 1: Truy xuất danh mục sản phẩm thật đang mở bán và còn tồn kho từ MySQL
        const danhMucSanPham = await this.layDanhMucSanPhamConHang();
        const banDoSanPham = new Map<string, SanPhamChuanHoa>();
        for (const sp of danhMucSanPham) {
            banDoSanPham.set(sp.id, sp);
        }

        const daDungHoSoTheChat = Boolean(
            hoSoNguoiDung &&
            (hoSoNguoiDung.chieuCao ||
                hoSoNguoiDung.canNang ||
                hoSoNguoiDung.gioiTinh),
        );

        // Bước 2: Thử gọi Google Gemini API nếu đã cấu hình GEMINI_API_KEY
        const geminiApiKey = this.configService.get<string>('GEMINI_API_KEY')?.trim();
        if (geminiApiKey) {
            const ketQuaGemini = await this.thuGoiGeminiVoiDuPhongModel(
                geminiApiKey,
                tinNhan,
                lichSu,
                hoSoNguoiDung,
                danhMucSanPham,
                banDoSanPham,
                daDungHoSoTheChat,
            );

            if (ketQuaGemini !== null) {
                return ketQuaGemini;
            }
        } else {
            this.logger.warn(
                'Chưa cấu hình GEMINI_API_KEY trong backend/.env — chuyển sang chế độ Smart Fallback.',
            );
        }

        // Bước 3: Smart Fallback — lọc sản phẩm thật + tính size thông minh khi AI tạm thời không khả dụng
        return this.taoPhanHoiDuPhongThongMinh(
            tinNhan,
            lichSu,
            hoSoNguoiDung,
            danhMucSanPham,
            daDungHoSoTheChat,
        );
    }

    // Lấy toàn bộ sản phẩm đang hiển thị & còn tồn kho kèm giá sau khuyến mãi tự động
    private async layDanhMucSanPhamConHang(): Promise<SanPhamChuanHoa[]> {
        const hienTai = new Date();
        const dsSanPham = await this.prisma.sanPham.findMany({
            where: { anHien: true },
            include: {
                monTheThao: true,
                thuongHieu: true,
                bienThe: {
                    where: { soLuongTon: { gt: 0 } },
                    orderBy: { gia: 'asc' },
                },
                khuyenMai: {
                    include: { khuyenMai: true },
                },
                danhGia: {
                    select: { soSao: true },
                },
            },
            orderBy: { ngayTao: 'desc' },
        });

        const ketQua: SanPhamChuanHoa[] = [];

        for (const sp of dsSanPham) {
            if (sp.bienThe.length === 0) continue;

            const giaGoc = Number(sp.bienThe[0].gia);
            let giaHienThi = giaGoc;

            // Áp dụng khuyến mãi tự động (không có maGiamGia) đang hiệu lực
            for (const lk of sp.khuyenMai) {
                const km = lk.khuyenMai;
                if (
                    km.kichHoat &&
                    km.maGiamGia === null &&
                    km.thoiGianBatDau <= hienTai &&
                    km.thoiGianKetThuc >= hienTai
                ) {
                    let giaSauGiam = giaGoc;
                    if (km.loai === LoaiKhuyenMai.PHAN_TRAM) {
                        const mucGiam = Math.round((giaGoc * Number(km.giaTri)) / 100);
                        const giamThucTe =
                            km.giamToiDa !== null
                                ? Math.min(mucGiam, Number(km.giamToiDa))
                                : mucGiam;
                        giaSauGiam = Math.max(0, giaGoc - giamThucTe);
                    } else {
                        giaSauGiam = Math.max(0, giaGoc - Number(km.giaTri));
                    }
                    if (giaSauGiam < giaHienThi) {
                        giaHienThi = giaSauGiam;
                    }
                }
            }

            const phanTramGiam =
                giaGoc > 0 && giaHienThi < giaGoc
                    ? Math.round(((giaGoc - giaHienThi) / giaGoc) * 100)
                    : 0;

            const tongSao = sp.danhGia.reduce((sum, dg) => sum + dg.soSao, 0);
            const soSaoTrungBinh =
                sp.danhGia.length > 0
                    ? Math.round((tongSao / sp.danhGia.length) * 10) / 10
                    : 5;

            const kichCoSet = new Set<string>();
            const mauSacSet = new Set<string>();
            let tongTonKho = 0;

            for (const bt of sp.bienThe) {
                kichCoSet.add(bt.kichCo);
                mauSacSet.add(bt.mauSac);
                tongTonKho += bt.soLuongTon;
            }

            const moTaSach = sp.moTa.replace(/\s+/g, ' ').trim();
            const moTaNgan =
                moTaSach.length > 150 ? moTaSach.slice(0, 147) + '...' : moTaSach;

            ketQua.push({
                id: sp.id,
                ten: sp.ten,
                duongDanNgan: sp.duongDanNgan,
                moTaNgan,
                anhDaiDien: sp.anhDaiDien ?? sp.bienThe[0].anhBienThe ?? null,
                loaiSanPham: sp.loaiSanPham,
                thuongHieu: sp.thuongHieu.ten,
                monTheThao: sp.monTheThao.ten,
                giaGoc,
                giaHienThi,
                phanTramGiam,
                soSaoTrungBinh,
                kichCoConHang: Array.from(kichCoSet),
                mauSacConHang: Array.from(mauSacSet),
                tongTonKho,
            });
        }

        return ketQua;
    }

    // Thử lần lượt model cấu hình trong .env và danh sách model Gemini dự phòng
    private async thuGoiGeminiVoiDuPhongModel(
        apiKey: string,
        tinNhan: string,
        lichSu: AiChatMessageDto[],
        hoSoNguoiDung: HoSoTheChatNguoiDung | null,
        danhMucSanPham: SanPhamChuanHoa[],
        banDoSanPham: Map<string, SanPhamChuanHoa>,
        daDungHoSoTheChat: boolean,
    ): Promise<KetQuaTuVanAi | null> {
        const modelUuTien =
            this.configService.get<string>('GEMINI_MODEL')?.trim() ||
            'gemini-4-hydrogen';

        const danhSachModelThu = Array.from(
            new Set([
                modelUuTien,
                'gemini-4-hydrogen',
                'gemini-3.8-flash',
                'gemini-3.1-flash-lite',
                'gemini-2.5-flash',
                'gemini-2.5-flash-lite',
            ]),
        );

        const systemInstructionText = this.taoSystemPrompt(
            hoSoNguoiDung,
            danhMucSanPham,
        );

        const contents = [
            ...lichSu.map((msg) => ({
                role: msg.role === 'assistant' ? 'model' : 'user',
                parts: [{ text: msg.content }],
            })),
            {
                role: 'user',
                parts: [{ text: tinNhan }],
            },
        ];

        for (const tenModel of danhSachModelThu) {
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), 16000);

            try {
                const url = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(tenModel)}:generateContent`;

                const response = await fetch(url, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-goog-api-key': apiKey,
                    },
                    body: JSON.stringify({
                        systemInstruction: {
                            parts: [{ text: systemInstructionText }],
                        },
                        contents,
                        generationConfig: {
                            temperature: 0.4,
                            maxOutputTokens: 1024,
                            responseMimeType: 'application/json',
                        },
                    }),
                    signal: controller.signal,
                });

                clearTimeout(timeoutId);

                if (!response.ok) {
                    const errText = await response.text().catch(() => '');
                    this.logger.warn(
                        `Gemini model "${tenModel}" trả về HTTP ${response.status}: ${errText.slice(0, 220)}`,
                    );
                    // Nếu API Key không hợp lệ (400/401/403 API_KEY_INVALID) thì dừng thử ngay
                    if (
                        response.status === 401 ||
                        (response.status === 400 && errText.includes('API_KEY_INVALID'))
                    ) {
                        return null;
                    }
                    continue;
                }

                const data = (await response.json()) as {
                    candidates?: Array<{
                        content?: {
                            parts?: Array<{ text?: string }>;
                        };
                    }>;
                };

                const rawText =
                    data.candidates?.[0]?.content?.parts
                        ?.map((p) => p.text ?? '')
                        .join('')
                        .trim() ?? '';

                if (!rawText) {
                    this.logger.warn(`Gemini model "${tenModel}" trả về phản hồi rỗng.`);
                    continue;
                }

                const parsed = this.giaiMaJsonTuAi(rawText);
                if (!parsed || !parsed.cauTraLoi) {
                    this.logger.warn(
                        `Gemini model "${tenModel}" không trả về JSON đúng cấu trúc.`,
                    );
                    continue;
                }

                // Đối chiếu lại ID sản phẩm AI gợi ý với dữ liệu thật trong MySQL (chống bịa sản phẩm)
                const sanPhamGoiY = this.doiChieuSanPhamTuMySql(
                    parsed.sanPhamGoiY ?? [],
                    banDoSanPham,
                );

                const cauHoiGoiY = Array.isArray(parsed.cauHoiGoiY)
                    ? parsed.cauHoiGoiY
                        .filter((q): q is string => typeof q === 'string' && q.trim().length > 0)
                        .slice(0, 3)
                    : [];

                return {
                    cauTraLoi: parsed.cauTraLoi.trim(),
                    sizeDeXuat:
                        typeof parsed.sizeDeXuat === 'string' &&
                            parsed.sizeDeXuat.trim() !== ''
                            ? parsed.sizeDeXuat.trim()
                            : null,
                    sanPhamGoiY,
                    cauHoiGoiY,
                    nguonPhanHoi: 'GEMINI',
                    moHinhSuDung: tenModel,
                    daDungHoSoTheChat,
                };
            } catch (error: any) {
                clearTimeout(timeoutId);
                this.logger.warn(
                    `Lỗi kết nối Gemini model "${tenModel}": ${error?.message ?? 'Unknown error'}`,
                );
            }
        }

        return null;
    }

    // Xây dựng System Prompt gắn chặt vào kho hàng thực tế và hồ sơ thể chất
    private taoSystemPrompt(
        hoSo: HoSoTheChatNguoiDung | null,
        danhMucSanPham: SanPhamChuanHoa[],
    ): string {
        const thongTinKhach = hoSo
            ? `Khách hàng đang đăng nhập:
- Họ tên: ${hoSo.hoTen || 'Khách hàng'}
- Giới tính: ${hoSo.gioiTinh === 'NAM' ? 'Nam' : hoSo.gioiTinh === 'NU' ? 'Nữ' : 'Chưa cập nhật'}
- Chiều cao: ${hoSo.chieuCao ? `${hoSo.chieuCao} cm` : 'Chưa cập nhật'}
- Cân nặng: ${hoSo.canNang ? `${hoSo.canNang} kg` : 'Chưa cập nhật'}`
            : 'Khách hàng chưa đăng nhập (chưa có sẵn hồ sơ thể chất; nếu khách hỏi size mà chưa nêu chiều cao/cân nặng thì hãy hỏi nhẹ nhàng).';

        // Gửi bản tóm tắt gọn danh mục sản phẩm đang có thật trong kho
        const danhMucGon = danhMucSanPham.slice(0, 60).map((sp) => ({
            id: sp.id,
            ten: sp.ten,
            mon: sp.monTheThao,
            loai: LOAI_SAN_PHAM_NHAN[sp.loaiSanPham],
            hang: sp.thuongHieu,
            gia: sp.giaHienThi,
            giamPhanTram: sp.phanTramGiam,
            sizes: sp.kichCoConHang,
            mau: sp.mauSacConHang,
            moTa: sp.moTaNgan,
        }));

        return `Bạn là Trợ lý AI tư vấn bán hàng chuyên nghiệp của cửa hàng thể thao trực tuyến SportZone (chuyên 4 môn: Bóng đá, Bóng chuyền, Cầu lông, Chạy bộ; gồm Giày, Quần áo, Dụng cụ và Phụ kiện).

QUY TẮC BẮT BUỘC:
1. Trả lời bằng tiếng Việt tự nhiên, thân thiện, ngắn gọn (tối đa ~160 từ), tập trung vào nhu cầu thực tế của khách.
2. CHỈ được gợi ý các sản phẩm CÓ THẬT trong danh sách DANH_MUC_SAN_PHAM_CON_HANG bên dưới và phải dùng ĐÚNG trường "id" vào "sanPhamId". Tuyệt đối KHÔNG tự bịa tên sản phẩm, giá tiền hoặc ID không có trong danh sách.
3. Nếu khách hỏi sản phẩm không có trong kho hoặc vượt ngân sách, hãy thành thật báo ngắn gọn và gợi ý sản phẩm gần nhất đang có hàng.
4. Khi có thông số chiều cao/cân nặng (từ hồ sơ khách hoặc từ tin nhắn), hãy chủ động tính và gợi ý kích cỡ tham khảo:
   - Quần áo thể thao: S (<55kg / <163cm), M (55-64kg / 163-170cm), L (65-73kg / 170-177cm), XL (74-83kg / 177-183cm), 2XL (>83kg).
   - Giày thể thao: ước lượng tham khảo theo chiều cao/giới tính và khuyên đo chiều dài bàn chân (cm) để chính xác nhất.
5. Nếu khách chỉ chào hỏi chung chung hoặc hỏi kiến thức thể thao chưa cần mua ngay, "sanPhamGoiY" có thể là mảng rỗng [] hoặc 1-2 sản phẩm tiêu biểu.
6. PHẢI trả về DUY NHẤT một đối tượng JSON hợp lệ theo đúng schema sau (không kèm markdown):
{
  "cauTraLoi": "Nội dung tư vấn bằng tiếng Việt, có thể xuống dòng cho dễ đọc",
  "sizeDeXuat": "VD: Size L (quần áo) hoặc null nếu chưa đủ thông tin",
  "sanPhamGoiY": [
    {
      "sanPhamId": "UUID chính xác từ danh mục",
      "lyDo": "1 câu ngắn giải thích vì sao hợp với khách",
      "sizePhuHop": "Size cụ thể còn hàng của sản phẩm này (nếu xác định được) hoặc null"
    }
  ],
  "cauHoiGoiY": ["Câu hỏi nối tiếp ngắn 1", "Câu hỏi nối tiếp ngắn 2"]
}
Giới hạn tối đa 3-4 sản phẩm trong "sanPhamGoiY".

THÔNG TIN HỒ SƠ KHÁCH HÀNG:
${thongTinKhach}

DANH_MUC_SAN_PHAM_CON_HANG (JSON):
${JSON.stringify(danhMucGon)}`;
    }

    private giaiMaJsonTuAi(rawText: string): GeminiJsonPayload | null {
        const cleaned = rawText
            .replace(/^```json\s*/i, '')
            .replace(/^```\s*/i, '')
            .replace(/\s*```$/i, '')
            .trim();

        try {
            return JSON.parse(cleaned) as GeminiJsonPayload;
        } catch {
            // Thử trích xuất khối {...} đầu tiên nếu model có thêm chữ ngoài JSON
            const firstBrace = cleaned.indexOf('{');
            const lastBrace = cleaned.lastIndexOf('}');
            if (firstBrace !== -1 && lastBrace > firstBrace) {
                try {
                    return JSON.parse(
                        cleaned.slice(firstBrace, lastBrace + 1),
                    ) as GeminiJsonPayload;
                } catch {
                    return null;
                }
            }
            return null;
        }
    }

    private doiChieuSanPhamTuMySql(
        goiYTuAi: Array<{
            sanPhamId?: string;
            lyDo?: string;
            sizePhuHop?: string | null;
        }>,
        banDoSanPham: Map<string, SanPhamChuanHoa>,
    ): SanPhamGoiYKetQua[] {
        const ketQua: SanPhamGoiYKetQua[] = [];
        const daThem = new Set<string>();

        for (const item of goiYTuAi) {
            if (!item.sanPhamId || daThem.has(item.sanPhamId)) continue;
            const sp = banDoSanPham.get(item.sanPhamId);
            if (!sp) continue;

            daThem.add(sp.id);
            ketQua.push({
                id: sp.id,
                ten: sp.ten,
                duongDanNgan: sp.duongDanNgan,
                anhDaiDien: sp.anhDaiDien,
                thuongHieu: sp.thuongHieu,
                monTheThao: sp.monTheThao,
                loaiSanPham: sp.loaiSanPham,
                giaHienThi: sp.giaHienThi,
                giaGoc: sp.giaGoc,
                phanTramGiam: sp.phanTramGiam,
                soSaoTrungBinh: sp.soSaoTrungBinh,
                kichCoConHang: sp.kichCoConHang,
                lyDo:
                    typeof item.lyDo === 'string' && item.lyDo.trim() !== ''
                        ? item.lyDo.trim()
                        : `Phù hợp cho môn ${sp.monTheThao} và đang còn sẵn hàng.`,
                sizePhuHop:
                    typeof item.sizePhuHop === 'string' && item.sizePhuHop.trim() !== ''
                        ? item.sizePhuHop.trim()
                        : null,
            });

            if (ketQua.length >= 4) break;
        }

        return ketQua;
    }

    // =========================================================================
    // SMART FALLBACK (Phương án 2C): Chạy khi mất mạng / hết quota / lỗi key
    // =========================================================================
    private taoPhanHoiDuPhongThongMinh(
        tinNhan: string,
        lichSu: AiChatMessageDto[],
        hoSo: HoSoTheChatNguoiDung | null,
        danhMucSanPham: SanPhamChuanHoa[],
        daDungHoSoTheChat: boolean,
    ): KetQuaTuVanAi {
        const vanBanPhanTich = this.boDau(
            [
                ...lichSu.filter((m) => m.role === 'user').slice(-2).map((m) => m.content),
                tinNhan,
            ].join(' '),
        );
        const tinNhanKhongDau = this.boDau(tinNhan);

        // 1. Trích xuất thông số chiều cao / cân nặng từ câu hỏi hoặc hồ sơ
        const chieuCao =
            this.trichXuatChieuCaoCm(tinNhanKhongDau) ?? hoSo?.chieuCao ?? null;
        const canNang =
            this.trichXuatCanNangKg(tinNhanKhongDau) ?? hoSo?.canNang ?? null;
        const gioiTinh = hoSo?.gioiTinh ?? null;

        const sizeQuanAoDeXuat = this.tinhSizeQuanAo(chieuCao, canNang, gioiTinh);
        const sizeGiayDeXuat = this.tinhSizeGiayThamKhao(chieuCao, gioiTinh);

        // 2. Nhận diện môn thể thao
        let monTimKiem: string | null = null;
        if (/(bong da|da banh|san co|futsal|thu mon)/.test(vanBanPhanTich)) {
            monTimKiem = 'Bóng đá';
        } else if (/(bong chuyen|volleyball|dap bong)/.test(vanBanPhanTich)) {
            monTimKiem = 'Bóng chuyền';
        } else if (/(cau long|badminton|vot cau|long vu)/.test(vanBanPhanTich)) {
            monTimKiem = 'Cầu lông';
        } else if (/(chay bo|running|marathon|jogging)/.test(vanBanPhanTich)) {
            monTimKiem = 'Chạy bộ';
        }

        // 3. Nhận diện loại sản phẩm
        let loaiTimKiem: LoaiSanPham | null = null;
        if (/(giay|shoe|de dinh|turf)/.test(vanBanPhanTich)) {
            loaiTimKiem = LoaiSanPham.GIAY;
        } else if (/(ao|quan|bo do|trang phuc|singlet|size [smlx])/.test(vanBanPhanTich)) {
            loaiTimKiem = LoaiSanPham.QUAN_AO;
        } else if (/(vot|qua bong|trai bong|ong cau|qua cau|dung cu)/.test(vanBanPhanTich)) {
            loaiTimKiem = LoaiSanPham.DUNG_CU;
        } else if (/(tat|vo|bo goi|ong dong|gang tay|tui|balo|bang|phu kien|cuon can)/.test(vanBanPhanTich)) {
            loaiTimKiem = LoaiSanPham.PHU_KIEN;
        }

        // 4. Nhận diện ngân sách (VD: "dưới 2 triệu", "tầm 1.5tr", "500k")
        const nganSachToiDa = this.trichXuatNganSachVnd(vanBanPhanTich);

        // 5. Chấm điểm các sản phẩm còn hàng trong MySQL
        const tuKhoaTinNhan = tinNhanKhongDau
            .split(/[^a-z0-9]+/)
            .filter((t) => t.length >= 2);

        const xepHang = danhMucSanPham
            .map((sp) => {
                let diem = 0;
                const tenSp = this.boDau(sp.ten);
                const hangSp = this.boDau(sp.thuongHieu);
                const monSp = this.boDau(sp.monTheThao);

                if (monTimKiem && sp.monTheThao === monTimKiem) diem += 40;
                if (loaiTimKiem && sp.loaiSanPham === loaiTimKiem) diem += 35;

                if (nganSachToiDa !== null) {
                    if (sp.giaHienThi <= nganSachToiDa) {
                        diem += 25;
                    } else if (sp.giaHienThi <= nganSachToiDa * 1.15) {
                        diem += 5;
                    } else {
                        diem -= 20;
                    }
                }

                for (const tk of tuKhoaTinNhan) {
                    if (tenSp.includes(tk)) diem += 12;
                    if (hangSp.includes(tk)) diem += 15;
                    if (monSp.includes(tk)) diem += 8;
                }

                if (sizeQuanAoDeXuat && sp.loaiSanPham === LoaiSanPham.QUAN_AO) {
                    if (sp.kichCoConHang.includes(sizeQuanAoDeXuat)) diem += 10;
                }

                diem += sp.soSaoTrungBinh * 2;
                if (sp.phanTramGiam > 0) diem += 4;

                return { sp, diem };
            })
            .sort((a, b) => b.diem - a.diem);

        const topSanPham = xepHang.slice(0, 3).map(({ sp }) => {
            const lyDoParts: string[] = [];
            if (monTimKiem && sp.monTheThao === monTimKiem) {
                lyDoParts.push(`Chuyên dụng cho môn ${sp.monTheThao}`);
            } else {
                lyDoParts.push(`Thương hiệu ${sp.thuongHieu} (${sp.monTheThao})`);
            }
            if (nganSachToiDa !== null && sp.giaHienThi <= nganSachToiDa) {
                lyDoParts.push('nằm gọn trong ngân sách của bạn');
            } else if (sp.phanTramGiam > 0) {
                lyDoParts.push(`đang ưu đãi giảm ${sp.phanTramGiam}%`);
            } else {
                lyDoParts.push(`đánh giá ${sp.soSaoTrungBinh}/5 sao`);
            }

            let sizePhuHop: string | null = null;
            if (
                sp.loaiSanPham === LoaiSanPham.QUAN_AO &&
                sizeQuanAoDeXuat &&
                sp.kichCoConHang.includes(sizeQuanAoDeXuat)
            ) {
                sizePhuHop = sizeQuanAoDeXuat;
            } else if (sp.loaiSanPham === LoaiSanPham.GIAY && sizeGiayDeXuat) {
                const matchShoe = sp.kichCoConHang.find((s) =>
                    sizeGiayDeXuat.includes(s),
                );
                sizePhuHop = matchShoe ?? null;
            }

            return {
                id: sp.id,
                ten: sp.ten,
                duongDanNgan: sp.duongDanNgan,
                anhDaiDien: sp.anhDaiDien,
                thuongHieu: sp.thuongHieu,
                monTheThao: sp.monTheThao,
                loaiSanPham: sp.loaiSanPham,
                giaHienThi: sp.giaHienThi,
                giaGoc: sp.giaGoc,
                phanTramGiam: sp.phanTramGiam,
                soSaoTrungBinh: sp.soSaoTrungBinh,
                kichCoConHang: sp.kichCoConHang,
                lyDo: lyDoParts.join(', ') + '.',
                sizePhuHop,
            };
        });

        let sizeDeXuat: string | null = null;
        if (loaiTimKiem === LoaiSanPham.GIAY && sizeGiayDeXuat) {
            sizeDeXuat = `Giày size ${sizeGiayDeXuat} (tham khảo)`;
        } else if (sizeQuanAoDeXuat) {
            sizeDeXuat =
                sizeGiayDeXuat && !loaiTimKiem
                    ? `Quần áo ${sizeQuanAoDeXuat} • Giày ${sizeGiayDeXuat}`
                    : `Quần áo size ${sizeQuanAoDeXuat}`;
        }

        const moTaBoLoc: string[] = [];
        if (monTimKiem) moTaBoLoc.push(`môn ${monTimKiem}`);
        if (loaiTimKiem) moTaBoLoc.push(LOAI_SAN_PHAM_NHAN[loaiTimKiem].toLowerCase());
        if (nganSachToiDa !== null) {
            moTaBoLoc.push(
                `ngân sách tầm ${nganSachToiDa.toLocaleString('vi-VN')}đ`,
            );
        }

        const cacDoan: string[] = [];
        if (chieuCao || canNang) {
            cacDoan.push(
                `Dựa trên chỉ số ${chieuCao ? `${chieuCao}cm` : ''}${chieuCao && canNang ? ' - ' : ''}${canNang ? `${canNang}kg` : ''}, mình gợi ý kích cỡ tham khảo là ${sizeDeXuat ?? 'size M/L'}.`,
            );
        }
        if (moTaBoLoc.length > 0) {
            cacDoan.push(
                `Mình đã lọc nhanh các sản phẩm thật đang còn hàng trong kho SportZone phù hợp với ${moTaBoLoc.join(', ')}:`,
            );
        } else {
            cacDoan.push(
                'Dưới đây là một số sản phẩm nổi bật đang có sẵn hàng tại SportZone để bạn tham khảo. Bạn có thể cho mình biết thêm môn thể thao (Bóng đá, Bóng chuyền, Cầu lông, Chạy bộ) và mức ngân sách để lọc sát hơn nhé!',
            );
        }

        return {
            cauTraLoi: cacDoan.join('\n\n'),
            sizeDeXuat,
            sanPhamGoiY: topSanPham,
            cauHoiGoiY: [
                'Tìm giày chạy bộ dưới 2 triệu',
                'Gợi ý đồ cầu lông cho người mới',
                'Mình cao 1m72 nặng 68kg mặc size gì?',
            ],
            nguonPhanHoi: 'FALLBACK',
            moHinhSuDung: 'smart-fallback-v1',
            daDungHoSoTheChat,
        };
    }

    private boDau(str: string): string {
        return str
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd')
            .toLowerCase();
    }

    private trichXuatChieuCaoCm(text: string): number | null {
        // VD: "1m72", "1m7", "1.72m"
        const matchM = text.match(/1\s*[m.,]\s*(\d{1,2})\b/);
        if (matchM) {
            const phanLe = matchM[1].length === 1 ? Number(matchM[1]) * 10 : Number(matchM[1]);
            const cm = 100 + phanLe;
            if (cm >= 135 && cm <= 210) return cm;
        }
        // VD: "172cm", "172 cm"
        const matchCm = text.match(/\b(1[4-9]\d|20\d)\s*cm\b/);
        if (matchCm) return Number(matchCm[1]);
        return null;
    }

    private trichXuatCanNangKg(text: string): number | null {
        const matchKg = text.match(/\b(\d{2,3})\s*(kg|can)\b/);
        if (matchKg) {
            const kg = Number(matchKg[1]);
            if (kg >= 35 && kg <= 140) return kg;
        }
        return null;
    }

    private trichXuatNganSachVnd(text: string): number | null {
        // VD: "1.5 triệu", "2tr", "1,5tr"
        const matchTrieu = text.match(/(\d+(?:[.,]\d+)?)\s*(trieu|tr)\b/);
        if (matchTrieu) {
            const so = Number(matchTrieu[1].replace(',', '.'));
            if (!Number.isNaN(so) && so > 0 && so <= 50) {
                return Math.round(so * 1_000_000);
            }
        }
        // VD: "500k", "800 nghin"
        const matchK = text.match(/(\d{3,4})\s*(k|nghin|ngan)\b/);
        if (matchK) {
            const so = Number(matchK[1]);
            if (!Number.isNaN(so) && so >= 50) {
                return so * 1000;
            }
        }
        return null;
    }

    private tinhSizeQuanAo(
        chieuCao: number | null,
        canNang: number | null,
        gioiTinh: GioiTinh | null,
    ): string | null {
        if (!chieuCao && !canNang) return null;
        const kg = canNang ?? (chieuCao ? Math.max(45, chieuCao - 105) : 65);
        const cm = chieuCao ?? 168;
        const buTruNu = gioiTinh === GioiTinh.NU ? -4 : 0;
        const diem = kg + buTruNu;

        if (diem < 55 && cm < 165) return 'S';
        if (diem < 65 && cm < 172) return 'M';
        if (diem < 74 && cm < 178) return 'L';
        if (diem < 84) return 'XL';
        return '2XL';
    }

    private tinhSizeGiayThamKhao(
        chieuCao: number | null,
        gioiTinh: GioiTinh | null,
    ): string | null {
        if (!chieuCao) return null;
        if (gioiTinh === GioiTinh.NU) {
            if (chieuCao < 156) return '36-37';
            if (chieuCao < 164) return '37-38';
            if (chieuCao < 172) return '38-39';
            return '39-40';
        }
        if (chieuCao < 164) return '39-40';
        if (chieuCao < 171) return '40-41';
        if (chieuCao < 178) return '41-42';
        if (chieuCao < 185) return '42-43';
        return '43-44';
    }
}

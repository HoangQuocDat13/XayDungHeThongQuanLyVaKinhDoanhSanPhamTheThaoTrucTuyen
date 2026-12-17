import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { LoaiKhuyenMai } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { AiChatMessageDto, AiChatRequestDto } from './dto/ai-chat.dto.js';
import {
    HoSoTheChatNguoiDung,
    KetQuaTuVanAi,
    SanPhamChuanHoa,
    SanPhamGoiYKetQua,
    doiChieuSanPhamTuMySql,
    giaiMaJsonTuAi,
    taoPhanHoiDuPhongThongMinh,
    taoSystemPrompt,
} from './ai-context.helper.js';

export type { HoSoTheChatNguoiDung, KetQuaTuVanAi, SanPhamGoiYKetQua };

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

        return taoPhanHoiDuPhongThongMinh(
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
            'gemini-2.5-flash';

        const danhSachModelThu = Array.from(
            new Set([
                modelUuTien,
                'gemini-2.5-flash',
                'gemini-2.5-flash-lite',
            ]),
        ).slice(0, 3);

        const systemInstructionText = taoSystemPrompt(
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

        const hanChotTongMs = Date.now() + 18000;

        for (const tenModel of danhSachModelThu) {
            const thoiGianConLai = hanChotTongMs - Date.now();
            if (thoiGianConLai <= 1500) {
                break;
            }
            const timeoutModelMs = Math.min(7000, thoiGianConLai);
            const controller = new AbortController();
            const timeoutId = setTimeout(() => controller.abort(), timeoutModelMs);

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

                const parsed = giaiMaJsonTuAi(rawText);
                if (!parsed || !parsed.cauTraLoi) {
                    this.logger.warn(
                        `Gemini model "${tenModel}" không trả về JSON đúng cấu trúc.`,
                    );
                    continue;
                }

                const sanPhamGoiY = doiChieuSanPhamTuMySql(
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
}

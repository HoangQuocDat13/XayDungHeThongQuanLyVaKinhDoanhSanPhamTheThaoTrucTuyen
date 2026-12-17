import { GioiTinh, LoaiSanPham } from '@prisma/client';
import { AiChatMessageDto } from './dto/ai-chat.dto.js';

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

export interface SanPhamChuanHoa {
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

export interface GeminiJsonPayload {
    cauTraLoi?: string;
    sizeDeXuat?: string | null;
    sanPhamGoiY?: Array<{
        sanPhamId?: string;
        lyDo?: string;
        sizePhuHop?: string | null;
    }>;
    cauHoiGoiY?: string[];
}

export const LOAI_SAN_PHAM_NHAN: Record<LoaiSanPham, string> = {
    GIAY: 'Giày thể thao',
    QUAN_AO: 'Quần áo thể thao',
    DUNG_CU: 'Dụng cụ thi đấu',
    PHU_KIEN: 'Phụ kiện thể thao',
};

export function taoSystemPrompt(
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

export function giaiMaJsonTuAi(rawText: string): GeminiJsonPayload | null {
    const cleaned = rawText
        .replace(/^```json\s*/i, '')
        .replace(/^```\s*/i, '')
        .replace(/\s*```$/i, '')
        .trim();

    try {
        return JSON.parse(cleaned) as GeminiJsonPayload;
    } catch {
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

export function doiChieuSanPhamTuMySql(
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

function boDau(str: string): string {
    return str
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .replace(/đ/g, 'd')
        .replace(/Đ/g, 'd')
        .toLowerCase();
}

function trichXuatChieuCaoCm(text: string): number | null {
    const matchM = text.match(/1\s*[m.,]\s*(\d{1,2})\b/);
    if (matchM) {
        const phanLe = matchM[1].length === 1 ? Number(matchM[1]) * 10 : Number(matchM[1]);
        const cm = 100 + phanLe;
        if (cm >= 135 && cm <= 210) return cm;
    }
    const matchCm = text.match(/\b(1[4-9]\d|20\d)\s*cm\b/);
    if (matchCm) return Number(matchCm[1]);
    return null;
}

function trichXuatCanNangKg(text: string): number | null {
    const matchKg = text.match(/\b(\d{2,3})\s*(kg|can)\b/);
    if (matchKg) {
        const kg = Number(matchKg[1]);
        if (kg >= 35 && kg <= 140) return kg;
    }
    return null;
}

function trichXuatNganSachVnd(text: string): number | null {
    const matchTrieu = text.match(/(\d+(?:[.,]\d+)?)\s*(trieu|tr)\b/);
    if (matchTrieu) {
        const so = Number(matchTrieu[1].replace(',', '.'));
        if (!Number.isNaN(so) && so > 0 && so <= 50) {
            return Math.round(so * 1_000_000);
        }
    }
    const matchK = text.match(/(\d{3,4})\s*(k|nghin|ngan)\b/);
    if (matchK) {
        const so = Number(matchK[1]);
        if (!Number.isNaN(so) && so >= 50) {
            return so * 1000;
        }
    }
    return null;
}

function tinhSizeQuanAo(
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

function tinhSizeGiayThamKhao(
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

export function taoPhanHoiDuPhongThongMinh(
    tinNhan: string,
    lichSu: AiChatMessageDto[],
    hoSo: HoSoTheChatNguoiDung | null,
    danhMucSanPham: SanPhamChuanHoa[],
    daDungHoSoTheChat: boolean,
): KetQuaTuVanAi {
    const vanBanPhanTich = boDau(
        [
            ...lichSu.filter((m) => m.role === 'user').slice(-2).map((m) => m.content),
            tinNhan,
        ].join(' '),
    );
    const tinNhanKhongDau = boDau(tinNhan);

    const chieuCao = trichXuatChieuCaoCm(tinNhanKhongDau) ?? hoSo?.chieuCao ?? null;
    const canNang = trichXuatCanNangKg(tinNhanKhongDau) ?? hoSo?.canNang ?? null;
    const gioiTinh = hoSo?.gioiTinh ?? null;

    const sizeQuanAoDeXuat = tinhSizeQuanAo(chieuCao, canNang, gioiTinh);
    const sizeGiayDeXuat = tinhSizeGiayThamKhao(chieuCao, gioiTinh);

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

    const nganSachToiDa = trichXuatNganSachVnd(vanBanPhanTich);

    const tuKhoaTinNhan = tinNhanKhongDau
        .split(/[^a-z0-9]+/)
        .filter((t) => t.length >= 2);

    const xepHang = danhMucSanPham
        .map((sp) => {
            let diem = 0;
            const tenSp = boDau(sp.ten);
            const hangSp = boDau(sp.thuongHieu);
            const monSp = boDau(sp.monTheThao);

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
        moTaBoLoc.push(`ngân sách tầm ${nganSachToiDa.toLocaleString('vi-VN')}đ`);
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

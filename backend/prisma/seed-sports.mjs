import 'dotenv/config';
import {
    PrismaClient,
    LoaiSanPham,
    LoaiBienDongKho,
    LoaiKhuyenMai,
    VaiTro,
} from '@prisma/client';
import { PrismaMariaDb } from '@prisma/adapter-mariadb';

const dbUrl = process.env.DATABASE_URL;
if (!dbUrl) {
    throw new Error('Chưa cấu hình DATABASE_URL trong file backend/.env');
}

const parsedDbUrl = new URL(dbUrl);
const sslParam =
    parsedDbUrl.searchParams.get('ssl-mode') ||
    parsedDbUrl.searchParams.get('sslmode') ||
    parsedDbUrl.searchParams.get('ssl') ||
    '';
const canBatSsl =
    sslParam !== '' &&
    sslParam.toLowerCase() !== 'false' &&
    sslParam.toLowerCase() !== 'disabled';

const adapter = new PrismaMariaDb({
    host: parsedDbUrl.hostname,
    port: parsedDbUrl.port ? Number(parsedDbUrl.port) : 3306,
    user: decodeURIComponent(parsedDbUrl.username),
    password: decodeURIComponent(parsedDbUrl.password),
    database: parsedDbUrl.pathname.replace(/^\//, ''),
    allowPublicKeyRetrieval: true,
    ...(canBatSsl ? { ssl: { rejectUnauthorized: false } } : {}),
});
const prisma = new PrismaClient({ adapter });

const IS_RESET_MODE = process.argv.includes('--reset');

const DANH_SACH_MON_THE_THAO = [
    { ten: 'Bóng đá', duongDanNgan: 'bong-da' },
    { ten: 'Bóng chuyền', duongDanNgan: 'bong-chuyen' },
    { ten: 'Cầu lông', duongDanNgan: 'cau-long' },
    { ten: 'Chạy bộ', duongDanNgan: 'chay-bo' },
];

const DANH_SACH_THUONG_HIEU = [
    {
        ten: 'Nike',
        anhLogo: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=400&q=80',
    },
    {
        ten: 'Adidas',
        anhLogo: 'https://images.unsplash.com/photo-1518002171953-a080ee817e1f?auto=format&fit=crop&w=400&q=80',
    },
    {
        ten: 'Mizuno',
        anhLogo: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=400&q=80',
    },
    {
        ten: 'Yonex',
        anhLogo: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=400&q=80',
    },
    {
        ten: 'Asics',
        anhLogo: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=400&q=80',
    },
    {
        ten: 'Mikasa',
        anhLogo: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=400&q=80',
    },
    {
        ten: 'Li-Ning',
        anhLogo: 'https://images.unsplash.com/photo-1613918431703-aa50889e3be9?auto=format&fit=crop&w=400&q=80',
    },
    {
        ten: 'Puma',
        anhLogo: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=400&q=80',
    },
];

const DANH_SACH_SAN_PHAM_MAU = [
    // ==================== 1. BÓNG ĐÁ (8 SẢN PHẨM) ====================
    {
        ten: 'Giày bóng đá sân cỏ nhân tạo Mizuno Morelia Neo IV Pro TF',
        duongDanNgan: 'giay-bong-da-mizuno-morelia-neo-iv-pro-tf',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'bong-da',
        thuongHieuTen: 'Mizuno',
        moTa: 'Giày đá bóng sân cỏ nhân tạo Mizuno Morelia Neo IV Pro TF làm từ da Kangaroo mềm mại ở phần mũi giày, đem lại cảm giác chạm bóng chân thật, đế chữ L bám sân cực tốt và đệm giảm chấn êm ái.',
        anhDaiDien: 'https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1560272564-c83b66b1ad12?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'MZ-NEO4-WHT-40', kichCo: '40', mauSac: 'Trắng Vàng', gia: 2450000, soLuongTon: 15 },
            { sku: 'MZ-NEO4-WHT-41', kichCo: '41', mauSac: 'Trắng Vàng', gia: 2450000, soLuongTon: 20 },
            { sku: 'MZ-NEO4-WHT-42', kichCo: '42', mauSac: 'Trắng Vàng', gia: 2450000, soLuongTon: 18 },
            { sku: 'MZ-NEO4-BLK-41', kichCo: '41', mauSac: 'Đen Đỏ', gia: 2450000, soLuongTon: 12 },
            { sku: 'MZ-NEO4-BLK-42', kichCo: '42', mauSac: 'Đen Đỏ', gia: 2450000, soLuongTon: 10 },
        ],
    },
    {
        ten: 'Giày bóng đá Nike Zoom Mercurial Vapor 16 Academy TF',
        duongDanNgan: 'giay-bong-da-nike-zoom-mercurial-vapor-16-tf',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'bong-da',
        thuongHieuTen: 'Nike',
        moTa: 'Mẫu giày tốc độ cho sân cỏ nhân tạo với đệm gót Air Zoom đàn hồi, thân giày NikeSkin vân nổi tăng độ xoáy khi sút và bứt tốc cực nhanh ở hai hành lang cánh.',
        anhDaiDien: 'https://images.unsplash.com/photo-1560272564-c83b66b1ad12?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1511886929837-354d827aae26?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'NK-VAP16-BLU-39', kichCo: '39', mauSac: 'Xanh Băng', gia: 2190000, soLuongTon: 12 },
            { sku: 'NK-VAP16-BLU-40', kichCo: '40', mauSac: 'Xanh Băng', gia: 2190000, soLuongTon: 16 },
            { sku: 'NK-VAP16-BLU-41', kichCo: '41', mauSac: 'Xanh Băng', gia: 2190000, soLuongTon: 20 },
            { sku: 'NK-VAP16-BLU-42', kichCo: '42', mauSac: 'Xanh Băng', gia: 2190000, soLuongTon: 14 },
        ],
    },
    {
        ten: 'Giày bóng đá sân cỏ nhân tạo Puma Future 7 Match TT',
        duongDanNgan: 'giay-bong-da-puma-future-7-match-tt',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'bong-da',
        thuongHieuTen: 'Puma',
        moTa: 'Phom giày thoải mái cho bàn chân bè người Việt, công nghệ FUZIONFIT360 ôm gọn mu bàn chân không cần buộc dây quá chặt, đế đinh dăm cao su siêu bền dưới 2 triệu đồng.',
        anhDaiDien: 'https://images.unsplash.com/photo-1579952363873-27f3bade9f55?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'PM-FUT7-PNK-40', kichCo: '40', mauSac: 'Hồng Cam', gia: 1790000, soLuongTon: 14 },
            { sku: 'PM-FUT7-PNK-41', kichCo: '41', mauSac: 'Hồng Cam', gia: 1790000, soLuongTon: 18 },
            { sku: 'PM-FUT7-BLK-42', kichCo: '42', mauSac: 'Đen Xám', gia: 1790000, soLuongTon: 15 },
            { sku: 'PM-FUT7-BLK-43', kichCo: '43', mauSac: 'Đen Xám', gia: 1790000, soLuongTon: 10 },
        ],
    },
    {
        ten: 'Bộ quần áo đấu bóng đá Adidas Tiro 24 Competition',
        duongDanNgan: 'bo-quan-ao-dau-bong-da-adidas-tiro-24',
        loaiSanPham: LoaiSanPham.QUAN_AO,
        monSlug: 'bong-da',
        thuongHieuTen: 'Adidas',
        moTa: 'Bộ trang phục thi đấu bóng đá Adidas Tiro 24 tích hợp công nghệ AEROREADY thấm hút mồ hôi nhanh, chất vải Polyester tái chế siêu nhẹ và phom dáng Slim Fit tôn dáng cầu thủ.',
        anhDaiDien: 'https://images.unsplash.com/photo-1522778119026-d647f0596c20?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'AD-TIRO24-RED-M', kichCo: 'M', mauSac: 'Đỏ Trắng', gia: 690000, soLuongTon: 25 },
            { sku: 'AD-TIRO24-RED-L', kichCo: 'L', mauSac: 'Đỏ Trắng', gia: 690000, soLuongTon: 30 },
            { sku: 'AD-TIRO24-RED-XL', kichCo: 'XL', mauSac: 'Đỏ Trắng', gia: 690000, soLuongTon: 20 },
            { sku: 'AD-TIRO24-BLU-L', kichCo: 'L', mauSac: 'Xanh Navy', gia: 690000, soLuongTon: 22 },
        ],
    },
    {
        ten: 'Áo khoác tập luyện bóng đá Nike Dri-FIT Academy Pro',
        duongDanNgan: 'ao-khoac-tap-luyen-bong-da-nike-academy-pro',
        loaiSanPham: LoaiSanPham.QUAN_AO,
        monSlug: 'bong-da',
        thuongHieuTen: 'Nike',
        moTa: 'Áo khoác thể thao nhẹ thoáng khí dùng khi khởi động ra sân buổi sáng/tối, chất liệu Dri-FIT cản gió nhẹ và có 2 túi khóa kéo tiện lợi đựng đồ cá nhân.',
        anhDaiDien: 'https://images.unsplash.com/photo-1517466787929-bc90951d0974?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'NK-ACAPRO-BLK-M', kichCo: 'M', mauSac: 'Đen Xám', gia: 1150000, soLuongTon: 18 },
            { sku: 'NK-ACAPRO-BLK-L', kichCo: 'L', mauSac: 'Đen Xám', gia: 1150000, soLuongTon: 22 },
            { sku: 'NK-ACAPRO-BLK-XL', kichCo: 'XL', mauSac: 'Đen Xám', gia: 1150000, soLuongTon: 14 },
        ],
    },
    {
        ten: 'Quả bóng đá tiêu chuẩn thi đấu Adidas Fussballliebe League',
        duongDanNgan: 'qua-bong-da-adidas-fussballliebe-league',
        loaiSanPham: LoaiSanPham.DUNG_CU,
        monSlug: 'bong-da',
        thuongHieuTen: 'Adidas',
        moTa: 'Quả bóng đá cấu trúc ép nhiệt TSBE không đường chỉ may, hạn chế thấm nước tối đa khi thi đấu dưới mưa và giữ áp suất hơi ổn định trên cả sân cỏ tự nhiên lẫn nhân tạo.',
        anhDaiDien: 'https://images.unsplash.com/photo-1614632537423-1e6c2e7e0aab?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'AD-BALL-SZ4', kichCo: 'Size 4', mauSac: 'Trắng Đa Sắc', gia: 850000, soLuongTon: 18 },
            { sku: 'AD-BALL-SZ5', kichCo: 'Size 5', mauSac: 'Trắng Đa Sắc', gia: 950000, soLuongTon: 24 },
        ],
    },
    {
        ten: 'Găng tay thủ môn Adidas Predator Match Fingersave',
        duongDanNgan: 'gang-tay-thu-mon-adidas-predator-match-fingersave',
        loaiSanPham: LoaiSanPham.PHU_KIEN,
        monSlug: 'bong-da',
        thuongHieuTen: 'Adidas',
        moTa: 'Găng tay thủ môn mặt mút Soft Grip Pro dày 3.5mm bắt dính bóng trong mọi thời tiết, tích hợp thanh xương bảo vệ ngón tay chống lật khớp khi cản phá cú sút mạnh.',
        anhDaiDien: 'https://images.unsplash.com/photo-1551958219-acbc608c6377?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'AD-GK-PRED-8', kichCo: 'Size 8', mauSac: 'Đen Cam', gia: 650000, soLuongTon: 16 },
            { sku: 'AD-GK-PRED-9', kichCo: 'Size 9', mauSac: 'Đen Cam', gia: 650000, soLuongTon: 20 },
            { sku: 'AD-GK-PRED-10', kichCo: 'Size 10', mauSac: 'Đen Cam', gia: 650000, soLuongTon: 12 },
        ],
    },
    {
        ten: 'Tất bóng đá chống trượt hạt cao su & Bọc ống đồng Nike Guard',
        duongDanNgan: 'tat-bong-da-chong-truot-va-boc-ong-dong-nike',
        loaiSanPham: LoaiSanPham.PHU_KIEN,
        monSlug: 'bong-da',
        thuongHieuTen: 'Nike',
        moTa: 'Combo tất vớ bóng đá dệt hạt silicon chống trượt lòng bàn chân giúp bứt tốc chắc chắn trong giày, đi kèm tùy chọn bọc ống đồng bảo vệ xương ống chân khi tranh chấp.',
        anhDaiDien: 'https://images.unsplash.com/photo-1586350977771-b3b0abd50c82?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'NK-SOCK-WHT-FS', kichCo: 'Freesize', mauSac: 'Tất Trắng', gia: 150000, soLuongTon: 50 },
            { sku: 'NK-SOCK-BLK-FS', kichCo: 'Freesize', mauSac: 'Tất Đen', gia: 150000, soLuongTon: 45 },
            { sku: 'NK-GUARD-BLK-M', kichCo: 'M', mauSac: 'Bọc Ống Đồng Đen', gia: 320000, soLuongTon: 25 },
        ],
    },

    // ==================== 2. BÓNG CHUYỀN (8 SẢN PHẨM) ====================
    {
        ten: 'Giày bóng chuyền chuyên dụng Asics Sky Elite FF MT 3',
        duongDanNgan: 'giay-bong-chuyen-asics-sky-elite-ff-mt-3',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Asics',
        moTa: 'Giày bóng chuyền cổ lửng Asics Sky Elite FF MT 3 thiết kế riêng cho các tay đập chủ công với đệm FLYTEFOAM Propel tăng lực bật nhảy và công nghệ TWISTRUSS chống lật cổ chân khi tiếp đất.',
        anhDaiDien: 'https://images.unsplash.com/photo-1595950653106-6c9ebd614d3a?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'AS-SKY3-WHT-40', kichCo: '40', mauSac: 'Trắng Xanh', gia: 3150000, soLuongTon: 10 },
            { sku: 'AS-SKY3-WHT-41', kichCo: '41', mauSac: 'Trắng Xanh', gia: 3150000, soLuongTon: 14 },
            { sku: 'AS-SKY3-WHT-42', kichCo: '42', mauSac: 'Trắng Xanh', gia: 3150000, soLuongTon: 16 },
            { sku: 'AS-SKY3-WHT-43', kichCo: '43', mauSac: 'Trắng Xanh', gia: 3150000, soLuongTon: 12 },
        ],
    },
    {
        ten: 'Giày bóng chuyền Mizuno Wave Lightning Z8 bám sân',
        duongDanNgan: 'giay-bong-chuyen-mizuno-wave-lightning-z8',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Mizuno',
        moTa: 'Siêu phẩm tốc độ và bật nhảy cho vị trí chuyền hai & chủ công với tấm sóng Mizuno Wave kết hợp đệm Enerzy đàn hồi vượt trội, đế cao su XG chống trơn trên cả sân gỗ và sân bê tông.',
        anhDaiDien: 'https://images.unsplash.com/photo-1606107557195-0e29a4b5b4aa?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'MZ-WLZ8-WHT-39', kichCo: '39', mauSac: 'Trắng Bạc', gia: 2890000, soLuongTon: 10 },
            { sku: 'MZ-WLZ8-WHT-40', kichCo: '40', mauSac: 'Trắng Bạc', gia: 2890000, soLuongTon: 14 },
            { sku: 'MZ-WLZ8-WHT-41', kichCo: '41', mauSac: 'Trắng Bạc', gia: 2890000, soLuongTon: 16 },
            { sku: 'MZ-WLZ8-WHT-42', kichCo: '42', mauSac: 'Trắng Bạc', gia: 2890000, soLuongTon: 12 },
        ],
    },
    {
        ten: 'Giày bóng chuyền Asics Upcourt 6 cho người mới chơi',
        duongDanNgan: 'giay-bong-chuyen-asics-upcourt-6',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Asics',
        moTa: 'Lựa chọn tối ưu chi phí dưới 1.5 triệu cho sinh viên và người chơi phong trào. Thân lưới mesh siêu thoáng, trọng lượng nhẹ giúp di chuyển phòng thủ linh hoạt suốt trận.',
        anhDaiDien: 'https://images.unsplash.com/photo-1551107696-a4b0c5a0d9a2?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'AS-UPC6-BLK-38', kichCo: '38', mauSac: 'Đen Trắng', gia: 1450000, soLuongTon: 14 },
            { sku: 'AS-UPC6-BLK-40', kichCo: '40', mauSac: 'Đen Trắng', gia: 1450000, soLuongTon: 18 },
            { sku: 'AS-UPC6-BLK-41', kichCo: '41', mauSac: 'Đen Trắng', gia: 1450000, soLuongTon: 20 },
            { sku: 'AS-UPC6-BLK-42', kichCo: '42', mauSac: 'Đen Trắng', gia: 1450000, soLuongTon: 15 },
        ],
    },
    {
        ten: 'Bộ trang phục thi đấu bóng chuyền Mizuno Lightning Pro',
        duongDanNgan: 'bo-trang-phuc-bong-chuyen-mizuno-lightning-pro',
        loaiSanPham: LoaiSanPham.QUAN_AO,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Mizuno',
        moTa: 'Bộ quần áo thi đấu bóng chuyền co giãn 4 chiều giúp vung tay đập bóng và cứu bóng linh hoạt, bề mặt vải dệt lỗ thoáng khí giữ cơ thể khô ráo suốt 5 hiệp đấu.',
        anhDaiDien: 'https://images.unsplash.com/photo-1515886657613-9f3515b0c78f?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'MZ-VBKIT-BLU-S', kichCo: 'S', mauSac: 'Xanh Dương', gia: 580000, soLuongTon: 16 },
            { sku: 'MZ-VBKIT-BLU-M', kichCo: 'M', mauSac: 'Xanh Dương', gia: 580000, soLuongTon: 20 },
            { sku: 'MZ-VBKIT-BLU-L', kichCo: 'L', mauSac: 'Xanh Dương', gia: 580000, soLuongTon: 25 },
            { sku: 'MZ-VBKIT-BLU-XL', kichCo: 'XL', mauSac: 'Xanh Dương', gia: 580000, soLuongTon: 18 },
        ],
    },
    {
        ten: 'Quần Short thi đấu bóng chuyền Asics Court Flex',
        duongDanNgan: 'quan-short-bong-chuyen-asics-court-flex',
        loaiSanPham: LoaiSanPham.QUAN_AO,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Asics',
        moTa: 'Quần đùi bóng chuyền chất vải dệt thoi siêu nhẹ, xẻ tà hai bên giúp bật nhảy và xoạc chân cứu bóng không bị vướng, cạp chun mềm có dây rút chắc chắn.',
        anhDaiDien: 'https://images.unsplash.com/photo-1591195853828-11db59a44f6b?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'AS-VBSH-BLK-M', kichCo: 'M', mauSac: 'Đen', gia: 450000, soLuongTon: 22 },
            { sku: 'AS-VBSH-BLK-L', kichCo: 'L', mauSac: 'Đen', gia: 450000, soLuongTon: 26 },
            { sku: 'AS-VBSH-NVY-XL', kichCo: 'XL', mauSac: 'Xanh Than', gia: 450000, soLuongTon: 18 },
        ],
    },
    {
        ten: 'Quả bóng chuyền thi đấu tiêu chuẩn FIVB Mikasa V200W',
        duongDanNgan: 'qua-bong-chuyen-thi-dau-mikasa-v200w',
        loaiSanPham: LoaiSanPham.DUNG_CU,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Mikasa',
        moTa: 'Quả bóng chuyền thi đấu chính thức Mikasa V200W thiết kế 18 mảng cân bằng khí động học với bề mặt da Microfiber chấm lõm kép giúp ổn định quỹ đạo bay và kiểm soát bước một chuẩn xác.',
        anhDaiDien: 'https://images.unsplash.com/photo-1612872087720-bb876e2e67d1?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'MK-V200W-SZ5', kichCo: 'Size 5', mauSac: 'Vàng Xanh Chuẩn FIVB', gia: 1650000, soLuongTon: 20 },
        ],
    },
    {
        ten: 'Quả bóng chuyền tập luyện da mềm Mikasa MVA300',
        duongDanNgan: 'qua-bong-chuyen-tap-luyen-mikasa-mva300',
        loaiSanPham: LoaiSanPham.DUNG_CU,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Mikasa',
        moTa: 'Dòng bóng chuyền phổ biến cho tập luyện câu lạc bộ và giải sinh viên, lớp da PU mềm êm tay không gây đau cổ tay khi đệm bóng nhiều giờ liền.',
        anhDaiDien: 'https://images.unsplash.com/photo-1592656094267-764a45160876?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'MK-MVA300-SZ5', kichCo: 'Size 5', mauSac: 'Vàng Xanh', gia: 920000, soLuongTon: 28 },
        ],
    },
    {
        ten: 'Băng bảo vệ đầu gối bóng chuyền đệm mút dày Mizuno KneePad',
        duongDanNgan: 'bang-bao-ve-dau-goi-bong-chuyen-mizuno-kneepad',
        loaiSanPham: LoaiSanPham.PHU_KIEN,
        monSlug: 'bong-chuyen',
        thuongHieuTen: 'Mizuno',
        moTa: 'Cặp bó gối bóng chuyền chuyên dụng với lớp đệm EVA phân vùng bảo vệ toàn diện xương bánh chè khi bay người cứu bóng trên mặt sân cứng.',
        anhDaiDien: 'https://images.unsplash.com/photo-1571019613454-1cb2f99b2d8b?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'MZ-KNEE-BLK-M', kichCo: 'M', mauSac: 'Đen', gia: 420000, soLuongTon: 30 },
            { sku: 'MZ-KNEE-BLK-L', kichCo: 'L', mauSac: 'Đen', gia: 420000, soLuongTon: 28 },
        ],
    },

    // ==================== 3. CẦU LÔNG (8 SẢN PHẨM) ====================
    {
        ten: 'Vợt cầu lông Yonex Astrox 88D Pro Chính Hãng',
        duongDanNgan: 'vot-cau-long-yonex-astrox-88d-pro',
        loaiSanPham: LoaiSanPham.DUNG_CU,
        monSlug: 'cau-long',
        thuongHieuTen: 'Yonex',
        moTa: 'Vợt cầu lông chuyên công Yonex Astrox 88D Pro dành cho người chơi tấn công mạnh mẽ từ cầu sau, khung vợt Rotational Generator System chuyển hóa lực đập cầu uy lực và chuẩn xác.',
        anhDaiDien: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1613918431703-aa50889e3be9?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'YN-88DPRO-4U', kichCo: '4U', mauSac: 'Đen Bạc', gia: 4190000, soLuongTon: 12 },
            { sku: 'YN-88DPRO-3U', kichCo: '3U', mauSac: 'Đen Bạc', gia: 4190000, soLuongTon: 8 },
        ],
    },
    {
        ten: 'Vợt cầu lông Li-Ning Windstorm 72 siêu nhẹ cho người mới',
        duongDanNgan: 'vot-cau-long-lining-windstorm-72-sieu-nhe',
        loaiSanPham: LoaiSanPham.DUNG_CU,
        monSlug: 'cau-long',
        thuongHieuTen: 'Li-Ning',
        moTa: 'Cây vợt cầu lông siêu nhẹ chỉ 72g (5U), thân dẻo trợ lực cực tốt giúp người mới chơi và nữ giới phông cầu cuối sân nhẹ nhàng, phản tạt nhanh không mỏi cổ tay.',
        anhDaiDien: 'https://images.unsplash.com/photo-1613918431703-aa50889e3be9?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'LN-WS72-5U-PUR', kichCo: '5U', mauSac: 'Tím Bạc', gia: 1690000, soLuongTon: 18 },
            { sku: 'LN-WS72-5U-BLU', kichCo: '5U', mauSac: 'Xanh Ngọc', gia: 1690000, soLuongTon: 16 },
        ],
    },
    {
        ten: 'Ống 12 quả cầu lông vũ tự nhiên Yonex Aerosensa 30',
        duongDanNgan: 'ong-12-qua-cau-long-yonex-aerosensa-30',
        loaiSanPham: LoaiSanPham.DUNG_CU,
        monSlug: 'cau-long',
        thuongHieuTen: 'Yonex',
        moTa: 'Ống 12 quả cầu lông vũ ngỗng tự nhiên tuyển chọn, độ bền cánh cầu cao, quỹ đạo bay ổn định chuẩn tốc độ 77 dùng cho cả tập luyện nâng cao và thi đấu phong trào.',
        anhDaiDien: 'https://images.unsplash.com/photo-1626224583764-f87db24ac4ea?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'YN-AS30-SP77', kichCo: 'Tốc độ 77', mauSac: 'Trắng (Ống 12 quả)', gia: 620000, soLuongTon: 40 },
        ],
    },
    {
        ten: 'Giày cầu lông Yonex Power Cushion 65Z3',
        duongDanNgan: 'giay-cau-long-yonex-power-cushion-65z3',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'cau-long',
        thuongHieuTen: 'Yonex',
        moTa: 'Đôi giày cầu lông toàn diện nhất của Yonex với đệm Power Cushion+ hấp thụ chấn động gấp 3 lần và đế Radial Blade Sole bám sân thảm tuyệt đối trong các pha đổi hướng đột ngột.',
        anhDaiDien: 'https://images.unsplash.com/photo-1560769629-975ec94e6a86?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'YN-65Z3-WHT-39', kichCo: '39', mauSac: 'Trắng Đỏ', gia: 2790000, soLuongTon: 10 },
            { sku: 'YN-65Z3-WHT-40', kichCo: '40', mauSac: 'Trắng Đỏ', gia: 2790000, soLuongTon: 15 },
            { sku: 'YN-65Z3-WHT-41', kichCo: '41', mauSac: 'Trắng Đỏ', gia: 2790000, soLuongTon: 18 },
            { sku: 'YN-65Z3-WHT-42', kichCo: '42', mauSac: 'Trắng Đỏ', gia: 2790000, soLuongTon: 14 },
        ],
    },
    {
        ten: 'Giày cầu lông Li-Ning Ultra Fly IV thoáng khí',
        duongDanNgan: 'giay-cau-long-lining-ultra-fly-iv',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'cau-long',
        thuongHieuTen: 'Li-Ning',
        moTa: 'Giày cầu lông phân khúc tầm trung dưới 1.5 triệu được yêu thích nhất với thanh TPU chống xoắn giữa bàn chân, mũi giày gia cố chống mài mòn khi kéo bước cứu cầu.',
        anhDaiDien: 'https://images.unsplash.com/photo-1549298916-b41d501d3772?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'LN-UF4-WHT-39', kichCo: '39', mauSac: 'Trắng Xanh', gia: 1390000, soLuongTon: 14 },
            { sku: 'LN-UF4-WHT-40', kichCo: '40', mauSac: 'Trắng Xanh', gia: 1390000, soLuongTon: 18 },
            { sku: 'LN-UF4-WHT-41', kichCo: '41', mauSac: 'Trắng Xanh', gia: 1390000, soLuongTon: 22 },
            { sku: 'LN-UF4-WHT-42', kichCo: '42', mauSac: 'Trắng Xanh', gia: 1390000, soLuongTon: 16 },
        ],
    },
    {
        ten: 'Áo Polo cầu lông Yonex VeryCool Dry Tournament',
        duongDanNgan: 'ao-polo-cau-long-yonex-verycool-dry',
        loaiSanPham: LoaiSanPham.QUAN_AO,
        monSlug: 'cau-long',
        thuongHieuTen: 'Yonex',
        moTa: 'Áo đấu cầu lông công nghệ VeryCool làm mát cơ thể tới 3 độ C khi vận động cường độ cao, chống tia UV và không bám dính mồ hôi.',
        anhDaiDien: 'https://images.unsplash.com/photo-1581655353564-df123a1eb820?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'YN-POLO-WHT-S', kichCo: 'S', mauSac: 'Trắng Xanh', gia: 550000, soLuongTon: 16 },
            { sku: 'YN-POLO-WHT-M', kichCo: 'M', mauSac: 'Trắng Xanh', gia: 550000, soLuongTon: 22 },
            { sku: 'YN-POLO-WHT-L', kichCo: 'L', mauSac: 'Trắng Xanh', gia: 550000, soLuongTon: 26 },
            { sku: 'YN-POLO-WHT-XL', kichCo: 'XL', mauSac: 'Trắng Xanh', gia: 550000, soLuongTon: 18 },
        ],
    },
    {
        ten: 'Balo cầu lông 2 ngăn chống sốc có ngăn giày Yonex Pro',
        duongDanNgan: 'balo-cau-long-yonex-pro-backpack',
        loaiSanPham: LoaiSanPham.PHU_KIEN,
        monSlug: 'cau-long',
        thuongHieuTen: 'Yonex',
        moTa: 'Balo cầu lông chuyên dụng sức chứa 2-3 cây vợt, có ngăn đựng giày tách biệt thoáng khí phía đáy và ngăn chống thấm đựng quần áo, ống cầu.',
        anhDaiDien: 'https://images.unsplash.com/photo-1553062407-98eeb64c6a62?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'YN-BAG-BLK-FS', kichCo: 'Freesize', mauSac: 'Đen Xanh Navy', gia: 980000, soLuongTon: 20 },
            { sku: 'YN-BAG-WHT-FS', kichCo: 'Freesize', mauSac: 'Trắng Đỏ', gia: 980000, soLuongTon: 15 },
        ],
    },
    {
        ten: 'Tất cầu lông cổ dày giảm chấn & Cuốn cán vợt Yonex AC102EX',
        duongDanNgan: 'tat-cau-long-co-day-va-cuon-can-yonex-ac102ex',
        loaiSanPham: LoaiSanPham.PHU_KIEN,
        monSlug: 'cau-long',
        thuongHieuTen: 'Yonex',
        moTa: 'Phụ kiện thiết yếu cho người chơi cầu lông: Tất dệt xù dày bảo vệ gót chân và mũi chân khỏi phồng rộp, hoặc vỉ 3 cuốn cán vợt chống trơn trượt mồ hôi tay.',
        anhDaiDien: 'https://images.unsplash.com/photo-1582966772680-860e372bb558?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'YN-SOCK-WHT', kichCo: 'Freesize', mauSac: 'Tất Trắng Cổ Dày', gia: 140000, soLuongTon: 60 },
            { sku: 'YN-GRIP-YEL', kichCo: 'Freesize', mauSac: 'Vỉ 3 Cuốn Cán Vàng', gia: 110000, soLuongTon: 80 },
        ],
    },

    // ==================== 4. CHẠY BỘ (8 SẢN PHẨM) ====================
    {
        ten: 'Giày chạy bộ đường dài Nike Air Zoom Pegasus 41',
        duongDanNgan: 'giay-chay-bo-nike-air-zoom-pegasus-41',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Nike',
        moTa: 'Giày chạy bộ quốc dân Nike Air Zoom Pegasus 41 nâng cấp đệm ReactX hoàn trả năng lượng cao hơn 13% kết hợp 2 túi khí Air Zoom ở mũi và gót giày, lý tưởng cho cả chạy tập hằng ngày lẫn Half-Marathon.',
        anhDaiDien: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [
            'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=900&q=80',
            'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=900&q=80',
        ],
        bienThe: [
            { sku: 'NK-PEG41-GRN-39', kichCo: '39', mauSac: 'Xanh Neon', gia: 3490000, soLuongTon: 12 },
            { sku: 'NK-PEG41-GRN-40', kichCo: '40', mauSac: 'Xanh Neon', gia: 3490000, soLuongTon: 18 },
            { sku: 'NK-PEG41-GRN-41', kichCo: '41', mauSac: 'Xanh Neon', gia: 3490000, soLuongTon: 20 },
            { sku: 'NK-PEG41-GRN-42', kichCo: '42', mauSac: 'Xanh Neon', gia: 3490000, soLuongTon: 16 },
            { sku: 'NK-PEG41-BLK-42', kichCo: '42', mauSac: 'Đen Trắng', gia: 3490000, soLuongTon: 15 },
        ],
    },
    {
        ten: 'Giày chạy bộ đệm êm tối đa Asics Gel-Nimbus 26',
        duongDanNgan: 'giay-chay-bo-asics-gel-nimbus-26',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Asics',
        moTa: 'Dòng giày chạy bộ giảm chấn êm bậc nhất thế giới với đệm FF BLAST PLUS ECO và công nghệ PureGEL bảo vệ khớp gối hoàn hảo cho chạy phục hồi, người mới tập và runner cân nặng lớn.',
        anhDaiDien: 'https://images.unsplash.com/photo-1460353581641-37baddab0fa2?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'AS-NIM26-BLU-39', kichCo: '39', mauSac: 'Xanh Dương Nhạt', gia: 3890000, soLuongTon: 10 },
            { sku: 'AS-NIM26-BLU-40', kichCo: '40', mauSac: 'Xanh Dương Nhạt', gia: 3890000, soLuongTon: 14 },
            { sku: 'AS-NIM26-BLU-41', kichCo: '41', mauSac: 'Xanh Dương Nhạt', gia: 3890000, soLuongTon: 16 },
            { sku: 'AS-NIM26-BLU-42', kichCo: '42', mauSac: 'Xanh Dương Nhạt', gia: 3890000, soLuongTon: 14 },
        ],
    },
    {
        ten: 'Giày chạy bộ Adidas Duramo Speed dưới 2 triệu',
        duongDanNgan: 'giay-chay-bo-adidas-duramo-speed',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Adidas',
        moTa: 'Giày chạy bộ nhẹ êm trong tầm giá dưới 2 triệu đồng, trang bị đế giữa Lightstrike nảy nhanh và đế ngoài Adiwear bền bỉ, rất phù hợp cho người mới bắt đầu chạy 5km - 10km.',
        anhDaiDien: 'https://images.unsplash.com/photo-1539185441755-769473a23570?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'AD-DURSP-WHT-39', kichCo: '39', mauSac: 'Trắng Đen', gia: 1850000, soLuongTon: 16 },
            { sku: 'AD-DURSP-WHT-40', kichCo: '40', mauSac: 'Trắng Đen', gia: 1850000, soLuongTon: 20 },
            { sku: 'AD-DURSP-WHT-41', kichCo: '41', mauSac: 'Trắng Đen', gia: 1850000, soLuongTon: 22 },
            { sku: 'AD-DURSP-WHT-42', kichCo: '42', mauSac: 'Trắng Đen', gia: 1850000, soLuongTon: 18 },
        ],
    },
    {
        ten: 'Giày chạy bộ tốc độ Puma Velocity Nitro 3',
        duongDanNgan: 'giay-chay-bo-puma-velocity-nitro-3',
        loaiSanPham: LoaiSanPham.GIAY,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Puma',
        moTa: 'Đệm bọt NITRO bơm khí nitơ siêu nhẹ và đế cao su PUMAGRIP bám đường xuất sắc kể cả khi trời mưa ướt, phù hợp chạy hằng ngày lẫn chạy tempo.',
        anhDaiDien: 'https://images.unsplash.com/photo-1608231387042-66d1773070a5?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'PM-VELN3-ORG-40', kichCo: '40', mauSac: 'Cam Đen', gia: 2690000, soLuongTon: 14 },
            { sku: 'PM-VELN3-ORG-41', kichCo: '41', mauSac: 'Cam Đen', gia: 2690000, soLuongTon: 16 },
            { sku: 'PM-VELN3-ORG-42', kichCo: '42', mauSac: 'Cam Đen', gia: 2690000, soLuongTon: 15 },
        ],
    },
    {
        ten: 'Áo Singlet & Quần Short chạy bộ 2 lớp Nike Dri-FIT Stride',
        duongDanNgan: 'bo-ao-singlet-quan-short-chay-bo-nike-dri-fit-stride',
        loaiSanPham: LoaiSanPham.QUAN_AO,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Nike',
        moTa: 'Trang phục chạy bộ chuyên nghiệp siêu nhẹ với quần short 2 lớp chống cọ xát đùi, có túi khóa kéo phía sau lưng đựng điện thoại và gel năng lượng.',
        anhDaiDien: 'https://images.unsplash.com/photo-1556821840-3a63f95609a7?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'NK-STRIDE-BLK-S', kichCo: 'S', mauSac: 'Đen Phản Quang', gia: 890000, soLuongTon: 16 },
            { sku: 'NK-STRIDE-BLK-M', kichCo: 'M', mauSac: 'Đen Phản Quang', gia: 890000, soLuongTon: 24 },
            { sku: 'NK-STRIDE-BLK-L', kichCo: 'L', mauSac: 'Đen Phản Quang', gia: 890000, soLuongTon: 25 },
            { sku: 'NK-STRIDE-BLU-L', kichCo: 'L', mauSac: 'Xanh Coban', gia: 890000, soLuongTon: 18 },
        ],
    },
    {
        ten: 'Áo thun chạy bộ thoáng khí Adidas Own The Run',
        duongDanNgan: 'ao-thun-chay-bo-adidas-own-the-run',
        loaiSanPham: LoaiSanPham.QUAN_AO,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Adidas',
        moTa: 'Áo chạy bộ vải lưới AEROREADY cực thoáng nhẹ, tích hợp chi tiết phản quang 360 độ an toàn khi chạy sáng sớm hoặc buổi tối.',
        anhDaiDien: 'https://images.unsplash.com/photo-1521572163474-6864f9cf17ab?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'AD-OTR-GRY-M', kichCo: 'M', mauSac: 'Xám Phản Quang', gia: 590000, soLuongTon: 24 },
            { sku: 'AD-OTR-GRY-L', kichCo: 'L', mauSac: 'Xám Phản Quang', gia: 590000, soLuongTon: 28 },
            { sku: 'AD-OTR-GRY-XL', kichCo: 'XL', mauSac: 'Xám Phản Quang', gia: 590000, soLuongTon: 18 },
        ],
    },
    {
        ten: 'Mũ chạy bộ chống nắng siêu nhẹ Nike Dri-FIT AeroBill & Bình nước mềm',
        duongDanNgan: 'mu-chay-bo-nike-aerobill-va-binh-nuoc-mem',
        loaiSanPham: LoaiSanPham.DUNG_CU,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Nike',
        moTa: 'Trang bị thiết yếu cho chạy đường dài ngoài trời: Mũ lưỡi trai cắt laser thoát nhiệt chống chói và bình nước mềm TPU 500ml không chứa BPA gập gọn dễ dàng.',
        anhDaiDien: 'https://images.unsplash.com/photo-1588850561407-ed78c282e89b?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'NK-CAP-AERO-BLK', kichCo: 'Freesize', mauSac: 'Mũ Đen', gia: 490000, soLuongTon: 26 },
            { sku: 'NK-FLASK-500ML', kichCo: '500ml', mauSac: 'Bình Nước Mềm Xanh', gia: 340000, soLuongTon: 32 },
        ],
    },
    {
        ten: 'Tất chạy bộ chống phồng rộp & Đai đeo bụng Marathon Asics',
        duongDanNgan: 'tat-chay-bo-chong-phong-rop-va-dai-deo-bung-asics',
        loaiSanPham: LoaiSanPham.PHU_KIEN,
        monSlug: 'chay-bo',
        thuongHieuTen: 'Asics',
        moTa: 'Tất chạy bộ ôm sát vòm bàn chân chống trượt và chống phồng rộp khi chạy cự ly 10km - 42km, cùng đai chạy bộ co giãn chống rung lắc để mang theo điện thoại, chìa khóa và bình nước mềm.',
        anhDaiDien: 'https://images.unsplash.com/photo-1510017803434-a899398421b3?auto=format&fit=crop&w=900&q=80',
        hinhAnhPhu: [],
        bienThe: [
            { sku: 'AS-RUNSOCK-M', kichCo: 'M', mauSac: 'Tất Chạy Bộ Trắng Cam', gia: 190000, soLuongTon: 40 },
            { sku: 'AS-RUNSOCK-L', kichCo: 'L', mauSac: 'Tất Chạy Bộ Đen Xanh', gia: 190000, soLuongTon: 35 },
            { sku: 'AS-RUNBELT-FS', kichCo: 'Freesize', mauSac: 'Đai Đeo Bụng Đen', gia: 290000, soLuongTon: 30 },
        ],
    },
];

const DANH_SACH_TIN_TUC_CUA_HANG = [
    {
        tieuDe: 'Siêu Sale Mùa Giải SportZone 2026: Giảm trực tiếp 10% & Tặng mã VIP15',
        duongDanNgan: 'sieu-sale-mua-giai-sportzone-2026-giam-10-va-tang-ma-vip15',
        anhBia: 'https://images.unsplash.com/photo-1517836357463-d25dfeac3438?auto=format&fit=crop&w=1200&q=80',
        noiDung: `<h2>Chương trình ưu đãi lớn nhất mùa giải đã chính thức khởi động</h2>
<p>Nhằm đồng hành cùng cộng đồng yêu thích Bóng đá, Bóng chuyền, Cầu lông và Chạy bộ, hệ thống cửa hàng SportZone triển khai chương trình <strong>Siêu Sale Mùa Giải 2026</strong> với hàng loạt ưu đãi hấp dẫn.</p>
<p><strong>1. Giảm giá trực tiếp 10%</strong> cho các dòng giày thi đấu và trang phục thể thao nổi bật từ Mizuno, Nike, Adidas, Yonex và Asics — tự động trừ thẳng vào giá bán.</p>
<p><strong>2. Tặng thêm bộ mã giảm giá đơn hàng:</strong> Nhập mã <strong>SPORT50K</strong> giảm ngay 50.000đ cho đơn từ 500.000đ, hoặc mã <strong>VIP15</strong> giảm 15% (tối đa 200.000đ) cho đơn từ 1.000.000đ.</p>
<p>Số lượng mã ưu đãi có hạn — hãy chọn ngay sản phẩm yêu thích và áp dụng mã ngay tại bước Thanh toán!</p>`,
    },
    {
        tieuDe: 'Sắp ra mắt: Bộ sưu tập Giày chạy bộ & Vợt cầu lông thế hệ mới tại SportZone',
        duongDanNgan: 'sap-ra-mat-bo-suu-tap-giay-chay-bo-va-vot-cau-long-moi-2026',
        anhBia: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1200&q=80',
        noiDung: `<h2>Đón đầu xu hướng trang bị thể thao chính hãng sắp cập bến</h2>
<p>Trong tháng tới, SportZone dự kiến nhập kho thêm các phiên bản màu giới hạn của dòng giày chạy bộ <strong>Asics Gel-Nimbus</strong>, <strong>Puma Velocity Nitro</strong> và các mẫu vợt cầu lông <strong>Yonex / Li-Ning</strong> trợ lực thế hệ mới.</p>
<p>Toàn bộ sản phẩm mở bán tại SportZone đều có tem chính hãng, cập nhật tồn kho theo thời gian thực cho từng biến thể kích cỡ và màu sắc để khách hàng dễ dàng lựa chọn.</p>
<p>Hãy thường xuyên theo dõi chuyên mục <strong>Tin tức &amp; Khuyến mãi</strong> để không bỏ lỡ lịch mở bán sớm cùng ưu đãi dành riêng cho thành viên SportZone.</p>`,
    },
    {
        tieuDe: 'SportZone tích hợp Giao Hàng Nhanh (GHN) & Thanh toán trực tuyến VNPay tự động',
        duongDanNgan: 'sportzone-tich-hop-giao-hang-nhanh-ghn-va-vnpay-tu-dong',
        anhBia: 'https://images.unsplash.com/photo-1556742049-0cfed4f6a45d?auto=format&fit=crop&w=1200&q=80',
        noiDung: `<h2>Trải nghiệm đặt hàng minh bạch, nhanh chóng và an toàn hơn</h2>
<p>SportZone đã hoàn tất nâng cấp hệ thống vận chuyển và thanh toán trực tuyến giúp khách hàng chủ động hoàn toàn khi mua sắm:</p>
<p><strong>• Tính phí vận chuyển thực tế theo GHN:</strong> Ngay khi bạn chọn Tỉnh/Thành, Quận/Huyện và Phường/Xã, hệ thống tự động gọi API Giao Hàng Nhanh để báo cước vận chuyển chính xác và cập nhật mã vận đơn theo hành trình.</p>
<p><strong>• Thanh toán VNPay tự động:</strong> Xác nhận giao dịch tức thì qua chữ ký bảo mật, đơn hàng được ghi nhận <em>Đã thanh toán</em> ngay lập tức mà không cần chờ nhân viên đối soát thủ công.</p>`,
    },
    {
        tieuDe: 'Ra mắt Trợ lý AI SportZone: Tư vấn chọn đồ theo thể trạng & Đổi trả linh hoạt 7 ngày',
        duongDanNgan: 'ra-mat-tro-ly-ai-sportzone-va-chinh-sach-doi-tra-7-ngay',
        anhBia: 'https://images.unsplash.com/photo-1517649763962-0c6232660138?auto=format&fit=crop&w=1200&q=80',
        noiDung: `<h2>Chọn đúng size và đúng sản phẩm dễ dàng hơn bao giờ hết</h2>
<p>Từ hôm nay, bạn có thể bấm nút <strong>AI Tư vấn</strong> ngay ở góc dưới màn hình để trò chuyện trực tiếp với Trợ lý AI SportZone.</p>
<p>Chỉ cần chia sẻ môn thể thao, ngân sách hoặc cập nhật <strong>Chiều cao &amp; Cân nặng</strong> trong trang Hồ sơ cá nhân, AI sẽ tự động đề xuất kích cỡ phù hợp và lọc ra những sản phẩm thật đang còn sẵn hàng trong kho.</p>
<p>Ngoài ra, SportZone vẫn duy trì chính sách hỗ trợ gửi yêu cầu <strong>Đổi size / Trả hàng trực tuyến</strong> minh bạch ngay trong mục Đơn hàng của tôi nếu sản phẩm chưa vừa ý.</p>`,
    },
];

async function main() {
    if (IS_RESET_MODE) {
        console.log('⚠️ Chế độ --reset: Đang dọn dẹp dữ liệu sản phẩm, đơn hàng, tin tức và danh mục cũ (giữ nguyên tài khoản)...');
        await prisma.lichSuTonKho.deleteMany();
        await prisma.chiTietDoiTra.deleteMany();
        await prisma.yeuCauDoiTra.deleteMany();
        await prisma.thanhToan.deleteMany();
        await prisma.lichSuTrangThaiDon.deleteMany();
        await prisma.chiTietDonHang.deleteMany();
        await prisma.donHang.deleteMany();
        await prisma.gioHang.deleteMany();
        await prisma.danhGia.deleteMany();
        await prisma.khuyenMaiSanPham.deleteMany();
        await prisma.khuyenMai.deleteMany();
        await prisma.hinhAnhSanPham.deleteMany();
        await prisma.bienTheSanPham.deleteMany();
        await prisma.sanPham.deleteMany();
        await prisma.tinTuc.deleteMany();
        await prisma.monTheThao.deleteMany();
        await prisma.thuongHieu.deleteMany();
    } else {
        console.log('🔄 Chế độ bổ sung an toàn (Upsert): Giữ nguyên toàn bộ tài khoản, đơn hàng và dữ liệu hiện có...');
    }

    console.log('1. Đồng bộ 4 Môn thể thao cốt lõi (Bóng đá, Bóng chuyền, Cầu lông, Chạy bộ)...');
    const mapMonTheThao = new Map();
    for (const mon of DANH_SACH_MON_THE_THAO) {
        const record = await prisma.monTheThao.upsert({
            where: { duongDanNgan: mon.duongDanNgan },
            update: { ten: mon.ten },
            create: mon,
        });
        mapMonTheThao.set(mon.duongDanNgan, record.id);
    }

    console.log('2. Đồng bộ 8 Thương hiệu thể thao...');
    const mapThuongHieu = new Map();
    for (const th of DANH_SACH_THUONG_HIEU) {
        const record = await prisma.thuongHieu.upsert({
            where: { ten: th.ten },
            update: { anhLogo: th.anhLogo },
            create: th,
        });
        mapThuongHieu.set(th.ten, record.id);
    }

    console.log(`3. Đồng bộ ${DANH_SACH_SAN_PHAM_MAU.length} Sản phẩm mẫu kèm ảnh phụ & biến thể...`);
    let soSanPhamMoi = 0;
    let soBienTheMoi = 0;
    const danhSachSanPhamTatCa = [];

    for (const sp of DANH_SACH_SAN_PHAM_MAU) {
        const monTheThaoId = mapMonTheThao.get(sp.monSlug);
        const thuongHieuId = mapThuongHieu.get(sp.thuongHieuTen);

        let sanPhamRecord = await prisma.sanPham.findUnique({
            where: { duongDanNgan: sp.duongDanNgan },
        });

        if (!sanPhamRecord) {
            sanPhamRecord = await prisma.sanPham.create({
                data: {
                    ten: sp.ten,
                    duongDanNgan: sp.duongDanNgan,
                    moTa: sp.moTa,
                    anhDaiDien: sp.anhDaiDien,
                    loaiSanPham: sp.loaiSanPham,
                    monTheThaoId,
                    thuongHieuId,
                    anHien: true,
                },
            });
            soSanPhamMoi += 1;

            for (let i = 0; i < sp.hinhAnhPhu.length; i++) {
                await prisma.hinhAnhSanPham.create({
                    data: {
                        sanPhamId: sanPhamRecord.id,
                        duongDan: sp.hinhAnhPhu[i],
                        thuTu: i + 1,
                    },
                });
            }
        }

        danhSachSanPhamTatCa.push(sanPhamRecord);

        // Bổ sung các biến thể chưa tồn tại (kiểm tra theo sku hoặc cặp sanPhamId + kichCo + mauSac)
        for (const bt of sp.bienThe) {
            const daTonTai = await prisma.bienTheSanPham.findFirst({
                where: {
                    OR: [
                        { sku: bt.sku },
                        {
                            sanPhamId: sanPhamRecord.id,
                            kichCo: bt.kichCo,
                            mauSac: bt.mauSac,
                        },
                    ],
                },
            });

            if (!daTonTai) {
                const bienTheTao = await prisma.bienTheSanPham.create({
                    data: {
                        sanPhamId: sanPhamRecord.id,
                        sku: bt.sku,
                        kichCo: bt.kichCo,
                        mauSac: bt.mauSac,
                        gia: bt.gia,
                        soLuongTon: bt.soLuongTon,
                        anhBienThe: sp.anhDaiDien,
                    },
                });
                soBienTheMoi += 1;

                await prisma.lichSuTonKho.create({
                    data: {
                        bienTheId: bienTheTao.id,
                        loai: LoaiBienDongKho.NHAP_KHO,
                        soLuongThayDoi: bt.soLuongTon,
                        tonSauKhiDoi: bt.soLuongTon,
                        ghiChu: 'Nhập kho sản phẩm mẫu chuẩn 4 môn thể thao',
                    },
                });
            }
        }
    }

    console.log('4. Đồng bộ Chương trình giảm giá tự động và Mã giảm giá...');
    const ngayBatDau = new Date('2026-01-01T00:00:00.000Z');
    const ngayKetThuc = new Date('2027-12-31T23:59:59.000Z');

    let kmTuDong = await prisma.khuyenMai.findFirst({
        where: { maGiamGia: null, kichHoat: true },
    });
    if (!kmTuDong) {
        kmTuDong = await prisma.khuyenMai.create({
            data: {
                ten: 'Ưu đãi Mùa giải Thể thao 2026 (Giảm trực tiếp 10%)',
                maGiamGia: null,
                loai: LoaiKhuyenMai.PHAN_TRAM,
                giaTri: 10,
                thoiGianBatDau: ngayBatDau,
                thoiGianKetThuc: ngayKetThuc,
                kichHoat: true,
            },
        });
    }

    // Áp dụng giảm giá tự động 10% cho 8 sản phẩm nổi bật (2 sản phẩm mỗi môn)
    const cacSlugGiamGia = [
        'giay-bong-da-mizuno-morelia-neo-iv-pro-tf',
        'giay-bong-da-puma-future-7-match-tt',
        'giay-bong-chuyen-asics-sky-elite-ff-mt-3',
        'giay-bong-chuyen-asics-upcourt-6',
        'vot-cau-long-yonex-astrox-88d-pro',
        'giay-cau-long-lining-ultra-fly-iv',
        'giay-chay-bo-nike-air-zoom-pegasus-41',
        'giay-chay-bo-adidas-duramo-speed',
    ];
    for (const sp of danhSachSanPhamTatCa) {
        if (!cacSlugGiamGia.includes(sp.duongDanNgan)) continue;
        await prisma.khuyenMaiSanPham.upsert({
            where: {
                khuyenMaiId_sanPhamId: {
                    khuyenMaiId: kmTuDong.id,
                    sanPhamId: sp.id,
                },
            },
            update: {},
            create: {
                khuyenMaiId: kmTuDong.id,
                sanPhamId: sp.id,
            },
        });
    }

    await prisma.khuyenMai.upsert({
        where: { maGiamGia: 'SPORT50K' },
        update: {},
        create: {
            ten: 'Voucher giảm 50.000đ cho đơn từ 500.000đ',
            maGiamGia: 'SPORT50K',
            loai: LoaiKhuyenMai.SO_TIEN,
            giaTri: 50000,
            giaTriDonToiThieu: 500000,
            soLuotToiDa: 100,
            thoiGianBatDau: ngayBatDau,
            thoiGianKetThuc: ngayKetThuc,
            kichHoat: true,
        },
    });

    await prisma.khuyenMai.upsert({
        where: { maGiamGia: 'VIP15' },
        update: {},
        create: {
            ten: 'Mã giảm 15% tối đa 200K cho đơn từ 1 triệu',
            maGiamGia: 'VIP15',
            loai: LoaiKhuyenMai.PHAN_TRAM,
            giaTri: 15,
            giaTriDonToiThieu: 1000000,
            giamToiDa: 200000,
            soLuotToiDa: 50,
            thoiGianBatDau: ngayBatDau,
            thoiGianKetThuc: ngayKetThuc,
            kichHoat: true,
        },
    });

    console.log('5. Đồng bộ 4 bài Tin tức cửa hàng & Thông báo ưu đãi (tác giả là Admin / Nhân viên)...');
    const tacGiaQuanTri = await prisma.nguoiDung.findFirst({
        where: {
            taiKhoan: {
                vaiTro: {
                    in: [VaiTro.QUAN_TRI_VIEN, VaiTro.NHAN_VIEN],
                },
            },
        },
    });

    let soTinTucMoi = 0;
    if (tacGiaQuanTri) {
        for (const tin of DANH_SACH_TIN_TUC_CUA_HANG) {
            const daCoTin = await prisma.tinTuc.findUnique({
                where: { duongDanNgan: tin.duongDanNgan },
            });
            if (!daCoTin) {
                await prisma.tinTuc.create({
                    data: {
                        tieuDe: tin.tieuDe,
                        duongDanNgan: tin.duongDanNgan,
                        noiDung: tin.noiDung,
                        anhBia: tin.anhBia,
                        tacGiaId: tacGiaQuanTri.id,
                    },
                });
                soTinTucMoi += 1;
            }
        }
    } else {
        console.log('⚠️ Chưa có tài khoản Quản trị viên/Nhân viên trong DB nên tạm bỏ qua seed tin tức.');
    }

    console.log('6. Đồng bộ 3 Nhà cung cấp / Nhà phân phối thể thao mẫu...');
    const DANH_SACH_NHA_CUNG_CAP = [
        {
            ten: 'Công ty TNHH Phân phối Thể thao Nike & Adidas Việt Nam',
            maSoThue: '0301245678',
            soDienThoai: '02838221199',
            email: 'supply@sportdist-vn.com',
            diaChi: 'Tầng 8, Tòa nhà Lim Tower, Quận 1, TP. Hồ Chí Minh',
            ghiChu: 'Nhà phân phối chính hãng giày chạy bộ & bóng đá',
        },
        {
            ten: 'Công ty Cổ phần Thiết bị Cầu lông & Bóng chuyền Á Châu',
            maSoThue: '0314567890',
            soDienThoai: '02839112233',
            email: 'order@asiansports.vn',
            diaChi: '245 Lý Thường Kiệt, Quận 11, TP. Hồ Chí Minh',
            ghiChu: 'Chuyên nhập khẩu vợt Yonex, Lining, giày Mizuno & Asics (có CO/CQ)',
        },
        {
            ten: 'Công ty TNHH Thương mại Dụng cụ Thể thao Sài Gòn',
            maSoThue: '0309876543',
            soDienThoai: '02837556688',
            email: 'kinhdoanh@saigonsport.vn',
            diaChi: '88 Nguyễn Hữu Thọ, Quận 7, TP. Hồ Chí Minh',
            ghiChu: 'Phân phối phụ kiện, trang phục & bóng thi đấu chuẩn FIFA/FIVB',
        },
    ];

    const bangNhaCungCap = {};
    for (const ncc of DANH_SACH_NHA_CUNG_CAP) {
        const savedNcc = await prisma.nhaCungCap.upsert({
            where: { maSoThue: ncc.maSoThue },
            update: {},
            create: ncc,
        });
        bangNhaCungCap[ncc.maSoThue] = savedNcc;
    }

    console.log('6b. Tự động gán Nhà cung cấp tương ứng cho các sản phẩm chưa có nhà cung cấp...');
    const tatCaSpDeGanNcc = await prisma.sanPham.findMany({
        include: {
            monTheThao: true,
            thuongHieu: true,
        },
    });
    const nccNikeAdidas = bangNhaCungCap['0301245678'];
    const nccAChau = bangNhaCungCap['0314567890'];
    const nccSaiGon = bangNhaCungCap['0309876543'];

    for (const sp of tatCaSpDeGanNcc) {
        if (sp.nhaCungCapId) continue;
        const slugMon = (sp.monTheThao?.duongDanNgan || '').toLowerCase();
        const tenHang = (sp.thuongHieu?.ten || '').toLowerCase();
        let nccChon = nccNikeAdidas;

        if (
            slugMon === 'cau-long' ||
            slugMon === 'bong-chuyen' ||
            ['yonex', 'li-ning', 'mizuno', 'asics', 'mikasa'].includes(tenHang)
        ) {
            nccChon = nccAChau;
        } else if (
            sp.loaiSanPham === LoaiSanPham.PHU_KIEN ||
            sp.loaiSanPham === LoaiSanPham.QUAN_AO ||
            sp.loaiSanPham === LoaiSanPham.DUNG_CU
        ) {
            nccChon = nccSaiGon;
        }

        if (nccChon) {
            await prisma.sanPham.update({
                where: { id: sp.id },
                data: { nhaCungCapId: nccChon.id },
            });
        }
    }

    console.log('7. Đồng bộ 3 Phiếu nhập kho mẫu kèm chi tiết biến thể & sổ kho...');
    const layBienTheTheoNcc = async (nccId) => {
        if (!nccId) return [];
        return prisma.bienTheSanPham.findMany({
            where: { sanPham: { nhaCungCapId: nccId } },
            take: 3,
            orderBy: { sku: 'asc' },
        });
    };

    const [btNcc1, btNcc2, btNcc3] = await Promise.all([
        layBienTheTheoNcc(nccNikeAdidas?.id),
        layBienTheTheoNcc(nccAChau?.id),
        layBienTheTheoNcc(nccSaiGon?.id),
    ]);

    const DANH_SACH_PHIEU_NHAP_MAU = [
        {
            maPhieuNhap: 'PN20261201-1001',
            maSoThueNcc: '0301245678',
            soHoaDon: 'HD-GTGT-0001824',
            ghiChu: 'Nhập lô giày thể thao chính hãng đầu tháng 12, đủ hóa đơn GTGT và tem phân phối.',
            ngayNhap: new Date(Date.now() - 10 * 24 * 60 * 60 * 1000),
            bienTheSlice: btNcc1,
            soLuongMoiDong: 10,
        },
        {
            maPhieuNhap: 'PN20261205-1002',
            maSoThueNcc: '0314567890',
            soHoaDon: 'HD-GTGT-0002109',
            ghiChu: 'Nhập bổ sung lô vợt & giày sân trong nhà kèm chứng nhận xuất xứ CO/CQ.',
            ngayNhap: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000),
            bienTheSlice: btNcc2,
            soLuongMoiDong: 8,
        },
        {
            maPhieuNhap: 'PN20261210-1003',
            maSoThueNcc: '0309876543',
            soHoaDon: 'HD-GTGT-0002456',
            ghiChu: 'Nhập bổ sung phụ kiện & trang phục thi đấu phục vụ đợt khuyến mãi cuối năm.',
            ngayNhap: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000),
            bienTheSlice: btNcc3,
            soLuongMoiDong: 12,
        },
    ];

    let soPhieuNhapMoi = 0;
    for (const mau of DANH_SACH_PHIEU_NHAP_MAU) {
        const ncc = bangNhaCungCap[mau.maSoThueNcc];
        if (!ncc || mau.bienTheSlice.length === 0) continue;

        const daCoPhieu = await prisma.phieuNhapKho.findUnique({
            where: { maPhieuNhap: mau.maPhieuNhap },
        });
        if (daCoPhieu) continue;

        let tongTienNhap = 0;
        const chiTietTao = mau.bienTheSlice.map((bt) => {
            const donGiaNhap = Math.max(
                50000,
                Math.round((Number(bt.gia) * 0.7) / 1000) * 1000,
            );
            tongTienNhap += donGiaNhap * mau.soLuongMoiDong;
            return {
                bienTheId: bt.id,
                soLuong: mau.soLuongMoiDong,
                donGiaNhap,
            };
        });

        await prisma.$transaction(async (tx) => {
            const phieu = await tx.phieuNhapKho.create({
                data: {
                    maPhieuNhap: mau.maPhieuNhap,
                    nhaCungCapId: ncc.id,
                    nhanVienId: tacGiaQuanTri?.id ?? null,
                    soHoaDon: mau.soHoaDon,
                    tongTienNhap,
                    ghiChu: mau.ghiChu,
                    ngayNhap: mau.ngayNhap,
                },
            });

            for (const ct of chiTietTao) {
                await tx.chiTietPhieuNhap.create({
                    data: {
                        phieuNhapId: phieu.id,
                        bienTheId: ct.bienTheId,
                        soLuong: ct.soLuong,
                        donGiaNhap: ct.donGiaNhap,
                    },
                });

                const btSauCong = await tx.bienTheSanPham.update({
                    where: { id: ct.bienTheId },
                    data: { soLuongTon: { increment: ct.soLuong } },
                });

                await tx.lichSuTonKho.create({
                    data: {
                        bienTheId: ct.bienTheId,
                        loai: LoaiBienDongKho.NHAP_KHO,
                        soLuongThayDoi: ct.soLuong,
                        tonSauKhiDoi: btSauCong.soLuongTon,
                        phieuNhapId: phieu.id,
                        nhanVienId: tacGiaQuanTri?.id ?? null,
                        ghiChu: `Nhập kho theo phiếu ${mau.maPhieuNhap} · HĐ: ${mau.soHoaDon} · NCC: ${ncc.ten}`,
                        thoiDiem: mau.ngayNhap,
                    },
                });
            }
        });
        soPhieuNhapMoi += 1;
    }

    const tongSanPhamHienCo = await prisma.sanPham.count();
    const tongTinTucHienCo = await prisma.tinTuc.count();
    const tongPhieuNhapHienCo = await prisma.phieuNhapKho.count();
    console.log(
        `✅ Hoàn tất! Đã thêm mới ${soSanPhamMoi} sản phẩm, ${soBienTheMoi} biến thể, ${soTinTucMoi} bài tin tức, ${soPhieuNhapMoi} phiếu nhập kho. Tổng hiện có: ${tongSanPhamHienCo} sản phẩm, ${tongTinTucHienCo} bài tin tức & ${tongPhieuNhapHienCo} phiếu nhập kho.`,
    );
}

main()
    .catch((err) => {
        console.error('Lỗi khi nạp dữ liệu:', err);
        process.exit(1);
    })
    .finally(async () => {
        await prisma.$disconnect();
    });

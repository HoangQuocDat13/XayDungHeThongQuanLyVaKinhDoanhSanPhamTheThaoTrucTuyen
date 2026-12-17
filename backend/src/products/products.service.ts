import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { LoaiSanPham } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { CreateProductDto, UpdateProductDto } from './dto/product.dto.js';
import 'multer';

@Injectable()
export class ProductsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
    ) { }

    // Tự động suy luận loại sản phẩm từ tên sản phẩm nếu không truyền rõ
    suyLuanLoaiSanPhamTuTen(tenSanPham: string, loaiInput?: LoaiSanPham): LoaiSanPham {
        if (
            loaiInput === LoaiSanPham.GIAY ||
            loaiInput === LoaiSanPham.QUAN_AO ||
            loaiInput === LoaiSanPham.DUNG_CU ||
            loaiInput === LoaiSanPham.PHU_KIEN
        ) {
            return loaiInput;
        }
        const tenThuong = tenSanPham.toLowerCase();
        if (
            tenThuong.includes('áo') ||
            tenThuong.includes('quần') ||
            tenThuong.includes('bộ đồ') ||
            tenThuong.includes('trang phục') ||
            tenThuong.includes('váy') ||
            tenThuong.includes('singlet')
        ) {
            return LoaiSanPham.QUAN_AO;
        }
        if (
            tenThuong.includes('tất') ||
            tenThuong.includes('vớ') ||
            tenThuong.includes('găng') ||
            tenThuong.includes('bó gối') ||
            tenThuong.includes('ống đồng') ||
            tenThuong.includes('túi') ||
            tenThuong.includes('balo') ||
            tenThuong.includes('băng') ||
            tenThuong.includes('mũ') ||
            tenThuong.includes('nón') ||
            tenThuong.includes('đai') ||
            tenThuong.includes('cuốn cán')
        ) {
            return LoaiSanPham.PHU_KIEN;
        }
        if (
            tenThuong.includes('vợt') ||
            tenThuong.includes('quả bóng') ||
            tenThuong.includes('trái bóng') ||
            tenThuong.includes('ống cầu') ||
            tenThuong.includes('quả cầu') ||
            tenThuong.includes('lưới')
        ) {
            return LoaiSanPham.DUNG_CU;
        }
        return LoaiSanPham.GIAY;
    }

    taoSlugTuTen(chuoiGoc: string): string {
        return chuoiGoc
            .normalize('NFD')
            .replace(/[\u0300-\u036f]/g, '')
            .replace(/đ/g, 'd')
            .replace(/Đ/g, 'd')
            .toLowerCase()
            .trim()
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-+|-+$/g, '');
    }

    kiemTraFileAnh(fileAnh: Express.Multer.File) {
        const dinhDangChoPhep: string[] = [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/jpg',
        ];
        if (dinhDangChoPhep.includes(fileAnh.mimetype) === false) {
            throw new BadRequestException(
                'Chỉ chấp nhận file ảnh định dạng JPG, PNG hoặc WEBP',
            );
        }

        if (fileAnh.size > 5 * 1024 * 1024) {
            throw new BadRequestException(
                'Dung lượng ảnh không được vượt quá 5MB',
            );
        }
    }

    // Cấu hình include dùng chung khi truy vấn sản phẩm
    layCauHinhIncludeSanPham() {
        return {
            monTheThao: true,
            thuongHieu: true,
            nhaCungCap: true,
            hinhAnh: {
                orderBy: {
                    thuTu: 'asc' as const,
                },
            },
            bienThe: {
                orderBy: {
                    gia: 'asc' as const,
                },
            },
            khuyenMai: {
                include: {
                    khuyenMai: true,
                },
            },
            danhGia: true,
        };
    }

    // Tính giá sau giảm tự động (chỉ áp dụng chương trình KHÔNG có mã giảm giá) cho 1 mức giá gốc
    tinhGiaSauKhuyenMaiTuDong(giaGocInput: number, danhSachKhuyenMaiSp: any[]): number {
        if (giaGocInput <= 0 || !Array.isArray(danhSachKhuyenMaiSp)) {
            return giaGocInput;
        }
        const thoiDiemHienTai = new Date();
        let giaTotNhat: number = giaGocInput;

        for (let i = 0; i < danhSachKhuyenMaiSp.length; i = i + 1) {
            const km = danhSachKhuyenMaiSp[i]?.khuyenMai;
            const laGiamTuDong: boolean =
                km !== undefined &&
                km !== null &&
                (km.maGiamGia === null || km.maGiamGia === undefined || String(km.maGiamGia).trim() === '');

            if (
                laGiamTuDong &&
                km.kichHoat === true &&
                new Date(km.thoiGianBatDau) <= thoiDiemHienTai &&
                new Date(km.thoiGianKetThuc) >= thoiDiemHienTai
            ) {
                const giaTriGiam: number = Number(km.giaTri);
                let giaSauGiamTamThoi: number = giaGocInput;

                if (km.loai === 'PHAN_TRAM') {
                    giaSauGiamTamThoi = Math.round(
                        giaGocInput * (1 - giaTriGiam / 100),
                    );
                } else if (km.loai === 'SO_TIEN') {
                    giaSauGiamTamThoi = giaGocInput - giaTriGiam;
                }

                if (giaSauGiamTamThoi < 0) {
                    giaSauGiamTamThoi = 0;
                }

                if (giaSauGiamTamThoi < giaTotNhat) {
                    giaTotNhat = giaSauGiamTamThoi;
                }
            }
        }
        return giaTotNhat;
    }

    // Chuẩn hóa dữ liệu sản phẩm bằng Spread Operator (...) để code ngắn gọn
    chuyenDoiDuLieuSanPham(sanPhamTho: any) {
        const danhSachBienThe: any[] = [];
        let giaThapNhat: number = 0;

        if (Array.isArray(sanPhamTho.bienThe)) {
            for (let i = 0; i < sanPhamTho.bienThe.length; i = i + 1) {
                const bt = sanPhamTho.bienThe[i];
                const giaSo: number = Number(bt.gia);
                const giaSauGiamBt: number = this.tinhGiaSauKhuyenMaiTuDong(
                    giaSo,
                    sanPhamTho.khuyenMai,
                );

                if (giaThapNhat === 0 || (giaSo > 0 && giaSo < giaThapNhat)) {
                    giaThapNhat = giaSo;
                }

                danhSachBienThe.push({
                    ...bt,
                    gia: giaSo,
                    giaSauGiam: giaSauGiamBt,
                });
            }
        }

        const giaGoc: number = giaThapNhat;
        const giaHienThi: number = this.tinhGiaSauKhuyenMaiTuDong(
            giaGoc,
            sanPhamTho.khuyenMai,
        );
        let phanTramGiam: number = 0;
        if (giaGoc > 0 && giaHienThi < giaGoc) {
            phanTramGiam = Math.round(((giaGoc - giaHienThi) / giaGoc) * 100);
        }

        let soSaoTrungBinh: number = 0;
        let tongDanhGia: number = 0;
        if (
            Array.isArray(sanPhamTho.danhGia) &&
            sanPhamTho.danhGia.length > 0
        ) {
            tongDanhGia = sanPhamTho.danhGia.length;
            let tongSoSao: number = 0;
            for (let i = 0; i < sanPhamTho.danhGia.length; i = i + 1) {
                tongSoSao = tongSoSao + Number(sanPhamTho.danhGia[i].soSao);
            }
            soSaoTrungBinh = Number((tongSoSao / tongDanhGia).toFixed(1));
        }

        return {
            ...sanPhamTho,
            bienThe: danhSachBienThe,
            giaGoc: giaGoc,
            giaHienThi: giaHienThi,
            phanTramGiam: phanTramGiam,
            soSaoTrungBinh: soSaoTrungBinh,
            tongDanhGia: tongDanhGia,
        };
    }

    // 1. Lấy danh sách sản phẩm đang hiển thị cho Khách hàng
    async layDanhSachSanPhamCongKhai() {
        const danhSach = await this.prisma.sanPham.findMany({
            where: { anHien: true },
            include: this.layCauHinhIncludeSanPham(),
            orderBy: { ngayTao: 'desc' },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(this.chuyenDoiDuLieuSanPham(danhSach[i]));
        }
        return ketQua;
    }

    // 2. Lấy chi tiết 1 sản phẩm theo đường dẫn ngắn (slug)
    async layChiTietSanPhamTheoSlug(slug: string) {
        const sanPham = await this.prisma.sanPham.findUnique({
            where: { duongDanNgan: slug },
            include: {
                ...this.layCauHinhIncludeSanPham(),
                danhGia: {
                    include: { nguoiDung: true },
                    orderBy: { ngayTao: 'desc' },
                },
            },
        });

        if (sanPham === null || sanPham.anHien === false) {
            throw new NotFoundException('Không tìm thấy sản phẩm này');
        }

        return this.chuyenDoiDuLieuSanPham(sanPham);
    }

    // 3. Lấy toàn bộ sản phẩm cho Admin
    async layDanhSachSanPhamChoAdmin() {
        const danhSach = await this.prisma.sanPham.findMany({
            include: this.layCauHinhIncludeSanPham(),
            orderBy: { ngayTao: 'desc' },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(this.chuyenDoiDuLieuSanPham(danhSach[i]));
        }
        return ketQua;
    }

    // 4. Tạo sản phẩm mới kèm ảnh đại diện chính và tối đa 5 ảnh phụ
    async taoSanPhamMoi(
        duLieu: CreateProductDto,
        fileAnh: Express.Multer.File | undefined,
        danhSachFileAnhPhu: Express.Multer.File[] = [],
    ) {
        const tenDaCat: string = duLieu.ten.trim();
        if (tenDaCat === '') {
            throw new BadRequestException('Tên sản phẩm không được để trống');
        }

        const slugLuu: string =
            duLieu.duongDanNgan && duLieu.duongDanNgan.trim() !== ''
                ? this.taoSlugTuTen(duLieu.duongDanNgan)
                : this.taoSlugTuTen(tenDaCat);

        const trungSlug = await this.prisma.sanPham.findUnique({
            where: { duongDanNgan: slugLuu },
        });
        if (trungSlug !== null) {
            throw new ConflictException(
                'Đường dẫn ngắn (slug) của sản phẩm này đã tồn tại',
            );
        }

        if (danhSachFileAnhPhu.length > 5) {
            throw new BadRequestException(
                'Mỗi sản phẩm chỉ được tải lên tối đa 5 hình ảnh phụ (tổng cộng 6 ảnh cả ảnh đại diện)',
            );
        }

        let duongDanAnhLuu: string | null = null;
        if (fileAnh !== undefined) {
            this.kiemTraFileAnh(fileAnh);
            duongDanAnhLuu =
                await this.cloudinaryService.taiAnhLenCloudinary(
                    fileAnh.buffer,
                    'sportzone/products',
                );
        } else if (duLieu.anhDaiDien && duLieu.anhDaiDien.trim() !== '') {
            duongDanAnhLuu = duLieu.anhDaiDien.trim();
        }

        const danhSachUrlAnhPhu: string[] = [];
        if (
            duLieu.hinhAnhGiuLaiJson !== undefined &&
            duLieu.hinhAnhGiuLaiJson.trim() !== ''
        ) {
            try {
                const parsed = JSON.parse(duLieu.hinhAnhGiuLaiJson);
                if (Array.isArray(parsed)) {
                    for (let i = 0; i < parsed.length; i = i + 1) {
                        const url = String(parsed[i] ?? '').trim();
                        if (url !== '' && !danhSachUrlAnhPhu.includes(url)) {
                            danhSachUrlAnhPhu.push(url);
                        }
                    }
                }
            } catch {
                // Bỏ qua nếu chuỗi JSON không hợp lệ
            }
        }

        for (let i = 0; i < danhSachFileAnhPhu.length; i = i + 1) {
            const filePhu = danhSachFileAnhPhu[i];
            this.kiemTraFileAnh(filePhu);
            const urlPhu = await this.cloudinaryService.taiAnhLenCloudinary(
                filePhu.buffer,
                'sportzone/products',
            );
            danhSachUrlAnhPhu.push(urlPhu);
        }

        if (duongDanAnhLuu === null && danhSachUrlAnhPhu.length > 0) {
            duongDanAnhLuu = danhSachUrlAnhPhu.shift() ?? null;
        }

        const moTaLuu: string =
            duLieu.moTa && duLieu.moTa.trim() !== ''
                ? duLieu.moTa.trim()
                : 'Sản phẩm thể thao chính hãng tại SportZone.';

        const trangThaiAnHien: boolean =
            duLieu.anHien === false || duLieu.anHien === 'false'
                ? false
                : true;

        const loaiSanPhamLuu: LoaiSanPham = this.suyLuanLoaiSanPhamTuTen(
            tenDaCat,
            duLieu.loaiSanPham,
        );

        const sanPhamMoi = await this.prisma.$transaction(async (prisma) => {
            const spTao = await prisma.sanPham.create({
                data: {
                    ten: tenDaCat,
                    duongDanNgan: slugLuu,
                    moTa: moTaLuu,
                    anhDaiDien: duongDanAnhLuu,
                    loaiSanPham: loaiSanPhamLuu,
                    monTheThaoId: duLieu.monTheThaoId,
                    thuongHieuId: duLieu.thuongHieuId,
                    nhaCungCapId: duLieu.nhaCungCapId?.trim() || null,
                    anHien: trangThaiAnHien,
                },
            });

            for (let i = 0; i < danhSachUrlAnhPhu.length; i = i + 1) {
                await prisma.hinhAnhSanPham.create({
                    data: {
                        sanPhamId: spTao.id,
                        duongDan: danhSachUrlAnhPhu[i],
                        thuTu: i + 1,
                    },
                });
            }

            return prisma.sanPham.findUnique({
                where: { id: spTao.id },
                include: this.layCauHinhIncludeSanPham(),
            });
        });

        return {
            thongBao:
                'Đã tạo sản phẩm mới thành công. Hãy bổ sung các biến thể kích cỡ/màu sắc!',
            duLieu: this.chuyenDoiDuLieuSanPham(sanPhamMoi),
        };
    }

    // 5. Cập nhật thông tin sản phẩm kèm ảnh đại diện chính và danh sách ảnh phụ
    async capNhatSanPham(
        id: string,
        duLieu: UpdateProductDto,
        fileAnh: Express.Multer.File | undefined,
        danhSachFileAnhPhu: Express.Multer.File[] = [],
    ) {
        const sanPhamHienTai = await this.prisma.sanPham.findUnique({
            where: { id: id },
            include: { hinhAnh: true },
        });
        if (sanPhamHienTai === null) {
            throw new NotFoundException(
                'Không tìm thấy sản phẩm cần chỉnh sửa',
            );
        }

        const tenDaCat: string = duLieu.ten.trim();
        const slugLuu: string =
            duLieu.duongDanNgan && duLieu.duongDanNgan.trim() !== ''
                ? this.taoSlugTuTen(duLieu.duongDanNgan)
                : this.taoSlugTuTen(tenDaCat);

        const trungSlug = await this.prisma.sanPham.findFirst({
            where: {
                duongDanNgan: slugLuu,
                NOT: { id: id },
            },
        });
        if (trungSlug !== null) {
            throw new ConflictException(
                'Đường dẫn ngắn (slug) này đã được sử dụng',
            );
        }

        const tapUrlCu: string[] = [];
        if (sanPhamHienTai.anhDaiDien) {
            tapUrlCu.push(sanPhamHienTai.anhDaiDien);
        }
        for (let i = 0; i < sanPhamHienTai.hinhAnh.length; i = i + 1) {
            const urlCu = sanPhamHienTai.hinhAnh[i].duongDan;
            if (urlCu && !tapUrlCu.includes(urlCu)) {
                tapUrlCu.push(urlCu);
            }
        }

        let duongDanAnhMoi: string | null = sanPhamHienTai.anhDaiDien;
        if (fileAnh !== undefined) {
            this.kiemTraFileAnh(fileAnh);
            duongDanAnhMoi =
                await this.cloudinaryService.taiAnhLenCloudinary(
                    fileAnh.buffer,
                    'sportzone/products',
                );
        } else if (duLieu.anhDaiDien !== undefined) {
            duongDanAnhMoi =
                duLieu.anhDaiDien.trim() !== ''
                    ? duLieu.anhDaiDien.trim()
                    : null;
        }

        const coCapNhatGallery: boolean =
            duLieu.hinhAnhGiuLaiJson !== undefined ||
            danhSachFileAnhPhu.length > 0;

        let danhSachUrlAnhPhuMoi: string[] = sanPhamHienTai.hinhAnh.map(
            (ha) => ha.duongDan,
        );

        if (coCapNhatGallery) {
            danhSachUrlAnhPhuMoi = [];
            if (
                duLieu.hinhAnhGiuLaiJson !== undefined &&
                duLieu.hinhAnhGiuLaiJson.trim() !== ''
            ) {
                try {
                    const parsed = JSON.parse(duLieu.hinhAnhGiuLaiJson);
                    if (Array.isArray(parsed)) {
                        for (let i = 0; i < parsed.length; i = i + 1) {
                            const url = String(parsed[i] ?? '').trim();
                            if (
                                url !== '' &&
                                url !== duongDanAnhMoi &&
                                !danhSachUrlAnhPhuMoi.includes(url)
                            ) {
                                danhSachUrlAnhPhuMoi.push(url);
                            }
                        }
                    }
                } catch {
                    // Bỏ qua nếu JSON không hợp lệ
                }
            }

            if (danhSachUrlAnhPhuMoi.length + danhSachFileAnhPhu.length > 5) {
                throw new BadRequestException(
                    'Mỗi sản phẩm chỉ được có tối đa 5 ảnh phụ (tổng cộng 6 ảnh cả ảnh đại diện)',
                );
            }

            for (let i = 0; i < danhSachFileAnhPhu.length; i = i + 1) {
                const filePhu = danhSachFileAnhPhu[i];
                this.kiemTraFileAnh(filePhu);
                const urlPhu = await this.cloudinaryService.taiAnhLenCloudinary(
                    filePhu.buffer,
                    'sportzone/products',
                );
                danhSachUrlAnhPhuMoi.push(urlPhu);
            }
        }

        if (duongDanAnhMoi === null && danhSachUrlAnhPhuMoi.length > 0) {
            duongDanAnhMoi = danhSachUrlAnhPhuMoi.shift() ?? null;
        }

        const moTaLuu: string =
            duLieu.moTa !== undefined
                ? duLieu.moTa.trim()
                : sanPhamHienTai.moTa;

        let trangThaiAnHien: boolean = sanPhamHienTai.anHien;
        if (duLieu.anHien !== undefined) {
            trangThaiAnHien =
                duLieu.anHien === true || duLieu.anHien === 'true';
        }

        const loaiSanPhamLuu: LoaiSanPham =
            duLieu.loaiSanPham !== undefined
                ? this.suyLuanLoaiSanPhamTuTen(tenDaCat, duLieu.loaiSanPham)
                : sanPhamHienTai.loaiSanPham;

        const sanPhamCapNhat = await this.prisma.$transaction(async (prisma) => {
            await prisma.sanPham.update({
                where: { id: id },
                data: {
                    ten: tenDaCat,
                    duongDanNgan: slugLuu,
                    moTa: moTaLuu,
                    anhDaiDien: duongDanAnhMoi,
                    loaiSanPham: loaiSanPhamLuu,
                    monTheThaoId: duLieu.monTheThaoId,
                    thuongHieuId: duLieu.thuongHieuId,
                    nhaCungCapId: duLieu.nhaCungCapId?.trim() || null,
                    anHien: trangThaiAnHien,
                },
            });

            if (coCapNhatGallery) {
                await prisma.hinhAnhSanPham.deleteMany({
                    where: { sanPhamId: id },
                });

                for (let i = 0; i < danhSachUrlAnhPhuMoi.length; i = i + 1) {
                    await prisma.hinhAnhSanPham.create({
                        data: {
                            sanPhamId: id,
                            duongDan: danhSachUrlAnhPhuMoi[i],
                            thuTu: i + 1,
                        },
                    });
                }
            }

            return prisma.sanPham.findUnique({
                where: { id: id },
                include: this.layCauHinhIncludeSanPham(),
            });
        });

        // Xóa trên Cloudinary những ảnh cũ không còn dùng nữa (không nằm ở anhDaiDien mới và cũng không nằm ở danh sách ảnh phụ mới)
        const tapUrlMoi = new Set<string>(danhSachUrlAnhPhuMoi);
        if (duongDanAnhMoi) {
            tapUrlMoi.add(duongDanAnhMoi);
        }
        for (let i = 0; i < tapUrlCu.length; i = i + 1) {
            const urlCu = tapUrlCu[i];
            if (!tapUrlMoi.has(urlCu)) {
                await this.cloudinaryService.xoaAnhTrenCloudinary(urlCu);
            }
        }

        return {
            thongBao: 'Cập nhật sản phẩm thành công',
            duLieu: this.chuyenDoiDuLieuSanPham(sanPhamCapNhat),
        };
    }

    // 6. Bật / Tắt hiển thị nhanh sản phẩm
    async doiTrangThaiAnHien(id: string, anHienMoi: boolean) {
        const sanPham = await this.prisma.sanPham.findUnique({
            where: { id: id },
        });
        if (sanPham === null) {
            throw new NotFoundException('Không tìm thấy sản phẩm');
        }

        const sanPhamCapNhat = await this.prisma.sanPham.update({
            where: { id: id },
            data: { anHien: anHienMoi },
            include: this.layCauHinhIncludeSanPham(),
        });

        return {
            thongBao: anHienMoi
                ? 'Đã bật hiển thị sản phẩm trên cửa hàng'
                : 'Đã tạm ẩn sản phẩm trên cửa hàng',
            duLieu: this.chuyenDoiDuLieuSanPham(sanPhamCapNhat),
        };
    }

    // 7. Xóa sản phẩm
    async xoaSanPham(id: string) {
        const sanPham = await this.prisma.sanPham.findUnique({
            where: { id: id },
            include: {
                hinhAnh: true,
                bienThe: {
                    include: {
                        _count: { select: { chiTietDon: true } },
                    },
                },
            },
        });

        if (sanPham === null) {
            throw new NotFoundException('Không tìm thấy sản phẩm cần xóa');
        }

        for (let i = 0; i < sanPham.bienThe.length; i = i + 1) {
            if (sanPham.bienThe[i]._count.chiTietDon > 0) {
                throw new BadRequestException(
                    'Sản phẩm này đã có trong lịch sử đơn hàng của khách. Vui lòng chọn "Ẩn" sản phẩm thay vì xóa!',
                );
            }
        }

        const danhSachAnhCanXoa: string[] = [];
        if (sanPham.anhDaiDien) {
            danhSachAnhCanXoa.push(sanPham.anhDaiDien);
        }
        for (let i = 0; i < sanPham.hinhAnh.length; i = i + 1) {
            const anhPhu = sanPham.hinhAnh[i].duongDan;
            if (anhPhu && danhSachAnhCanXoa.includes(anhPhu) === false) {
                danhSachAnhCanXoa.push(anhPhu);
            }
        }
        for (let i = 0; i < sanPham.bienThe.length; i = i + 1) {
            const anhBt = sanPham.bienThe[i].anhBienThe;
            if (anhBt && danhSachAnhCanXoa.includes(anhBt) === false) {
                danhSachAnhCanXoa.push(anhBt);
            }
        }

        await this.prisma.sanPham.delete({ where: { id: id } });

        for (let i = 0; i < danhSachAnhCanXoa.length; i = i + 1) {
            await this.cloudinaryService.xoaAnhTrenCloudinary(
                danhSachAnhCanXoa[i],
            );
        }

        return {
            thongBao: 'Đã xóa sản phẩm và hình ảnh liên quan thành công',
            idDaXoa: id,
        };
    }
}
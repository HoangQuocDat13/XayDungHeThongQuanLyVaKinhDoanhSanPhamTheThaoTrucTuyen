import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { LoaiBienDongKho } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { AdjustStockDto, SaveVariantDto } from './dto/product.dto.js';
import { ProductsService } from './products.service.js';
import 'multer';

@Injectable()
export class ProductVariantsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
        private readonly productsService: ProductsService,
    ) { }

    async timNguoiDungIdTuTaiKhoan(
        taiKhoanId?: string,
    ): Promise<string | null> {
        if (!taiKhoanId) {
            return null;
        }
        const tk = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });
        return tk?.nguoiDung?.id ?? null;
    }

    // 1. Thêm biến thể mới cho sản phẩm
    async themBienThe(
        sanPhamId: string,
        duLieu: SaveVariantDto,
        fileAnhBienThe: Express.Multer.File | undefined,
        taiKhoanNhanVienId?: string,
    ) {
        const sanPham = await this.prisma.sanPham.findUnique({
            where: { id: sanPhamId },
        });
        if (sanPham === null) {
            throw new NotFoundException('Không tìm thấy sản phẩm gốc');
        }

        const maSku: string = duLieu.sku.trim().toUpperCase();
        const kichCoDaCat: string = duLieu.kichCo.trim();
        const mauSacDaCat: string = duLieu.mauSac.trim();
        const giaBan: number = Number(duLieu.gia);
        const soLuongTonKho: number = Number(duLieu.soLuongTon);

        if (giaBan <= 0 || Number.isNaN(giaBan)) {
            throw new BadRequestException('Giá bán của biến thể phải lớn hơn 0');
        }
        if (soLuongTonKho < 0 || Number.isNaN(soLuongTonKho)) {
            throw new BadRequestException('Số lượng tồn kho không được âm');
        }

        const trungSku = await this.prisma.bienTheSanPham.findUnique({
            where: { sku: maSku },
        });
        if (trungSku !== null) {
            throw new ConflictException(
                'Mã SKU "' + maSku + '" đã tồn tại trong hệ thống',
            );
        }

        const trungKichCoMauSac = await this.prisma.bienTheSanPham.findFirst({
            where: {
                sanPhamId: sanPhamId,
                kichCo: kichCoDaCat,
                mauSac: mauSacDaCat,
            },
        });
        if (trungKichCoMauSac !== null) {
            throw new ConflictException(
                'Biến thể kích cỡ "' +
                kichCoDaCat +
                '" và màu "' +
                mauSacDaCat +
                '" đã tồn tại trong sản phẩm này',
            );
        }

        let duongDanAnhBienThe: string | null = sanPham.anhDaiDien;
        if (fileAnhBienThe !== undefined) {
            this.productsService.kiemTraFileAnh(fileAnhBienThe);
            duongDanAnhBienThe =
                await this.cloudinaryService.taiAnhLenCloudinary(
                    fileAnhBienThe.buffer,
                    'sportzone/variants',
                );
        } else if (duLieu.anhBienThe && duLieu.anhBienThe.trim() !== '') {
            duongDanAnhBienThe = duLieu.anhBienThe.trim();
        }

        const nhanVienId =
            await this.timNguoiDungIdTuTaiKhoan(taiKhoanNhanVienId);

        await this.prisma.$transaction(async (prisma) => {
            const bienTheMoi = await prisma.bienTheSanPham.create({
                data: {
                    sanPhamId: sanPhamId,
                    sku: maSku,
                    kichCo: kichCoDaCat,
                    mauSac: mauSacDaCat,
                    gia: giaBan,
                    soLuongTon: soLuongTonKho,
                    anhBienThe: duongDanAnhBienThe,
                },
            });

            if (soLuongTonKho > 0) {
                await prisma.lichSuTonKho.create({
                    data: {
                        bienTheId: bienTheMoi.id,
                        loai: LoaiBienDongKho.NHAP_KHO,
                        soLuongThayDoi: soLuongTonKho,
                        tonSauKhiDoi: soLuongTonKho,
                        nhanVienId: nhanVienId,
                        ghiChu:
                            'Nhập tồn kho ban đầu khi tạo biến thể ' + maSku,
                    },
                });
            }
        });

        const sanPhamMoiNhat = await this.prisma.sanPham.findUnique({
            where: { id: sanPhamId },
            include: this.productsService.layCauHinhIncludeSanPham(),
        });

        return {
            thongBao: 'Đã thêm biến thể ' + maSku + ' thành công',
            duLieu: this.productsService.chuyenDoiDuLieuSanPham(sanPhamMoiNhat),
        };
    }

    // 2. Cập nhật biến thể sản phẩm
    async capNhatBienThe(
        sanPhamId: string,
        bienTheId: string,
        duLieu: SaveVariantDto,
        fileAnhBienThe: Express.Multer.File | undefined,
        taiKhoanNhanVienId?: string,
    ) {
        const bienTheHienTai = await this.prisma.bienTheSanPham.findFirst({
            where: { id: bienTheId, sanPhamId: sanPhamId },
            include: { sanPham: true },
        });

        if (bienTheHienTai === null) {
            throw new NotFoundException('Không tìm thấy biến thể cần chỉnh sửa');
        }

        const maSku: string = duLieu.sku.trim().toUpperCase();
        const kichCoDaCat: string = duLieu.kichCo.trim();
        const mauSacDaCat: string = duLieu.mauSac.trim();
        const giaBan: number = Number(duLieu.gia);
        const soLuongTonKho: number = Number(duLieu.soLuongTon);

        if (giaBan <= 0 || Number.isNaN(giaBan)) {
            throw new BadRequestException('Giá bán của biến thể phải lớn hơn 0');
        }
        if (soLuongTonKho < 0 || Number.isNaN(soLuongTonKho)) {
            throw new BadRequestException('Số lượng tồn kho không được âm');
        }

        const trungSku = await this.prisma.bienTheSanPham.findFirst({
            where: { sku: maSku, NOT: { id: bienTheId } },
        });
        if (trungSku !== null) {
            throw new ConflictException('Mã SKU "' + maSku + '" đã được sử dụng');
        }

        const trungKichCoMauSac = await this.prisma.bienTheSanPham.findFirst({
            where: {
                sanPhamId: sanPhamId,
                kichCo: kichCoDaCat,
                mauSac: mauSacDaCat,
                NOT: { id: bienTheId },
            },
        });
        if (trungKichCoMauSac !== null) {
            throw new ConflictException(
                'Cặp kích cỡ và màu sắc này đã tồn tại trong sản phẩm',
            );
        }

        const anhBienTheCu: string | null = bienTheHienTai.anhBienThe;
        let duongDanAnhBienTheMoi: string | null = anhBienTheCu;

        if (fileAnhBienThe !== undefined) {
            this.productsService.kiemTraFileAnh(fileAnhBienThe);
            duongDanAnhBienTheMoi =
                await this.cloudinaryService.taiAnhLenCloudinary(
                    fileAnhBienThe.buffer,
                    'sportzone/variants',
                );
        } else if (duLieu.anhBienThe !== undefined) {
            duongDanAnhBienTheMoi =
                duLieu.anhBienThe.trim() !== ''
                    ? duLieu.anhBienThe.trim()
                    : bienTheHienTai.sanPham.anhDaiDien;
        }

        const nhanVienId =
            await this.timNguoiDungIdTuTaiKhoan(taiKhoanNhanVienId);
        const chenhLechTon: number =
            soLuongTonKho - bienTheHienTai.soLuongTon;

        await this.prisma.$transaction(async (prisma) => {
            await prisma.bienTheSanPham.update({
                where: { id: bienTheId },
                data: {
                    sku: maSku,
                    kichCo: kichCoDaCat,
                    mauSac: mauSacDaCat,
                    gia: giaBan,
                    soLuongTon: soLuongTonKho,
                    anhBienThe: duongDanAnhBienTheMoi,
                },
            });

            if (chenhLechTon !== 0) {
                await prisma.lichSuTonKho.create({
                    data: {
                        bienTheId: bienTheId,
                        loai:
                            chenhLechTon > 0
                                ? LoaiBienDongKho.NHAP_KHO
                                : LoaiBienDongKho.DIEU_CHINH,
                        soLuongThayDoi: chenhLechTon,
                        tonSauKhiDoi: soLuongTonKho,
                        nhanVienId: nhanVienId,
                        ghiChu:
                            'Điều chỉnh tồn kho từ ' +
                            bienTheHienTai.soLuongTon +
                            ' thành ' +
                            soLuongTonKho +
                            ' tại biểu mẫu biến thể',
                    },
                });
            }
        });

        if (
            anhBienTheCu &&
            anhBienTheCu !== duongDanAnhBienTheMoi &&
            anhBienTheCu !== bienTheHienTai.sanPham.anhDaiDien
        ) {
            await this.cloudinaryService.xoaAnhTrenCloudinary(anhBienTheCu);
        }

        const sanPhamMoiNhat = await this.prisma.sanPham.findUnique({
            where: { id: sanPhamId },
            include: this.productsService.layCauHinhIncludeSanPham(),
        });

        return {
            thongBao: 'Đã cập nhật biến thể ' + maSku + ' thành công',
            duLieu: this.productsService.chuyenDoiDuLieuSanPham(sanPhamMoiNhat),
        };
    }

    // 3. Xóa biến thể sản phẩm
    async xoaBienThe(sanPhamId: string, bienTheId: string) {
        const bienThe = await this.prisma.bienTheSanPham.findFirst({
            where: { id: bienTheId, sanPhamId: sanPhamId },
            include: {
                sanPham: true,
                _count: { select: { chiTietDon: true } },
            },
        });

        if (bienThe === null) {
            throw new NotFoundException('Không tìm thấy biến thể cần xóa');
        }

        if (bienThe._count.chiTietDon > 0) {
            throw new BadRequestException(
                'Biến thể này đã từng được khách đặt mua. Bạn hãy chỉnh số lượng tồn kho về 0 thay vì xóa!',
            );
        }

        const anhBienTheCanXoa: string | null = bienThe.anhBienThe;
        const anhDaiDienSanPham: string | null = bienThe.sanPham.anhDaiDien;

        await this.prisma.bienTheSanPham.delete({ where: { id: bienTheId } });

        if (anhBienTheCanXoa && anhBienTheCanXoa !== anhDaiDienSanPham) {
            await this.cloudinaryService.xoaAnhTrenCloudinary(anhBienTheCanXoa);
        }

        const sanPhamMoiNhat = await this.prisma.sanPham.findUnique({
            where: { id: sanPhamId },
            include: this.productsService.layCauHinhIncludeSanPham(),
        });

        return {
            thongBao: 'Đã xóa biến thể ' + bienThe.sku + ' thành công',
            duLieu: this.productsService.chuyenDoiDuLieuSanPham(sanPhamMoiNhat),
        };
    }

    // 4. Nhập thêm hàng vào kho (NHAP_KHO) hoặc Điều chỉnh kiểm kê tồn kho (DIEU_CHINH)
    async dieuChinhTonKhoBienThe(
        sanPhamId: string,
        bienTheId: string,
        duLieu: AdjustStockDto,
        taiKhoanNhanVienId?: string,
    ) {
        const bienThe = await this.prisma.bienTheSanPham.findFirst({
            where: { id: bienTheId, sanPhamId: sanPhamId },
        });
        if (bienThe === null) {
            throw new NotFoundException('Không tìm thấy biến thể sản phẩm');
        }

        if (
            duLieu.loai !== LoaiBienDongKho.NHAP_KHO &&
            duLieu.loai !== LoaiBienDongKho.DIEU_CHINH
        ) {
            throw new BadRequestException(
                'Thao tác kho thủ công chỉ hỗ trợ NHAP_KHO hoặc DIEU_CHINH',
            );
        }

        const soLuongInput: number = Number(duLieu.soLuong);
        let soLuongThayDoi: number = 0;
        let tonMoi: number = bienThe.soLuongTon;

        if (duLieu.loai === LoaiBienDongKho.NHAP_KHO) {
            if (soLuongInput <= 0) {
                throw new BadRequestException(
                    'Số lượng nhập kho thêm phải lớn hơn 0',
                );
            }
            soLuongThayDoi = soLuongInput;
            tonMoi = bienThe.soLuongTon + soLuongInput;
        } else {
            if (soLuongInput < 0) {
                throw new BadRequestException(
                    'Số lượng tồn kho thực tế sau kiểm kê không được âm',
                );
            }
            soLuongThayDoi = soLuongInput - bienThe.soLuongTon;
            tonMoi = soLuongInput;
            if (soLuongThayDoi === 0) {
                throw new BadRequestException(
                    'Số lượng tồn kho mới trùng với tồn kho hiện tại (' +
                    bienThe.soLuongTon +
                    ')',
                );
            }
        }

        const nhanVienId =
            await this.timNguoiDungIdTuTaiKhoan(taiKhoanNhanVienId);
        const ghiChuLuu: string =
            duLieu.ghiChu && duLieu.ghiChu.trim() !== ''
                ? duLieu.ghiChu.trim()
                : duLieu.loai === LoaiBienDongKho.NHAP_KHO
                  ? 'Nhập bổ sung ' + soLuongInput + ' sản phẩm vào kho'
                  : 'Điều chỉnh kiểm kê tồn kho từ ' +
                    bienThe.soLuongTon +
                    ' sang ' +
                    tonMoi;

        await this.prisma.$transaction(async (prisma) => {
            await prisma.bienTheSanPham.update({
                where: { id: bienTheId },
                data: { soLuongTon: tonMoi },
            });

            await prisma.lichSuTonKho.create({
                data: {
                    bienTheId: bienTheId,
                    loai: duLieu.loai,
                    soLuongThayDoi: soLuongThayDoi,
                    tonSauKhiDoi: tonMoi,
                    nhanVienId: nhanVienId,
                    ghiChu: ghiChuLuu,
                },
            });
        });

        const sanPhamMoiNhat = await this.prisma.sanPham.findUnique({
            where: { id: sanPhamId },
            include: this.productsService.layCauHinhIncludeSanPham(),
        });

        return {
            thongBao:
                duLieu.loai === LoaiBienDongKho.NHAP_KHO
                    ? 'Đã nhập thêm ' +
                      soLuongInput +
                      ' sản phẩm cho SKU ' +
                      bienThe.sku +
                      ' (Tồn mới: ' +
                      tonMoi +
                      ')'
                    : 'Đã điều chỉnh tồn kho SKU ' +
                      bienThe.sku +
                      ' thành ' +
                      tonMoi,
            duLieu: this.productsService.chuyenDoiDuLieuSanPham(sanPhamMoiNhat),
        };
    }

    // 5. Lấy lịch sử biến động tồn kho cho Admin / Nhân viên
    async layLichSuBienDongKho(bienTheId?: string) {
        const danhSach = await this.prisma.lichSuTonKho.findMany({
            where:
                bienTheId && bienTheId.trim() !== ''
                    ? { bienTheId: bienTheId.trim() }
                    : undefined,
            include: {
                bienThe: {
                    include: {
                        sanPham: true,
                    },
                },
                nhanVien: true,
            },
            orderBy: {
                thoiDiem: 'desc',
            },
            take: 150,
        });

        return danhSach;
    }
}
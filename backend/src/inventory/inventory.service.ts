import {
    BadRequestException,
    ConflictException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { LoaiBienDongKho } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import {
    CreateImportReceiptDto,
    CreateSupplierDto,
    UpdateSupplierDto,
} from './dto/inventory.dto.js';
import 'multer';

@Injectable()
export class InventoryService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
    ) {}

    private taoMaPhieuNhap(): string {
        const now = new Date();
        const yyyy = String(now.getFullYear());
        const mm = String(now.getMonth() + 1).padStart(2, '0');
        const dd = String(now.getDate()).padStart(2, '0');
        const rand = String(Math.floor(1000 + Math.random() * 9000));
        return `PN${yyyy}${mm}${dd}-${rand}`;
    }

    private kiemTraFileChungTu(file: Express.Multer.File) {
        const dinhDangChoPhep = [
            'image/jpeg',
            'image/png',
            'image/webp',
        ];
        if (!dinhDangChoPhep.includes(file.mimetype)) {
            throw new BadRequestException(
                'Ảnh chứng từ chỉ hỗ trợ định dạng JPG, PNG hoặc WEBP',
            );
        }
        if (file.size > 5 * 1024 * 1024) {
            throw new BadRequestException(
                'Dung lượng ảnh chứng từ không được vượt quá 5MB',
            );
        }
    }

    private chuanHoaPhieuNhap(phieu: any) {
        if (!phieu) return null;
        return {
            ...phieu,
            tongTienNhap: Number(phieu.tongTienNhap ?? 0),
            chiTiet: Array.isArray(phieu.chiTiet)
                ? phieu.chiTiet.map((ct: any) => ({
                      ...ct,
                      donGiaNhap: Number(ct.donGiaNhap ?? 0),
                      bienThe: ct.bienThe
                          ? {
                                ...ct.bienThe,
                                gia: Number(ct.bienThe.gia ?? 0),
                            }
                          : undefined,
                  }))
                : [],
        };
    }

    // ==========================================
    // 1. QUẢN LÝ NHÀ CUNG CẤP
    // ==========================================

    async layDanhSachNhaCungCap() {
        return this.prisma.nhaCungCap.findMany({
            include: {
                _count: {
                    select: { phieuNhap: true },
                },
            },
            orderBy: { ngayTao: 'desc' },
        });
    }

    async taoNhaCungCap(duLieu: CreateSupplierDto) {
        const maSoThueSach = (duLieu.maSoThue ?? '').trim() || null;
        if (maSoThueSach) {
            const tonTai = await this.prisma.nhaCungCap.findUnique({
                where: { maSoThue: maSoThueSach },
            });
            if (tonTai) {
                throw new ConflictException(
                    'Mã số thuế này đã tồn tại trên hệ thống',
                );
            }
        }

        const nccMoi = await this.prisma.nhaCungCap.create({
            data: {
                ten: duLieu.ten.trim(),
                maSoThue: maSoThueSach,
                soDienThoai: (duLieu.soDienThoai ?? '').trim() || null,
                email: (duLieu.email ?? '').trim() || null,
                diaChi: (duLieu.diaChi ?? '').trim() || null,
                ghiChu: (duLieu.ghiChu ?? '').trim() || null,
                kichHoat: duLieu.kichHoat ?? true,
            },
            include: {
                _count: {
                    select: { phieuNhap: true },
                },
            },
        });

        return {
            thongBao: 'Đã thêm nhà cung cấp thành công.',
            duLieu: nccMoi,
        };
    }

    async capNhatNhaCungCap(id: string, duLieu: UpdateSupplierDto) {
        const nccHienTai = await this.prisma.nhaCungCap.findUnique({
            where: { id },
        });
        if (!nccHienTai) {
            throw new NotFoundException('Không tìm thấy nhà cung cấp');
        }

        let maSoThueCapNhat: string | null | undefined = undefined;
        if (duLieu.maSoThue !== undefined) {
            maSoThueCapNhat = duLieu.maSoThue.trim() || null;
            if (maSoThueCapNhat && maSoThueCapNhat !== nccHienTai.maSoThue) {
                const trung = await this.prisma.nhaCungCap.findUnique({
                    where: { maSoThue: maSoThueCapNhat },
                });
                if (trung) {
                    throw new ConflictException(
                        'Mã số thuế này đã thuộc về nhà cung cấp khác',
                    );
                }
            }
        }

        const capNhat = await this.prisma.nhaCungCap.update({
            where: { id },
            data: {
                ten: duLieu.ten !== undefined ? duLieu.ten.trim() : undefined,
                maSoThue: maSoThueCapNhat,
                soDienThoai:
                    duLieu.soDienThoai !== undefined
                        ? duLieu.soDienThoai.trim() || null
                        : undefined,
                email:
                    duLieu.email !== undefined
                        ? duLieu.email.trim() || null
                        : undefined,
                diaChi:
                    duLieu.diaChi !== undefined
                        ? duLieu.diaChi.trim() || null
                        : undefined,
                ghiChu:
                    duLieu.ghiChu !== undefined
                        ? duLieu.ghiChu.trim() || null
                        : undefined,
                kichHoat: duLieu.kichHoat,
            },
            include: {
                _count: {
                    select: { phieuNhap: true },
                },
            },
        });

        return {
            thongBao: 'Đã cập nhật nhà cung cấp thành công.',
            duLieu: capNhat,
        };
    }

    async xoaNhaCungCap(id: string) {
        const ncc = await this.prisma.nhaCungCap.findUnique({
            where: { id },
            include: { _count: { select: { phieuNhap: true } } },
        });
        if (!ncc) {
            throw new NotFoundException('Không tìm thấy nhà cung cấp');
        }
        if (ncc._count.phieuNhap > 0) {
            throw new BadRequestException(
                'Nhà cung cấp đã có phiếu nhập kho gắn chứng từ, không thể xóa. Vui lòng chuyển sang trạng thái Ngừng hợp tác.',
            );
        }

        await this.prisma.nhaCungCap.delete({ where: { id } });
        return { thongBao: 'Đã xóa nhà cung cấp thành công.' };
    }

    // ==========================================
    // 2. QUẢN LÝ PHIẾU NHẬP KHO (CÓ CHỨNG TỪ)
    // ==========================================

    private layCauHinhIncludePhieuNhap() {
        return {
            nhaCungCap: true,
            nhanVien: true,
            chiTiet: {
                include: {
                    bienThe: {
                        include: {
                            sanPham: {
                                select: {
                                    id: true,
                                    ten: true,
                                    anhDaiDien: true,
                                    duongDanNgan: true,
                                },
                            },
                        },
                    },
                },
            },
        };
    }

    async layDanhSachPhieuNhapKho() {
        const danhSach = await this.prisma.phieuNhapKho.findMany({
            include: this.layCauHinhIncludePhieuNhap(),
            orderBy: { ngayNhap: 'desc' },
        });

        return danhSach.map((p) => this.chuanHoaPhieuNhap(p));
    }

    async taoPhieuNhapKho(
        taiKhoanNhanVienId: string,
        duLieu: CreateImportReceiptDto,
        fileChungTu?: Express.Multer.File,
    ) {
        const nhaCungCap = await this.prisma.nhaCungCap.findUnique({
            where: { id: duLieu.nhaCungCapId },
        });
        if (!nhaCungCap) {
            throw new NotFoundException('Không tìm thấy nhà cung cấp đã chọn');
        }
        if (!nhaCungCap.kichHoat) {
            throw new BadRequestException(
                'Nhà cung cấp này đang ở trạng thái ngừng hợp tác',
            );
        }

        let danhSachRaw: {
            bienTheId: string;
            soLuong: number;
            donGiaNhap: number;
        }[] = [];

        try {
            danhSachRaw = JSON.parse(duLieu.chiTietJson);
        } catch {
            throw new BadRequestException(
                'Dữ liệu danh sách sản phẩm nhập kho không đúng định dạng',
            );
        }

        if (!Array.isArray(danhSachRaw) || danhSachRaw.length === 0) {
            throw new BadRequestException(
                'Vui lòng chọn ít nhất 1 biến thể sản phẩm để lập phiếu nhập kho',
            );
        }

        // Gộp trùng bienTheId nếu có và kiểm tra hợp lệ từng dòng
        const tapId = new Set<string>();
        const chiTietHopLe: {
            bienTheId: string;
            soLuong: number;
            donGiaNhap: number;
        }[] = [];
        let tongTienNhap = 0;

        for (let i = 0; i < danhSachRaw.length; i = i + 1) {
            const dong = danhSachRaw[i];
            const bienTheId = String(dong.bienTheId ?? '').trim();
            const soLuong = Number(dong.soLuong);
            const donGiaNhap = Number(dong.donGiaNhap);

            if (!bienTheId) {
                throw new BadRequestException('Biến thể sản phẩm không hợp lệ');
            }
            if (tapId.has(bienTheId)) {
                throw new BadRequestException(
                    'Không được chọn trùng cùng một biến thể trong cùng 1 phiếu nhập kho',
                );
            }
            tapId.add(bienTheId);

            if (!Number.isInteger(soLuong) || soLuong < 1) {
                throw new BadRequestException(
                    'Số lượng nhập của mỗi biến thể phải là số nguyên lớn hơn 0',
                );
            }
            if (!Number.isFinite(donGiaNhap) || donGiaNhap < 0) {
                throw new BadRequestException(
                    'Đơn giá nhập không được nhỏ hơn 0',
                );
            }

            const tonTaiBienThe = await this.prisma.bienTheSanPham.findUnique({
                where: { id: bienTheId },
                include: { sanPham: true },
            });
            if (!tonTaiBienThe) {
                throw new NotFoundException(
                    'Một biến thể sản phẩm trong phiếu nhập không tồn tại',
                );
            }
            if (tonTaiBienThe.sanPham.nhaCungCapId !== nhaCungCap.id) {
                throw new BadRequestException(
                    `Sản phẩm "${tonTaiBienThe.sanPham.ten}" không thuộc nhà cung cấp "${nhaCungCap.ten}"`,
                );
            }

            chiTietHopLe.push({
                bienTheId,
                soLuong,
                donGiaNhap: Math.round(donGiaNhap),
            });
            tongTienNhap += soLuong * Math.round(donGiaNhap);
        }

        let anhChungTuLuu: string | null =
            (duLieu.anhChungTu ?? '').trim() || null;
        if (fileChungTu) {
            this.kiemTraFileChungTu(fileChungTu);
            anhChungTuLuu = await this.cloudinaryService.taiAnhLenCloudinary(
                fileChungTu.buffer,
                'sportzone/invoices',
            );
        }

        const taiKhoanNv = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanNhanVienId },
            include: { nguoiDung: true },
        });
        const nhanVienId = taiKhoanNv?.nguoiDung?.id ?? null;

        const maPhieuNhap = this.taoMaPhieuNhap();
        const soHoaDonSach = duLieu.soHoaDon.trim();
        const ghiChuSach = (duLieu.ghiChu ?? '').trim() || null;

        const phieuMoi = await this.prisma.$transaction(async (prisma) => {
            const phieu = await prisma.phieuNhapKho.create({
                data: {
                    maPhieuNhap,
                    nhaCungCapId: nhaCungCap.id,
                    nhanVienId,
                    soHoaDon: soHoaDonSach,
                    anhChungTu: anhChungTuLuu,
                    tongTienNhap,
                    ghiChu: ghiChuSach,
                },
            });

            for (let i = 0; i < chiTietHopLe.length; i = i + 1) {
                const dong = chiTietHopLe[i];

                await prisma.chiTietPhieuNhap.create({
                    data: {
                        phieuNhapId: phieu.id,
                        bienTheId: dong.bienTheId,
                        soLuong: dong.soLuong,
                        donGiaNhap: dong.donGiaNhap,
                    },
                });

                const btSauCong = await prisma.bienTheSanPham.update({
                    where: { id: dong.bienTheId },
                    data: {
                        soLuongTon: {
                            increment: dong.soLuong,
                        },
                    },
                });

                await prisma.lichSuTonKho.create({
                    data: {
                        bienTheId: dong.bienTheId,
                        loai: LoaiBienDongKho.NHAP_KHO,
                        soLuongThayDoi: dong.soLuong,
                        tonSauKhiDoi: btSauCong.soLuongTon,
                        phieuNhapId: phieu.id,
                        nhanVienId,
                        ghiChu: `Nhập kho theo phiếu ${maPhieuNhap} · HĐ: ${soHoaDonSach} · NCC: ${nhaCungCap.ten}`,
                    },
                });
            }

            return prisma.phieuNhapKho.findUnique({
                where: { id: phieu.id },
                include: this.layCauHinhIncludePhieuNhap(),
            });
        });

        return {
            thongBao: 'Đã lập phiếu nhập kho và cập nhật tồn kho thành công.',
            duLieu: this.chuanHoaPhieuNhap(phieuMoi),
        };
    }
}

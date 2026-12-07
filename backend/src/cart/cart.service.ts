import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { LoaiKhuyenMai } from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import {
    AddCartItemDto,
    SyncCartDto,
    UpdateCartItemDto,
} from './dto/cart.dto.js';

@Injectable()
export class CartService {
    constructor(private readonly prisma: PrismaService) { }

    async layNguoiDungId(taiKhoanId: string): Promise<string> {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }
        return taiKhoan.nguoiDung.id;
    }

    tinhGiaBienTheSauKhuyenMaiTuDong(
        giaGoc: number,
        danhSachKhuyenMaiSp: any[],
    ): number {
        if (giaGoc <= 0 || !Array.isArray(danhSachKhuyenMaiSp)) {
            return giaGoc;
        }
        const bayGio = new Date();
        let giaTotNhat: number = giaGoc;

        for (let i = 0; i < danhSachKhuyenMaiSp.length; i = i + 1) {
            const km = danhSachKhuyenMaiSp[i]?.khuyenMai;
            const laGiamTuDong: boolean =
                km !== null &&
                km !== undefined &&
                (km.maGiamGia === null ||
                    km.maGiamGia === undefined ||
                    String(km.maGiamGia).trim() === '');

            if (
                laGiamTuDong &&
                km.kichHoat === true &&
                new Date(km.thoiGianBatDau) <= bayGio &&
                new Date(km.thoiGianKetThuc) >= bayGio
            ) {
                const giaTri: number = Number(km.giaTri);
                let giaTam: number = giaGoc;
                if (km.loai === LoaiKhuyenMai.PHAN_TRAM) {
                    giaTam = Math.round(giaGoc * (1 - giaTri / 100));
                } else {
                    giaTam = giaGoc - giaTri;
                }
                if (giaTam < 0) {
                    giaTam = 0;
                }
                if (giaTam < giaTotNhat) {
                    giaTotNhat = giaTam;
                }
            }
        }
        return giaTotNhat;
    }

    // 1. Lấy danh sách giỏ hàng từ Database (kèm giá sau khuyến mãi & tồn kho thực tế)
    async layGioHangCuaNguoiDung(taiKhoanId: string) {
        const nguoiDungId = await this.layNguoiDungId(taiKhoanId);

        const danhSach = await this.prisma.gioHang.findMany({
            where: { nguoiDungId: nguoiDungId },
            include: {
                bienThe: {
                    include: {
                        sanPham: {
                            include: {
                                khuyenMai: {
                                    include: { khuyenMai: true },
                                },
                            },
                        },
                    },
                },
            },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            const dong = danhSach[i];
            const bt = dong.bienThe;
            const sp = bt?.sanPham;
            if (!bt || !sp || sp.anHien === false) {
                continue;
            }

            const giaGoc: number = Number(bt.gia);
            const giaSauGiam: number = this.tinhGiaBienTheSauKhuyenMaiTuDong(
                giaGoc,
                sp.khuyenMai,
            );
            const soLuongHopLe: number =
                bt.soLuongTon > 0
                    ? Math.min(dong.soLuong, bt.soLuongTon)
                    : dong.soLuong;

            ketQua.push({
                id: dong.id,
                bienTheId: bt.id,
                sanPhamId: sp.id,
                sanPhamSlug: sp.duongDanNgan,
                tenSanPham: sp.ten,
                mauSac: bt.mauSac,
                kichCo: bt.kichCo,
                gia: giaSauGiam,
                soLuong: soLuongHopLe,
                anhUrl: bt.anhBienThe ?? sp.anhDaiDien ?? '',
                soLuongTon: bt.soLuongTon,
            });
        }

        return ketQua;
    }

    // 2. Thêm sản phẩm vào bảng gio_hang
    async themSanPhamVaoGio(taiKhoanId: string, duLieu: AddCartItemDto) {
        const nguoiDungId = await this.layNguoiDungId(taiKhoanId);

        const bienThe = await this.prisma.bienTheSanPham.findUnique({
            where: { id: duLieu.bienTheId },
            include: { sanPham: true },
        });

        if (bienThe === null || bienThe.sanPham.anHien === false) {
            throw new NotFoundException('Sản phẩm không tồn tại hoặc đã ngừng kinh doanh');
        }
        if (bienThe.soLuongTon <= 0) {
            throw new BadRequestException('Phiên bản sản phẩm này hiện đã hết hàng');
        }

        const dongHienCo = await this.prisma.gioHang.findUnique({
            where: {
                nguoiDungId_bienTheId: {
                    nguoiDungId: nguoiDungId,
                    bienTheId: bienThe.id,
                },
            },
        });

        const soLuongMoi: number = Math.min(
            (dongHienCo?.soLuong ?? 0) + Number(duLieu.soLuong),
            bienThe.soLuongTon,
        );

        await this.prisma.gioHang.upsert({
            where: {
                nguoiDungId_bienTheId: {
                    nguoiDungId: nguoiDungId,
                    bienTheId: bienThe.id,
                },
            },
            create: {
                nguoiDungId: nguoiDungId,
                bienTheId: bienThe.id,
                soLuong: soLuongMoi,
            },
            update: {
                soLuong: soLuongMoi,
            },
        });

        const danhSachGioHang = await this.layGioHangCuaNguoiDung(taiKhoanId);
        return {
            thongBao: 'Đã cập nhật sản phẩm vào giỏ hàng',
            danhSachGioHang: danhSachGioHang,
        };
    }

    // 3. Cập nhật số lượng 1 biến thể trong bảng gio_hang
    async capNhatSoLuongTrongGio(
        taiKhoanId: string,
        bienTheId: string,
        duLieu: UpdateCartItemDto,
    ) {
        const nguoiDungId = await this.layNguoiDungId(taiKhoanId);
        const soLuongYeuCau: number = Number(duLieu.soLuong);

        if (soLuongYeuCau <= 0) {
            await this.prisma.gioHang.deleteMany({
                where: {
                    nguoiDungId: nguoiDungId,
                    bienTheId: bienTheId,
                },
            });
        } else {
            const bienThe = await this.prisma.bienTheSanPham.findUnique({
                where: { id: bienTheId },
            });
            if (bienThe === null) {
                throw new NotFoundException('Không tìm thấy biến thể sản phẩm');
            }
            const soLuongChot: number =
                bienThe.soLuongTon > 0
                    ? Math.min(soLuongYeuCau, bienThe.soLuongTon)
                    : 1;

            await this.prisma.gioHang.upsert({
                where: {
                    nguoiDungId_bienTheId: {
                        nguoiDungId: nguoiDungId,
                        bienTheId: bienTheId,
                    },
                },
                create: {
                    nguoiDungId: nguoiDungId,
                    bienTheId: bienTheId,
                    soLuong: soLuongChot,
                },
                update: {
                    soLuong: soLuongChot,
                },
            });
        }

        const danhSachGioHang = await this.layGioHangCuaNguoiDung(taiKhoanId);
        return {
            thongBao: 'Đã cập nhật số lượng trong giỏ hàng',
            danhSachGioHang: danhSachGioHang,
        };
    }

    // 4. Xóa 1 biến thể khỏi bảng gio_hang
    async xoaSanPhamKhoiGio(taiKhoanId: string, bienTheId: string) {
        const nguoiDungId = await this.layNguoiDungId(taiKhoanId);
        await this.prisma.gioHang.deleteMany({
            where: {
                nguoiDungId: nguoiDungId,
                bienTheId: bienTheId,
            },
        });

        const danhSachGioHang = await this.layGioHangCuaNguoiDung(taiKhoanId);
        return {
            thongBao: 'Đã xóa sản phẩm khỏi giỏ hàng',
            danhSachGioHang: danhSachGioHang,
        };
    }

    // 5. Làm trống toàn bộ giỏ hàng của người dùng trong Database
    async xoaToanBoGioHang(taiKhoanId: string) {
        const nguoiDungId = await this.layNguoiDungId(taiKhoanId);
        await this.prisma.gioHang.deleteMany({
            where: { nguoiDungId: nguoiDungId },
        });

        return {
            thongBao: 'Đã làm trống giỏ hàng',
            danhSachGioHang: [],
        };
    }

    // 6. Đồng bộ (merge) giỏ hàng tạm trên trình duyệt vào Database khi người dùng đăng nhập
    async dongBoGioHangTuClient(taiKhoanId: string, duLieu: SyncCartDto) {
        const nguoiDungId = await this.layNguoiDungId(taiKhoanId);

        if (Array.isArray(duLieu.danhSachSanPham)) {
            for (let i = 0; i < duLieu.danhSachSanPham.length; i = i + 1) {
                const muc = duLieu.danhSachSanPham[i];
                const bienThe = await this.prisma.bienTheSanPham.findUnique({
                    where: { id: muc.bienTheId },
                    include: { sanPham: true },
                });

                if (
                    bienThe === null ||
                    bienThe.sanPham.anHien === false ||
                    bienThe.soLuongTon <= 0
                ) {
                    continue;
                }

                const hienCo = await this.prisma.gioHang.findUnique({
                    where: {
                        nguoiDungId_bienTheId: {
                            nguoiDungId: nguoiDungId,
                            bienTheId: bienThe.id,
                        },
                    },
                });

                const soLuongGop: number = Math.min(
                    Math.max(hienCo?.soLuong ?? 0, Number(muc.soLuong)),
                    bienThe.soLuongTon,
                );

                await this.prisma.gioHang.upsert({
                    where: {
                        nguoiDungId_bienTheId: {
                            nguoiDungId: nguoiDungId,
                            bienTheId: bienThe.id,
                        },
                    },
                    create: {
                        nguoiDungId: nguoiDungId,
                        bienTheId: bienThe.id,
                        soLuong: soLuongGop,
                    },
                    update: {
                        soLuong: soLuongGop,
                    },
                });
            }
        }

        const danhSachGioHang = await this.layGioHangCuaNguoiDung(taiKhoanId);
        return {
            thongBao: 'Đã đồng bộ giỏ hàng với tài khoản',
            danhSachGioHang: danhSachGioHang,
        };
    }
}

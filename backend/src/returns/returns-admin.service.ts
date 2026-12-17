import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import {
    LoaiBienDongKho,
    LoaiDoiTra,
    PhuongThucThanhToan,
    TrangThaiDoiTra,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';
import { PrismaService } from '../prisma/prisma.service.js';
import { GhnService } from '../orders/ghn.service.js';
import { UpdateReturnStatusDto } from './dto/return.dto.js';
import {
    chuyenDoiDuLieuDoiTra,
    layCauHinhIncludeDoiTra,
} from './return-format.helper.js';

const QUY_TAC_CHUYEN_TRANG_THAI_DOI_TRA: Record<
    TrangThaiDoiTra,
    TrangThaiDoiTra[]
> = {
    [TrangThaiDoiTra.CHO_DUYET]: [
        TrangThaiDoiTra.CHO_DUYET,
        TrangThaiDoiTra.DA_PHE_DUYET,
        TrangThaiDoiTra.TU_CHOI,
    ],
    [TrangThaiDoiTra.DA_PHE_DUYET]: [
        TrangThaiDoiTra.DA_PHE_DUYET,
        TrangThaiDoiTra.DANG_XU_LY,
        TrangThaiDoiTra.TU_CHOI,
    ],
    [TrangThaiDoiTra.DANG_XU_LY]: [
        TrangThaiDoiTra.DANG_XU_LY,
        TrangThaiDoiTra.HOAN_TAT,
        TrangThaiDoiTra.TU_CHOI,
    ],
    [TrangThaiDoiTra.HOAN_TAT]: [TrangThaiDoiTra.HOAN_TAT],
    [TrangThaiDoiTra.TU_CHOI]: [TrangThaiDoiTra.TU_CHOI],
};

@Injectable()
export class ReturnsAdminService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly ghnService: GhnService,
    ) { }

    // Lấy toàn bộ yêu cầu đổi/trả cho Admin / Nhân viên
    async layTatCaDoiTraAdmin() {
        const danhSach = await this.prisma.yeuCauDoiTra.findMany({
            include: layCauHinhIncludeDoiTra(),
            orderBy: {
                ngayTao: 'desc',
            },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(
                chuyenDoiDuLieuDoiTra(
                    danhSach[i],
                    (s) => this.ghnService.anhXaTrangThaiGhn(s).tenTrangThaiGhn,
                ),
            );
        }
        return ketQua;
    }

    // Admin / Nhân viên cập nhật trạng thái xử lý đổi/trả
    async capNhatTrangThaiDoiTraAdmin(
        taiKhoanNhanVienId: string,
        yeuCauId: string,
        duLieu: UpdateReturnStatusDto,
    ) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCauId },
            include: {
                chiTiet: true,
                donHang: {
                    include: { thanhToan: true },
                },
            },
        });

        if (yeuCau === null) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả');
        }

        const cacTrangThaiChoPhep =
            QUY_TAC_CHUYEN_TRANG_THAI_DOI_TRA[yeuCau.trangThai] ?? [];
        if (cacTrangThaiChoPhep.includes(duLieu.trangThai) === false) {
            throw new BadRequestException(
                'Không thể chuyển trạng thái yêu cầu đổi/trả từ "' +
                yeuCau.trangThai +
                '" sang "' +
                duLieu.trangThai +
                '"',
            );
        }

        if (
            duLieu.trangThai === TrangThaiDoiTra.TU_CHOI &&
            (!duLieu.ghiChu || duLieu.ghiChu.trim().length < 5)
        ) {
            throw new BadRequestException(
                'Vui lòng nhập lý do từ chối (tối thiểu 5 ký tự) để thông báo cho khách hàng.',
            );
        }

        const nvHienTai = await this.prisma.nguoiDung.findUnique({
            where: { taiKhoanId: taiKhoanNhanVienId },
        });
        const idNguoiDungNhanVien: string | null =
            nvHienTai?.id ?? yeuCau.nhanVienXuLyId;

        let ghiChuLuu: string | null = yeuCau.ghiChu;
        if (duLieu.ghiChu !== undefined) {
            if (duLieu.ghiChu !== null && duLieu.ghiChu.trim() !== '') {
                ghiChuLuu = duLieu.ghiChu.trim();
            } else {
                ghiChuLuu = null;
            }
        }

        const daNhapLaiKhoLuu: boolean =
            duLieu.daNhapLaiKho !== undefined
                ? Boolean(duLieu.daNhapLaiKho)
                : (yeuCau.daNhapLaiKho ?? true);

        let soTienHoanLuu: number | null =
            yeuCau.soTienHoan !== null && yeuCau.soTienHoan !== undefined
                ? Number(yeuCau.soTienHoan)
                : null;
        if (duLieu.soTienHoan !== undefined) {
            soTienHoanLuu =
                duLieu.soTienHoan !== null && Number(duLieu.soTienHoan) >= 0
                    ? Number(duLieu.soTienHoan)
                    : null;
        }

        const yeuCauDaCapNhat = await this.prisma.$transaction(async (prisma) => {
            const ketQuaCapNhat = await prisma.yeuCauDoiTra.updateMany({
                where: {
                    id: yeuCauId,
                    trangThai: yeuCau.trangThai,
                },
                data: {
                    trangThai: duLieu.trangThai,
                    nhanVienXuLyId: idNguoiDungNhanVien,
                    ghiChu: ghiChuLuu,
                    daNhapLaiKho: daNhapLaiKhoLuu,
                    soTienHoan: soTienHoanLuu,
                },
            });

            if (ketQuaCapNhat.count === 0) {
                throw new BadRequestException(
                    'Trạng thái yêu cầu đổi/trả đã thay đổi, vui lòng tải lại',
                );
            }

            if (
                duLieu.trangThai === TrangThaiDoiTra.HOAN_TAT &&
                yeuCau.trangThai !== TrangThaiDoiTra.HOAN_TAT
            ) {
                let coTraHangHoanTien: boolean = false;
                const danhSachDoiHangMoi: {
                    bienTheId: string;
                    soLuong: number;
                }[] = [];

                for (let i = 0; i < yeuCau.chiTiet.length; i = i + 1) {
                    const ct = yeuCau.chiTiet[i];

                    if (daNhapLaiKhoLuu === true) {
                        const btSauNhap = await prisma.bienTheSanPham.update({
                            where: { id: ct.bienTheId },
                            data: { soLuongTon: { increment: ct.soLuong } },
                        });

                        await prisma.lichSuTonKho.create({
                            data: {
                                bienTheId: ct.bienTheId,
                                loai: LoaiBienDongKho.DOI_TRA,
                                soLuongThayDoi: ct.soLuong,
                                tonSauKhiDoi: btSauNhap.soLuongTon,
                                donHangId: yeuCau.donHangId,
                                nhanVienId: idNguoiDungNhanVien,
                                ghiChu:
                                    'Nhập lại kho hàng hoàn từ yêu cầu đổi/trả đơn ' +
                                    yeuCau.donHang.maDonHang,
                            },
                        });
                    }

                    if (
                        ct.loai === LoaiDoiTra.DOI_HANG &&
                        ct.bienTheMoiId !== null
                    ) {
                        const ketQuaTruBienTheMoi =
                            await prisma.bienTheSanPham.updateMany({
                                where: {
                                    id: ct.bienTheMoiId,
                                    soLuongTon: { gte: ct.soLuong },
                                },
                                data: {
                                    soLuongTon: { decrement: ct.soLuong },
                                },
                            });

                        if (ketQuaTruBienTheMoi.count === 0) {
                            throw new BadRequestException(
                                'Biến thể mới cần xuất đổi không còn đủ số lượng tồn kho trong kho hàng',
                            );
                        }

                        danhSachDoiHangMoi.push({
                            bienTheId: ct.bienTheMoiId,
                            soLuong: ct.soLuong,
                        });

                        const btMoiSauTru =
                            await prisma.bienTheSanPham.findUnique({
                                where: { id: ct.bienTheMoiId },
                            });
                        if (btMoiSauTru !== null) {
                            await prisma.lichSuTonKho.create({
                                data: {
                                    bienTheId: ct.bienTheMoiId,
                                    loai: LoaiBienDongKho.DOI_TRA,
                                    soLuongThayDoi: -ct.soLuong,
                                    tonSauKhiDoi: btMoiSauTru.soLuongTon,
                                    donHangId: yeuCau.donHangId,
                                    nhanVienId: idNguoiDungNhanVien,
                                    ghiChu:
                                        'Xuất kho biến thể đổi mới cho đơn ' +
                                        yeuCau.donHang.maDonHang,
                                },
                            });
                        }
                    }

                    if (ct.loai === LoaiDoiTra.TRA_HANG) {
                        coTraHangHoanTien = true;
                    }
                }

                // Tự động tạo 1 đơn hàng đổi mới (0đ, Đang chuẩn bị) để giao lại qua GHN
                if (
                    danhSachDoiHangMoi.length > 0 &&
                    !yeuCau.donHangDoiId
                ) {
                    const hauToNgauNhien = Math.floor(100 + Math.random() * 900);
                    const maDonDoi =
                        'DOI-' +
                        yeuCau.donHang.maDonHang.replace(/^DH/i, '') +
                        '-' +
                        hauToNgauNhien;

                    const donDoiMoi = await prisma.donHang.create({
                        data: {
                            maDonHang: maDonDoi,
                            nguoiDungId: yeuCau.nguoiDungId,
                            tenNguoiNhan: yeuCau.donHang.tenNguoiNhan,
                            soDienThoaiNhan: yeuCau.donHang.soDienThoaiNhan,
                            diaChiGiaoHang: yeuCau.donHang.diaChiGiaoHang,
                            maQuanGhn: yeuCau.donHang.maQuanGhn,
                            maPhuongGhn: yeuCau.donHang.maPhuongGhn,
                            donViVanChuyen: 'GHN',
                            tongTien: 0,
                            giamGia: 0,
                            phiVanChuyen: 0,
                            thanhTien: 0,
                            laDonDoiHang: true,
                            trangThai: TrangThaiDon.DANG_CHUAN_BI,
                        },
                    });

                    for (let j = 0; j < danhSachDoiHangMoi.length; j = j + 1) {
                        await prisma.chiTietDonHang.create({
                            data: {
                                donHangId: donDoiMoi.id,
                                bienTheId: danhSachDoiHangMoi[j].bienTheId,
                                soLuong: danhSachDoiHangMoi[j].soLuong,
                                gia: 0,
                            },
                        });
                    }

                    await prisma.thanhToan.create({
                        data: {
                            donHangId: donDoiMoi.id,
                            soTien: 0,
                            phuongThuc:
                                yeuCau.donHang.thanhToan?.phuongThuc ??
                                PhuongThucThanhToan.COD,
                            trangThai: TrangThaiThanhToan.DA_THANH_TOAN,
                            maGiaoDich: maDonDoi,
                            ngayThanhToan: new Date(),
                        },
                    });

                    await prisma.lichSuTrangThaiDon.create({
                        data: {
                            donHangId: donDoiMoi.id,
                            trangThai: TrangThaiDon.DANG_CHUAN_BI,
                            nhanVienId: idNguoiDungNhanVien,
                            ghiChu:
                                'Tạo đơn đổi hàng từ đơn gốc ' +
                                yeuCau.donHang.maDonHang,
                        },
                    });

                    await prisma.yeuCauDoiTra.update({
                        where: { id: yeuCauId },
                        data: { donHangDoiId: donDoiMoi.id },
                    });
                }

                if (
                    coTraHangHoanTien === true &&
                    yeuCau.donHang.thanhToan !== null
                ) {
                    await prisma.thanhToan.update({
                        where: { id: yeuCau.donHang.thanhToan.id },
                        data: { trangThai: TrangThaiThanhToan.HOAN_TIEN },
                    });
                }
            }

            return prisma.yeuCauDoiTra.findUnique({
                where: { id: yeuCauId },
                include: layCauHinhIncludeDoiTra(),
            });
        });

        return {
            thongBao: 'Đã cập nhật thành công.',
            duLieu: chuyenDoiDuLieuDoiTra(
                yeuCauDaCapNhat,
                (s) => this.ghnService.anhXaTrangThaiGhn(s).tenTrangThaiGhn,
            ),
        };
    }
}

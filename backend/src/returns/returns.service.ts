import {
    BadRequestException,
    ConflictException,
    ForbiddenException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import {
    LoaiDoiTra,
    TrangThaiDoiTra,
    TrangThaiDon,
} from '@prisma/client';
import { GhnService } from '../orders/ghn.service.js';
import { CreateReturnDto, UpdateReturnStatusDto } from './dto/return.dto.js';
import {
    chuyenDoiDuLieuDoiTra,
    kiemTraFileAnhMinhChung,
    layCauHinhIncludeDoiTra,
} from './return-format.helper.js';
import { ReturnsAdminService } from './returns-admin.service.js';
import { ReturnsGhnService } from './returns-ghn.service.js';
import 'multer';

@Injectable()
export class ReturnsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
        private readonly ghnService: GhnService,
        private readonly returnsAdminService: ReturnsAdminService,
        private readonly returnsGhnService: ReturnsGhnService,
    ) { }

    // 1. Khách hàng gửi yêu cầu đổi/trả mới: POST /returns
    async taoYeuCauDoiTra(
        taiKhoanId: string,
        duLieu: CreateReturnDto,
        fileMinhChung: Express.Multer.File | undefined,
    ) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const donHang = await this.prisma.donHang.findUnique({
            where: { id: duLieu.donHangId },
            include: {
                yeuCauDoiTra: true,
                chiTiet: {
                    include: { bienThe: true },
                },
            },
        });

        if (donHang === null) {
            throw new NotFoundException('Không tìm thấy đơn hàng');
        }

        if (donHang.nguoiDungId !== taiKhoan.nguoiDung.id) {
            throw new ForbiddenException(
                'Bạn không có quyền tạo yêu cầu đổi/trả cho đơn hàng này',
            );
        }

        if (donHang.laDonDoiHang === true) {
            throw new BadRequestException(
                'Đơn hàng đổi không áp dụng tạo thêm yêu cầu đổi/trả mới',
            );
        }

        const daGiaoThanhCongChoXacNhan =
            donHang.trangThai === TrangThaiDon.DANG_VAN_CHUYEN &&
            (donHang.trangThaiVanChuyen ?? '').toLowerCase() === 'delivered';

        if (
            donHang.trangThai !== TrangThaiDon.HOAN_THANH &&
            !daGiaoThanhCongChoXacNhan
        ) {
            throw new BadRequestException(
                'Chỉ có thể gửi yêu cầu đổi/trả cho đơn hàng đã giao thành công',
            );
        }

        const soMs15Ngay: number = 15 * 24 * 60 * 60 * 1000;
        if (
            Date.now() - new Date(donHang.ngayCapNhat).getTime() >
            soMs15Ngay
        ) {
            throw new BadRequestException(
                'Đơn hàng đã quá thời hạn 15 ngày hỗ trợ đổi/trả kể từ khi nhận hàng',
            );
        }

        if (
            donHang.yeuCauDoiTra !== null &&
            donHang.yeuCauDoiTra.trangThai !== TrangThaiDoiTra.TU_CHOI
        ) {
            throw new ConflictException(
                'Đơn hàng này đã có một yêu cầu đổi/trả đang xử lý hoặc đã hoàn tất',
            );
        }

        let danhSachChiTiet: {
            bienTheId: string;
            soLuong: number;
            loai: LoaiDoiTra;
            bienTheMoiId?: string | null;
        }[] = [];

        try {
            danhSachChiTiet = JSON.parse(duLieu.chiTietJson);
        } catch {
            throw new BadRequestException(
                'Dữ liệu danh sách sản phẩm đổi/trả không đúng định dạng',
            );
        }

        if (!Array.isArray(danhSachChiTiet) || danhSachChiTiet.length === 0) {
            throw new BadRequestException(
                'Vui lòng chọn ít nhất 1 sản phẩm trong đơn để đổi/trả',
            );
        }

        const tapBienTheDaChon = new Set<string>();
        const danhSachChiTietHopLe: {
            bienTheId: string;
            soLuong: number;
            loai: LoaiDoiTra;
            bienTheMoiId: string | null;
        }[] = [];

        for (let i = 0; i < danhSachChiTiet.length; i = i + 1) {
            const muc = danhSachChiTiet[i];
            const idBienTheGoc: string = String(muc.bienTheId ?? '').trim();
            const soLuongYeuCau: number = Number(muc.soLuong);

            if (idBienTheGoc === '') {
                throw new BadRequestException(
                    'Mã biến thể sản phẩm cần đổi/trả không hợp lệ',
                );
            }
            if (tapBienTheDaChon.has(idBienTheGoc)) {
                throw new BadRequestException(
                    'Không được gửi trùng lặp cùng một biến thể sản phẩm trong yêu cầu đổi/trả',
                );
            }
            tapBienTheDaChon.add(idBienTheGoc);

            const dongDonHang = donHang.chiTiet.find(
                (ct) => ct.bienTheId === idBienTheGoc,
            );
            if (dongDonHang === undefined) {
                throw new BadRequestException(
                    'Sản phẩm yêu cầu đổi/trả không tồn tại trong đơn hàng đã mua',
                );
            }

            if (
                !Number.isInteger(soLuongYeuCau) ||
                soLuongYeuCau < 1 ||
                soLuongYeuCau > dongDonHang.soLuong
            ) {
                throw new BadRequestException(
                    'Số lượng yêu cầu đổi/trả phải từ 1 đến tối đa số lượng đã mua trong đơn (' +
                    dongDonHang.soLuong +
                    ')',
                );
            }

            if (
                muc.loai !== LoaiDoiTra.DOI_HANG &&
                muc.loai !== LoaiDoiTra.TRA_HANG
            ) {
                throw new BadRequestException(
                    'Hình thức đổi/trả chỉ nhận DOI_HANG hoặc TRA_HANG',
                );
            }

            let idBienTheMoi: string | null = null;
            if (muc.loai === LoaiDoiTra.DOI_HANG) {
                if (
                    muc.bienTheMoiId === undefined ||
                    muc.bienTheMoiId === null ||
                    String(muc.bienTheMoiId).trim() === ''
                ) {
                    throw new BadRequestException(
                        'Vui lòng chọn biến thể mới muốn đổi sang',
                    );
                }
                idBienTheMoi = String(muc.bienTheMoiId).trim();
                if (idBienTheMoi === idBienTheGoc) {
                    throw new BadRequestException(
                        'Biến thể mới muốn đổi phải khác với biến thể đã mua',
                    );
                }

                const bienTheMoi = await this.prisma.bienTheSanPham.findUnique({
                    where: { id: idBienTheMoi },
                });
                if (
                    bienTheMoi === null ||
                    bienTheMoi.sanPhamId !== dongDonHang.bienThe.sanPhamId
                ) {
                    throw new BadRequestException(
                        'Biến thể đổi mới phải thuộc cùng dòng sản phẩm đã mua',
                    );
                }
                if (bienTheMoi.soLuongTon < soLuongYeuCau) {
                    throw new BadRequestException(
                        'Biến thể muốn đổi sang hiện chỉ còn ' +
                        bienTheMoi.soLuongTon +
                        ' sản phẩm trong kho, không đủ để đổi',
                    );
                }
            }

            danhSachChiTietHopLe.push({
                bienTheId: idBienTheGoc,
                soLuong: soLuongYeuCau,
                loai: muc.loai,
                bienTheMoiId: idBienTheMoi,
            });
        }

        let duongDanMinhChung: string = '';
        if (fileMinhChung !== undefined) {
            kiemTraFileAnhMinhChung(fileMinhChung);
            duongDanMinhChung = await this.cloudinaryService.taiAnhLenCloudinary(
                fileMinhChung.buffer,
                'sportzone/returns',
            );
        } else if (
            duLieu.minhChung !== undefined &&
            duLieu.minhChung.trim() !== ''
        ) {
            duongDanMinhChung = duLieu.minhChung.trim();
        } else {
            throw new BadRequestException(
                'Vui lòng tải lên hình ảnh hoặc đường dẫn minh chứng tình trạng sản phẩm',
            );
        }

        let soTienHoanDuKien: number = 0;
        let coTraHang: boolean = false;
        for (let i = 0; i < danhSachChiTietHopLe.length; i = i + 1) {
            const muc = danhSachChiTietHopLe[i];
            if (muc.loai === LoaiDoiTra.TRA_HANG) {
                coTraHang = true;
                const dongDon = donHang.chiTiet.find(
                    (ct) => ct.bienTheId === muc.bienTheId,
                );
                if (dongDon !== undefined) {
                    soTienHoanDuKien =
                        soTienHoanDuKien + Number(dongDon.gia) * muc.soLuong;
                }
            }
        }
        if (soTienHoanDuKien > Number(donHang.thanhTien)) {
            soTienHoanDuKien = Number(donHang.thanhTien);
        }

        const tenNganHangLuu = (duLieu.tenNganHang ?? '').trim() || null;
        const soTaiKhoanLuu = (duLieu.soTaiKhoan ?? '').trim() || null;
        const chuTaiKhoanLuu = (duLieu.chuTaiKhoan ?? '').trim() || null;

        if (coTraHang && (!tenNganHangLuu || !soTaiKhoanLuu || !chuTaiKhoanLuu)) {
            throw new BadRequestException(
                'Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng (Tên ngân hàng, Số tài khoản, Chủ tài khoản) để nhận tiền hoàn',
            );
        }

        const yeuCauMoi = await this.prisma.$transaction(async (prisma) => {
            if (
                donHang.yeuCauDoiTra !== null &&
                donHang.yeuCauDoiTra.trangThai === TrangThaiDoiTra.TU_CHOI
            ) {
                await prisma.yeuCauDoiTra.delete({
                    where: { id: donHang.yeuCauDoiTra.id },
                });
            }

            const yc = await prisma.yeuCauDoiTra.create({
                data: {
                    donHangId: donHang.id,
                    nguoiDungId: taiKhoan.nguoiDung!.id,
                    lyDo: duLieu.lyDo.trim(),
                    minhChung: duongDanMinhChung,
                    trangThai: TrangThaiDoiTra.CHO_DUYET,
                    soTienHoan: soTienHoanDuKien > 0 ? soTienHoanDuKien : null,
                    daNhapLaiKho: true,
                    tenNganHang: tenNganHangLuu,
                    soTaiKhoan: soTaiKhoanLuu,
                    chuTaiKhoan: chuTaiKhoanLuu,
                },
            });

            for (let i = 0; i < danhSachChiTietHopLe.length; i = i + 1) {
                const muc = danhSachChiTietHopLe[i];
                await prisma.chiTietDoiTra.create({
                    data: {
                        yeuCauId: yc.id,
                        bienTheId: muc.bienTheId,
                        soLuong: muc.soLuong,
                        loai: muc.loai,
                        bienTheMoiId: muc.bienTheMoiId,
                    },
                });
            }

            return prisma.yeuCauDoiTra.findUnique({
                where: { id: yc.id },
                include: layCauHinhIncludeDoiTra(),
            });
        });

        return {
            thongBao: 'Đã gửi yêu cầu đổi/trả hàng thành công',
            duLieu: chuyenDoiDuLieuDoiTra(
                yeuCauMoi,
                (s) => this.ghnService.anhXaTrangThaiGhn(s).tenTrangThaiGhn,
            ),
        };
    }

    // 2. Lấy danh sách yêu cầu đổi/trả của Khách hàng hiện tại: GET /returns/my-returns
    async layDanhSachDoiTraCuaKhach(taiKhoanId: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: { id: taiKhoanId },
            include: { nguoiDung: true },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const danhSach = await this.prisma.yeuCauDoiTra.findMany({
            where: { nguoiDungId: taiKhoan.nguoiDung.id },
            include: layCauHinhIncludeDoiTra(),
            orderBy: { ngayTao: 'desc' },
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

    // 3. Xem chi tiết 1 yêu cầu đổi/trả: GET /returns/:id
    async layChiTietDoiTra(taiKhoanId: string, vaiTro: string, yeuCauId: string) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCauId },
            include: layCauHinhIncludeDoiTra(),
        });

        if (yeuCau === null) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả này');
        }

        if (vaiTro === 'KHACH_HANG') {
            const taiKhoan = await this.prisma.taiKhoan.findUnique({
                where: { id: taiKhoanId },
                include: { nguoiDung: true },
            });

            if (
                taiKhoan === null ||
                taiKhoan.nguoiDung === null ||
                yeuCau.nguoiDungId !== taiKhoan.nguoiDung.id
            ) {
                throw new ForbiddenException(
                    'Bạn không có quyền xem yêu cầu đổi/trả của người khác',
                );
            }
        }

        return chuyenDoiDuLieuDoiTra(
            yeuCau,
            (s) => this.ghnService.anhXaTrangThaiGhn(s).tenTrangThaiGhn,
        );
    }

    // 4-5. Ủy quyền xử lý Admin sang ReturnsAdminService
    layTatCaDoiTraAdmin() {
        return this.returnsAdminService.layTatCaDoiTraAdmin();
    }

    capNhatTrangThaiDoiTraAdmin(
        taiKhoanNhanVienId: string,
        yeuCauId: string,
        duLieu: UpdateReturnStatusDto,
    ) {
        return this.returnsAdminService.capNhatTrangThaiDoiTraAdmin(
            taiKhoanNhanVienId,
            yeuCauId,
            duLieu,
        );
    }

    // 6-7. Ủy quyền thu hồi GHN sang ReturnsGhnService
    taoVanDonThuHoiGhnAdmin(taiKhoanNhanVienId: string, yeuCauId: string) {
        return this.returnsGhnService.taoVanDonThuHoiGhnAdmin(
            taiKhoanNhanVienId,
            yeuCauId,
        );
    }

    dongBoTrangThaiThuHoiGhnAdmin(yeuCauId: string) {
        return this.returnsGhnService.dongBoTrangThaiThuHoiGhnAdmin(yeuCauId);
    }
}

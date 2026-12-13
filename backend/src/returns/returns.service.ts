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
    LoaiBienDongKho,
    LoaiDoiTra,
    PhuongThucThanhToan,
    TrangThaiDoiTra,
    TrangThaiDon,
    TrangThaiThanhToan,
} from '@prisma/client';
import { GhnService } from '../orders/ghn.service.js';
import { OrdersService } from '../orders/orders.service.js';
import { CreateReturnDto, UpdateReturnStatusDto } from './dto/return.dto.js';
import 'multer';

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
        TrangThaiDoiTra.HOAN_TAT,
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
export class ReturnsService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService,
        private readonly ghnService: GhnService,
        private readonly ordersService: OrdersService,
    ) { }

    kiemTraFileAnhMinhChung(fileAnh: Express.Multer.File) {
        const dinhDangChoPhep: string[] = [
            'image/jpeg',
            'image/png',
            'image/webp',
            'image/jpg',
        ];
        if (dinhDangChoPhep.includes(fileAnh.mimetype) === false) {
            throw new BadRequestException(
                'Ảnh minh chứng chỉ chấp nhận định dạng JPG, PNG hoặc WEBP',
            );
        }
        if (fileAnh.size > 5 * 1024 * 1024) {
            throw new BadRequestException(
                'Dung lượng ảnh minh chứng không được vượt quá 5MB',
            );
        }
    }

    layCauHinhIncludeDoiTra() {
        return {
            nguoiDung: true,
            nhanVienXuLy: true,
            donHangDoi: {
                include: {
                    thanhToan: true,
                },
            },
            donHang: {
                include: {
                    thanhToan: true,
                    chiTiet: {
                        include: {
                            bienThe: {
                                include: {
                                    sanPham: true,
                                },
                            },
                        },
                    },
                },
            },
            chiTiet: {
                include: {
                    bienThe: {
                        include: {
                            sanPham: true,
                        },
                    },
                    bienTheMoi: {
                        include: {
                            sanPham: true,
                        },
                    },
                },
            },
        };
    }

    // Chuẩn hóa các trường Decimal sang number
    chuyenDoiDuLieuDoiTra(yeuCauTho: any) {
        let donHangChuan = undefined;
        if (yeuCauTho.donHang !== undefined && yeuCauTho.donHang !== null) {
            donHangChuan = {
                ...yeuCauTho.donHang,
                tongTien: Number(yeuCauTho.donHang.tongTien),
                giamGia: Number(yeuCauTho.donHang.giamGia),
                phiVanChuyen: Number(yeuCauTho.donHang.phiVanChuyen),
                thanhTien: Number(yeuCauTho.donHang.thanhTien),
            };
        }

        const danhSachChiTiet: any[] = [];
        if (Array.isArray(yeuCauTho.chiTiet)) {
            for (let i = 0; i < yeuCauTho.chiTiet.length; i = i + 1) {
                const ct = yeuCauTho.chiTiet[i];
                let bienTheCu = undefined;
                if (ct.bienThe !== undefined && ct.bienThe !== null) {
                    bienTheCu = {
                        ...ct.bienThe,
                        gia: Number(ct.bienThe.gia),
                    };
                }
                let bienTheMoi = undefined;
                if (ct.bienTheMoi !== undefined && ct.bienTheMoi !== null) {
                    bienTheMoi = {
                        ...ct.bienTheMoi,
                        gia: Number(ct.bienTheMoi.gia),
                    };
                }
                danhSachChiTiet.push({
                    id: ct.id,
                    yeuCauId: ct.yeuCauId,
                    bienTheId: ct.bienTheId,
                    soLuong: ct.soLuong,
                    loai: ct.loai,
                    bienTheMoiId: ct.bienTheMoiId,
                    bienThe: bienTheCu,
                    bienTheMoi: bienTheMoi,
                });
            }
        }

        let donHangDoiChuan = undefined;
        if (yeuCauTho.donHangDoi !== undefined && yeuCauTho.donHangDoi !== null) {
            donHangDoiChuan = {
                ...yeuCauTho.donHangDoi,
                tongTien: Number(yeuCauTho.donHangDoi.tongTien),
                giamGia: Number(yeuCauTho.donHangDoi.giamGia),
                phiVanChuyen: Number(yeuCauTho.donHangDoi.phiVanChuyen),
                thanhTien: Number(yeuCauTho.donHangDoi.thanhTien),
            };
        }

        return {
            id: yeuCauTho.id,
            donHangId: yeuCauTho.donHangId,
            nguoiDungId: yeuCauTho.nguoiDungId,
            nhanVienXuLyId: yeuCauTho.nhanVienXuLyId,
            lyDo: yeuCauTho.lyDo,
            minhChung: yeuCauTho.minhChung,
            trangThai: yeuCauTho.trangThai,
            ghiChu: yeuCauTho.ghiChu,
            soTienHoan:
                yeuCauTho.soTienHoan !== null && yeuCauTho.soTienHoan !== undefined
                    ? Number(yeuCauTho.soTienHoan)
                    : null,
            daNhapLaiKho:
                yeuCauTho.daNhapLaiKho !== undefined && yeuCauTho.daNhapLaiKho !== null
                    ? Boolean(yeuCauTho.daNhapLaiKho)
                    : true,
            tenNganHang: yeuCauTho.tenNganHang ?? null,
            soTaiKhoan: yeuCauTho.soTaiKhoan ?? null,
            chuTaiKhoan: yeuCauTho.chuTaiKhoan ?? null,
            maVanDonThuHoi: yeuCauTho.maVanDonThuHoi ?? null,
            trangThaiThuHoi: yeuCauTho.trangThaiThuHoi ?? null,
            donHangDoiId: yeuCauTho.donHangDoiId ?? null,
            donHangDoi: donHangDoiChuan,
            ngayTao: yeuCauTho.ngayTao,
            ngayCapNhat: yeuCauTho.ngayCapNhat,
            donHang: donHangChuan,
            nguoiDung: yeuCauTho.nguoiDung,
            nhanVienXuLy: yeuCauTho.nhanVienXuLy,
            chiTiet: danhSachChiTiet,
        };
    }

    // 1. Khách hàng gửi yêu cầu đổi/trả mới: POST /returns
    async taoYeuCauDoiTra(
        taiKhoanId: string,
        duLieu: CreateReturnDto,
        fileMinhChung: Express.Multer.File | undefined,
    ) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: {
                id: taiKhoanId,
            },
            include: {
                nguoiDung: true,
            },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const donHang = await this.prisma.donHang.findUnique({
            where: {
                id: duLieu.donHangId,
            },
            include: {
                yeuCauDoiTra: true,
                chiTiet: {
                    include: {
                        bienThe: true,
                    },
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

        // Kiểm tra thời hạn 15 ngày kể từ khi đơn hàng hoàn thành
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
        } catch (error) {
            throw new BadRequestException(
                'Dữ liệu danh sách sản phẩm đổi/trả không đúng định dạng',
            );
        }

        if (!Array.isArray(danhSachChiTiet) || danhSachChiTiet.length === 0) {
            throw new BadRequestException(
                'Vui lòng chọn ít nhất 1 sản phẩm trong đơn để đổi/trả',
            );
        }

        // Đối chiếu từng dòng yêu cầu đổi/trả với chi tiết đơn hàng thực tế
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

        // Upload ảnh minh chứng lên Cloudinary (nếu có chọn file)
        let duongDanMinhChung: string = '';
        if (fileMinhChung !== undefined) {
            this.kiemTraFileAnhMinhChung(fileMinhChung);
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

            const dayDu = await prisma.yeuCauDoiTra.findUnique({
                where: {
                    id: yc.id,
                },
                include: this.layCauHinhIncludeDoiTra(),
            });

            return dayDu;
        });

        return {
            thongBao: 'Đã gửi yêu cầu đổi/trả hàng thành công',
            duLieu: this.chuyenDoiDuLieuDoiTra(yeuCauMoi),
        };
    }

    // 2. Lấy danh sách yêu cầu đổi/trả của Khách hàng hiện tại: GET /returns/my-returns
    async layDanhSachDoiTraCuaKhach(taiKhoanId: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: {
                id: taiKhoanId,
            },
            include: {
                nguoiDung: true,
            },
        });

        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }

        const danhSach = await this.prisma.yeuCauDoiTra.findMany({
            where: {
                nguoiDungId: taiKhoan.nguoiDung.id,
            },
            include: this.layCauHinhIncludeDoiTra(),
            orderBy: {
                ngayTao: 'desc',
            },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(this.chuyenDoiDuLieuDoiTra(danhSach[i]));
        }
        return ketQua;
    }

    // 3. Xem chi tiết 1 yêu cầu đổi/trả: GET /returns/:id
    async layChiTietDoiTra(taiKhoanId: string, vaiTro: string, yeuCauId: string) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: {
                id: yeuCauId,
            },
            include: this.layCauHinhIncludeDoiTra(),
        });

        if (yeuCau === null) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả này');
        }

        if (vaiTro === 'KHACH_HANG') {
            const taiKhoan = await this.prisma.taiKhoan.findUnique({
                where: {
                    id: taiKhoanId,
                },
                include: {
                    nguoiDung: true,
                },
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

        return this.chuyenDoiDuLieuDoiTra(yeuCau);
    }

    // 4. Lấy toàn bộ yêu cầu đổi/trả cho Admin / Nhân viên: GET /returns/admin/all
    async layTatCaDoiTraAdmin() {
        const danhSach = await this.prisma.yeuCauDoiTra.findMany({
            include: this.layCauHinhIncludeDoiTra(),
            orderBy: {
                ngayTao: 'desc',
            },
        });

        const ketQua = [];
        for (let i = 0; i < danhSach.length; i = i + 1) {
            ketQua.push(this.chuyenDoiDuLieuDoiTra(danhSach[i]));
        }
        return ketQua;
    }

    // 5. Admin / Nhân viên cập nhật trạng thái xử lý đổi/trả: PATCH /returns/admin/:id/status
    async capNhatTrangThaiDoiTraAdmin(
        taiKhoanNhanVienId: string,
        yeuCauId: string,
        duLieu: UpdateReturnStatusDto,
    ) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: {
                id: yeuCauId,
            },
            include: {
                chiTiet: true,
                donHang: {
                    include: {
                        thanhToan: true,
                    },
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

        let idNguoiDungNhanVien: string | null = yeuCau.nhanVienXuLyId;
        if (
            duLieu.nhanVienXuLyId !== undefined &&
            duLieu.nhanVienXuLyId !== null &&
            duLieu.nhanVienXuLyId !== ''
        ) {
            // Tìm hồ sơ NguoiDung từ taiKhoanId hoặc nguoiDungId
            const timTheoNguoiDung = await this.prisma.nguoiDung.findUnique({
                where: { id: duLieu.nhanVienXuLyId },
            });
            if (timTheoNguoiDung !== null) {
                idNguoiDungNhanVien = timTheoNguoiDung.id;
            } else {
                const timTheoTaiKhoan = await this.prisma.nguoiDung.findUnique({
                    where: { taiKhoanId: duLieu.nhanVienXuLyId },
                });
                if (timTheoTaiKhoan !== null) {
                    idNguoiDungNhanVien = timTheoTaiKhoan.id;
                }
            }
        } else if (idNguoiDungNhanVien === null) {
            const nvHienTai = await this.prisma.nguoiDung.findUnique({
                where: { taiKhoanId: taiKhoanNhanVienId },
            });
            if (nvHienTai !== null) {
                idNguoiDungNhanVien = nvHienTai.id;
            }
        }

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

            // Nếu vừa chuyển sang HOÀN TẤT (và trước đó chưa phải HOÀN TẤT), cập nhật tồn kho, tạo đơn đổi mới (nếu có) & hoàn tiền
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

                    // Chỉ cộng lại tồn kho cho sản phẩm khách trả về nếu hàng còn nguyên vẹn (daNhapLaiKhoLuu === true)
                    if (daNhapLaiKhoLuu === true) {
                        const btSauNhap = await prisma.bienTheSanPham.update({
                            where: {
                                id: ct.bienTheId,
                            },
                            data: {
                                soLuongTon: {
                                    increment: ct.soLuong,
                                },
                            },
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

                    // Nếu là ĐỔI HÀNG và có chọn biến thể mới -> trừ nguyên tử tồn kho của biến thể mới xuất đi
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
                                    soLuongTon: {
                                        decrement: ct.soLuong,
                                    },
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

                // Phương án A: Nếu có sản phẩm ĐỔI HÀNG -> tự động tạo 1 đơn hàng đổi mới (0đ, Đang chuẩn bị) để giao lại qua GHN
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

                // Nếu có trả hàng hoàn tiền, cập nhật phiếu ThanhToan sang HOAN_TIEN
                if (
                    coTraHangHoanTien === true &&
                    yeuCau.donHang.thanhToan !== null
                ) {
                    await prisma.thanhToan.update({
                        where: {
                            id: yeuCau.donHang.thanhToan.id,
                        },
                        data: {
                            trangThai: TrangThaiThanhToan.HOAN_TIEN,
                        },
                    });
                }
            }

            const dayDu = await prisma.yeuCauDoiTra.findUnique({
                where: {
                    id: yeuCauId,
                },
                include: this.layCauHinhIncludeDoiTra(),
            });

            return dayDu;
        });

        return {
            thongBao: 'Đã cập nhật thành công.',
            duLieu: this.chuyenDoiDuLieuDoiTra(yeuCauDaCapNhat),
        };
    }

    // 6. Admin tạo vận đơn GHN chiều ngược để bưu tá đến lấy hàng đổi/trả về kho: POST /returns/admin/:id/ghn-pickup
    async taoVanDonThuHoiGhnAdmin(
        taiKhoanNhanVienId: string,
        yeuCauId: string,
    ) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCauId },
            include: {
                donHang: true,
                chiTiet: {
                    include: {
                        bienThe: {
                            include: { sanPham: true },
                        },
                    },
                },
            },
        });

        if (!yeuCau) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả');
        }
        if (
            yeuCau.trangThai !== TrangThaiDoiTra.CHO_DUYET &&
            yeuCau.trangThai !== TrangThaiDoiTra.DA_PHE_DUYET
        ) {
            throw new BadRequestException(
                'Chỉ có thể tạo vận đơn thu hồi khi yêu cầu đang chờ duyệt hoặc đã phê duyệt',
            );
        }
        if (yeuCau.maVanDonThuHoi) {
            throw new BadRequestException(
                'Yêu cầu này đã được tạo vận đơn thu hồi trước đó',
            );
        }
        if (!yeuCau.donHang.maQuanGhn || !yeuCau.donHang.maPhuongGhn) {
            throw new BadRequestException(
                'Đơn hàng gốc chưa có thông tin Quận/Phường giao nhận để tạo vận đơn thu hồi',
            );
        }

        let idNguoiDungNhanVien: string | null = yeuCau.nhanVienXuLyId;
        if (!idNguoiDungNhanVien) {
            const nvHienTai = await this.prisma.nguoiDung.findUnique({
                where: { taiKhoanId: taiKhoanNhanVienId },
            });
            if (nvHienTai) {
                idNguoiDungNhanVien = nvHienTai.id;
            }
        }

        let tongSoLuong = 0;
        const itemsGhn = yeuCau.chiTiet.map((ct) => {
            tongSoLuong += ct.soLuong;
            return {
                name: ct.bienThe?.sanPham?.ten ?? 'Sản phẩm thể thao',
                code: ct.bienThe?.sku ?? ct.bienTheId,
                quantity: ct.soLuong,
                price: 0,
            };
        });

        const ketQuaGhn = await this.ghnService.taoDonThuHoiGhn({
            maDonHangGoc: yeuCau.donHang.maDonHang,
            tenKhachHang: yeuCau.donHang.tenNguoiNhan,
            soDienThoaiKhach: yeuCau.donHang.soDienThoaiNhan,
            diaChiKhachHang: yeuCau.donHang.diaChiGiaoHang,
            fromDistrictId: yeuCau.donHang.maQuanGhn,
            fromWardCode: yeuCau.donHang.maPhuongGhn,
            weight: Math.max(300, tongSoLuong * 400),
            items: itemsGhn,
        });

        const ghiChuCapNhat =
            yeuCau.ghiChu && yeuCau.ghiChu.trim() !== ''
                ? yeuCau.ghiChu
                : 'Đã tạo vận đơn thu hồi. Bưu tá sẽ đến địa chỉ nhận hàng để lấy sản phẩm hoàn về kho kiểm tra.';

        const daCapNhat = await this.prisma.yeuCauDoiTra.update({
            where: { id: yeuCau.id },
            data: {
                trangThai: TrangThaiDoiTra.DA_PHE_DUYET,
                maVanDonThuHoi: ketQuaGhn.maVanDonThuHoi,
                trangThaiThuHoi: ketQuaGhn.trangThaiThuHoi,
                nhanVienXuLyId: idNguoiDungNhanVien,
                ghiChu: ghiChuCapNhat,
            },
            include: this.layCauHinhIncludeDoiTra(),
        });

        return {
            thongBao: 'Đã tạo vận đơn thu hồi thành công.',
            duLieu: this.chuyenDoiDuLieuDoiTra(daCapNhat),
        };
    }

    // 7. Admin đồng bộ trạng thái vận đơn thu hồi từ GHN: POST /returns/admin/:id/ghn-sync
    async dongBoTrangThaiThuHoiGhnAdmin(yeuCauId: string) {
        const yeuCau = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCauId },
        });
        if (!yeuCau) {
            throw new NotFoundException('Không tìm thấy yêu cầu đổi/trả');
        }
        if (!yeuCau.maVanDonThuHoi) {
            throw new BadRequestException(
                'Yêu cầu này chưa có mã vận đơn thu hồi',
            );
        }

        const chiTietGhn = await this.ghnService.layChiTietVanDonGhn(
            yeuCau.maVanDonThuHoi,
        );
        await this.ordersService.apDungTrangThaiThuHoiTuGhn(
            yeuCau.id,
            yeuCau.maVanDonThuHoi,
            chiTietGhn.status,
        );

        const capNhat = await this.prisma.yeuCauDoiTra.findUnique({
            where: { id: yeuCau.id },
            include: this.layCauHinhIncludeDoiTra(),
        });

        return {
            thongBao: 'Đã cập nhật trạng thái thành công.',
            duLieu: this.chuyenDoiDuLieuDoiTra(capNhat),
        };
    }
}
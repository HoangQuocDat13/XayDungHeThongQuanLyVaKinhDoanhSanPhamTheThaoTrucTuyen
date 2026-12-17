import { BadRequestException } from '@nestjs/common';
import 'multer';

export function kiemTraFileAnhMinhChung(fileAnh: Express.Multer.File) {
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

export function layCauHinhIncludeDoiTra() {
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

export function chuyenDoiDuLieuDoiTra(
    yeuCauTho: any,
    anhXaMoTaGhn?: (status: string) => string,
) {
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

    let lichSuThuHoiChuan: {
        trangThai: string;
        moTa: string;
        thoiDiem: string;
    }[] = [];
    if (yeuCauTho.lichSuThuHoi) {
        try {
            const parsed = JSON.parse(yeuCauTho.lichSuThuHoi);
            if (Array.isArray(parsed)) {
                lichSuThuHoiChuan = parsed;
            }
        } catch {
            lichSuThuHoiChuan = [];
        }
    } else if (yeuCauTho.maVanDonThuHoi && yeuCauTho.trangThaiThuHoi) {
        const rawStatus = String(yeuCauTho.trangThaiThuHoi);
        lichSuThuHoiChuan = [
            {
                trangThai: rawStatus.toLowerCase(),
                moTa: anhXaMoTaGhn ? anhXaMoTaGhn(rawStatus) : rawStatus,
                thoiDiem: new Date(yeuCauTho.ngayCapNhat).toISOString(),
            },
        ];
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
        lichSuThuHoi: lichSuThuHoiChuan,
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

import {
    BadRequestException,
    Injectable,
    NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service.js';
import { CloudinaryService } from '../cloudinary/cloudinary.service.js';
import { PhuongThucDangNhap, VaiTro } from '@prisma/client';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { CreateAddressDto } from './dto/create-address.dto.js';
import { ChangePasswordDto } from './dto/change-password.dto.js';
import { AdminCreateUserDto } from './dto/admin-create-user.dto.js';
import 'multer';
import * as bcrypt from 'bcryptjs';
@Injectable()
export class UsersService {
    constructor(
        private readonly prisma: PrismaService,
        private readonly cloudinaryService: CloudinaryService
    ) { }
    async timTaiKhoanTheoEmail(email: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: {
                email: email
            },
            include: {
                nguoiDung: true
            },
        });
        return taiKhoan;
    }
    async timTaiKhoanTheoId(id: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: {
                id: id
            },
            include: {
                nguoiDung: true,
            },
        });
        return taiKhoan;
    }
    async taoTaiKhoanVaNguoiDung(duLieu: {
        email: string;
        matKhauDaMaHoa: string | null;
        phuongThuc: PhuongThucDangNhap;
        hoTen: string;
        soDienThoai: string | null;
        anhDaiDien: string | null;
    }) {
        const ketQua = await this.prisma.$transaction(async (prisma) => {
            //Tao ban ghi trong bang tai_khoan
            const taiKhoanMoi = await prisma.taiKhoan.create({
                data: {
                    email: duLieu.email,
                    matKhau: duLieu.matKhauDaMaHoa,
                    phuongThuc: duLieu.phuongThuc,
                    vaiTro: VaiTro.KHACH_HANG,
                    trangThai: true,
                },
            });
            //Tao ban ghi trong bang nguoi_dung lien ket voi tai_khoan.id
            const nguoiDungMoi = await prisma.nguoiDung.create({
                data: {
                    taiKhoanId: taiKhoanMoi.id,
                    hoTen: duLieu.hoTen,
                    soDienThoai: duLieu.soDienThoai,
                    anhDaiDien: duLieu.anhDaiDien,
                }
            });
            return {
                taiKhoan: taiKhoanMoi,
                nguoiDung: nguoiDungMoi,
            }
        });
        return ketQua;
    }
    //Lấy thông tin hồ sơ cá nhân kèm danh sách địa chỉ nhận hàng
    async layHoSoCaNhan(taiKhoanId: string) {
        const taiKhoan = await this.prisma.taiKhoan.findUnique({
            where: {
                id: taiKhoanId,
            },
            include: {
                nguoiDung: {
                    include: {
                        diaChi: {
                            orderBy: {
                                macDinh: 'desc',
                            },
                        },
                    },
                },
            },
        });
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }
        return {
            taiKhoanId: taiKhoan.id,
            email: taiKhoan.email,
            vaiTro: taiKhoan.vaiTro,
            phuongThuc: taiKhoan.phuongThuc,
            nguoiDung: taiKhoan.nguoiDung,
        };
    }
    //Cập nhật thông tin cá nhân & chỉ số thể chất (chiều cao, cân nặng, giới tính)
    async capNhatHoSoCaNhan(taiKhoanId: string, duLieu: UpdateProfileDto) {
        const taiKhoan = await this.timTaiKhoanTheoId(taiKhoanId);
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng để cập nhật');
        }
        const hoTenDaCatKhoangTrang: string = duLieu.hoTen.trim();
        let soDienThoaiLuu: string | null = null;
        if (duLieu.soDienThoai !== undefined && duLieu.soDienThoai !== null) {
            const sdtTam: string = duLieu.soDienThoai.trim();
            if (sdtTam !== '') {
                soDienThoaiLuu = sdtTam;
            }
        }
        let gioiTinhLuu = null;
        if (duLieu.gioiTinh !== undefined && duLieu.gioiTinh !== null) {
            gioiTinhLuu = duLieu.gioiTinh;
        }
        let chieuCaoLuu: number | null = null;
        if (duLieu.chieuCao !== undefined && duLieu.chieuCao !== null) {
            chieuCaoLuu = Number(duLieu.chieuCao);
        }
        let canNangLuu: number | null = null;
        if (duLieu.canNang !== undefined && duLieu.canNang !== null) {
            canNangLuu = Number(duLieu.canNang);
        }
        await this.prisma.nguoiDung.update({
            where: {
                id: taiKhoan.nguoiDung.id,
            },
            data: {
                hoTen: hoTenDaCatKhoangTrang,
                soDienThoai: soDienThoaiLuu,
                gioiTinh: gioiTinhLuu,
                chieuCao: chieuCaoLuu,
                canNang: canNangLuu,
            },
        });
        const hoSoMoi = await this.layHoSoCaNhan(taiKhoanId);
        return {
            thongBao: 'Cập nhật thông tin hồ sơ thành công',
            duLieu: hoSoMoi,
        };
    }
    //Tải ảnh đại diện mới lên Cloudinary và lưu URL vào Database
    async capNhatAnhDaiDien(taiKhoanId: string, fileAnh: Express.Multer.File | undefined) {
        if (fileAnh === undefined) {
            throw new BadRequestException('Vui lòng chọn một file ảnh để tải lên');
        }
        // Kiểm tra định dạng file phải là ảnh
        const dinhDangChoPhep: string[] = ['image/jpeg', 'image/png', 'image/webp', 'image/jpg'];
        const hopLeDinhDang: boolean = dinhDangChoPhep.includes(fileAnh.mimetype);
        if (hopLeDinhDang === false) {
            throw new BadRequestException('Chỉ chấp nhận file ảnh định dạng JPG, PNG hoặc WEBP');
        }
        // Kiểm tra dung lượng tối đa 5MB
        const dungLuongToiDa: number = 5 * 1024 * 1024;
        if (fileAnh.size > dungLuongToiDa) {
            throw new BadRequestException('Dung lượng ảnh không được vượt quá 5MB');
        }
        const taiKhoan = await this.timTaiKhoanTheoId(taiKhoanId);
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }
        // Giữ lại đường dẫn ảnh đại diện cũ trước khi cập nhật
        const anhDaiDienCu: string | null = taiKhoan.nguoiDung.anhDaiDien;
        // Tải ảnh lên Cloudinary vào thư mục sportzone/avatars
        const duongDanAnhCloudinary: string = await this.cloudinaryService.taiAnhLenCloudinary(
            fileAnh.buffer,
            'sportzone/avatars',
        );
        // Lưu đường dẫn ảnh mới vào bảng nguoi_dung
        await this.prisma.nguoiDung.update({
            where: {
                id: taiKhoan.nguoiDung.id,
            },
            data: {
                anhDaiDien: duongDanAnhCloudinary,
            },
        });
        if (anhDaiDienCu !== null && anhDaiDienCu !== '') {
            await this.cloudinaryService.xoaAnhTrenCloudinary(anhDaiDienCu);
        }
        const hoSoMoi = await this.layHoSoCaNhan(taiKhoanId);
        return {
            thongBao: 'Cập nhật ảnh đại diện thành công',
            anhDaiDien: duongDanAnhCloudinary,
            duLieu: hoSoMoi,
        };
    }
    // 4. Thêm địa chỉ nhận hàng mới vào Sổ địa chỉ
    async themDiaChiMoi(taiKhoanId: string, duLieu: CreateAddressDto) {
        const taiKhoan = await this.timTaiKhoanTheoId(taiKhoanId);
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }
        const nguoiDungId: string = taiKhoan.nguoiDung.id;
        // Đếm xem người dùng đã có địa chỉ nào chưa
        const soLuongDiaChiHienCo: number = await this.prisma.diaChi.count({
            where: {
                nguoiDungId: nguoiDungId,
            },
        });
        // Nếu chưa có địa chỉ nào thì địa chỉ đầu tiên tự động là mặc định
        let datLamMacDinh: boolean = false;
        if (soLuongDiaChiHienCo === 0) {
            datLamMacDinh = true;
        } else if (duLieu.macDinh === true) {
            datLamMacDinh = true;
        }
        await this.prisma.$transaction(async (prisma) => {
            // Nếu địa chỉ mới là mặc định thì bỏ mặc định của các địa chỉ cũ
            if (datLamMacDinh === true) {
                await prisma.diaChi.updateMany({
                    where: {
                        nguoiDungId: nguoiDungId,
                    },
                    data: {
                        macDinh: false,
                    },
                });
            }
            await prisma.diaChi.create({
                data: {
                    nguoiDungId: nguoiDungId,
                    tenNguoiNhan: duLieu.tenNguoiNhan.trim(),
                    soDienThoai: duLieu.soDienThoai.trim(),
                    duong: duLieu.duong.trim(),
                    phuong: duLieu.phuong.trim(),
                    quan: duLieu.quan.trim(),
                    thanhPho: duLieu.thanhPho.trim(),
                    maTinhGhn: duLieu.maTinhGhn ?? null,
                    maQuanGhn: duLieu.maQuanGhn ?? null,
                    maPhuongGhn: duLieu.maPhuongGhn?.trim() || null,
                    macDinh: datLamMacDinh,
                },
            });
        });
        const danhSachDiaChi = await this.prisma.diaChi.findMany({
            where: {
                nguoiDungId: nguoiDungId,
            },
            orderBy: {
                macDinh: 'desc',
            },
        });
        return {
            thongBao: 'Đã thêm địa chỉ nhận hàng mới',
            danhSachDiaChi: danhSachDiaChi,
        };
    }
    // 5. Đặt một địa chỉ làm địa chỉ mặc định
    async datDiaChiMacDinh(taiKhoanId: string, diaChiId: string) {
        const taiKhoan = await this.timTaiKhoanTheoId(taiKhoanId);
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }
        const nguoiDungId: string = taiKhoan.nguoiDung.id;
        const diaChiCanDat = await this.prisma.diaChi.findFirst({
            where: {
                id: diaChiId,
                nguoiDungId: nguoiDungId,
            },
        });
        if (diaChiCanDat === null) {
            throw new NotFoundException('Không tìm thấy địa chỉ nhận hàng này');
        }
        await this.prisma.$transaction(async (prisma) => {
            await prisma.diaChi.updateMany({
                where: {
                    nguoiDungId: nguoiDungId,
                },
                data: {
                    macDinh: false,
                },
            });
            await prisma.diaChi.update({
                where: {
                    id: diaChiId,
                },
                data: {
                    macDinh: true,
                },
            });
        });
        const danhSachDiaChi = await this.prisma.diaChi.findMany({
            where: {
                nguoiDungId: nguoiDungId,
            },
            orderBy: {
                macDinh: 'desc',
            },
        });
        return {
            thongBao: 'Đã cập nhật địa chỉ nhận hàng mặc định',
            danhSachDiaChi: danhSachDiaChi,
        };
    }
    // 5b. Cập nhật thông tin một địa chỉ nhận hàng
    async capNhatDiaChi(taiKhoanId: string, diaChiId: string, duLieu: CreateAddressDto) {
        const taiKhoan = await this.timTaiKhoanTheoId(taiKhoanId);
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }
        const nguoiDungId: string = taiKhoan.nguoiDung.id;
        const diaChiCanSua = await this.prisma.diaChi.findFirst({
            where: {
                id: diaChiId,
                nguoiDungId: nguoiDungId,
            },
        });
        if (diaChiCanSua === null) {
            throw new NotFoundException('Không tìm thấy địa chỉ nhận hàng cần sửa');
        }
        const datLamMacDinh: boolean =
            duLieu.macDinh === true ? true : diaChiCanSua.macDinh;
        await this.prisma.$transaction(async (prisma) => {
            if (datLamMacDinh === true) {
                await prisma.diaChi.updateMany({
                    where: {
                        nguoiDungId: nguoiDungId,
                    },
                    data: {
                        macDinh: false,
                    },
                });
            }
            await prisma.diaChi.update({
                where: {
                    id: diaChiId,
                },
                data: {
                    tenNguoiNhan: duLieu.tenNguoiNhan.trim(),
                    soDienThoai: duLieu.soDienThoai.trim(),
                    duong: duLieu.duong.trim(),
                    phuong: duLieu.phuong.trim(),
                    quan: duLieu.quan.trim(),
                    thanhPho: duLieu.thanhPho.trim(),
                    maTinhGhn:
                        duLieu.maTinhGhn !== undefined
                            ? duLieu.maTinhGhn
                            : diaChiCanSua.maTinhGhn,
                    maQuanGhn:
                        duLieu.maQuanGhn !== undefined
                            ? duLieu.maQuanGhn
                            : diaChiCanSua.maQuanGhn,
                    maPhuongGhn:
                        duLieu.maPhuongGhn !== undefined
                            ? duLieu.maPhuongGhn?.trim() || null
                            : diaChiCanSua.maPhuongGhn,
                    macDinh: datLamMacDinh,
                },
            });
        });
        const danhSachDiaChi = await this.prisma.diaChi.findMany({
            where: {
                nguoiDungId: nguoiDungId,
            },
            orderBy: {
                macDinh: 'desc',
            },
        });
        return {
            thongBao: 'Đã cập nhật thông tin địa chỉ nhận hàng',
            danhSachDiaChi: danhSachDiaChi,
        };
    }
    // 6. Xóa một địa chỉ nhận hàng
    async xoaDiaChi(taiKhoanId: string, diaChiId: string) {
        const taiKhoan = await this.timTaiKhoanTheoId(taiKhoanId);
        if (taiKhoan === null || taiKhoan.nguoiDung === null) {
            throw new NotFoundException('Không tìm thấy hồ sơ người dùng');
        }
        const nguoiDungId: string = taiKhoan.nguoiDung.id;
        const diaChiCanXoa = await this.prisma.diaChi.findFirst({
            where: {
                id: diaChiId,
                nguoiDungId: nguoiDungId,
            },
        });
        if (diaChiCanXoa === null) {
            throw new NotFoundException('Không tìm thấy địa chỉ cần xóa');
        }
        await this.prisma.diaChi.delete({
            where: {
                id: diaChiId,
            },
        });
        // Nếu vừa xóa địa chỉ mặc định, tự động chọn 1 địa chỉ còn lại làm mặc định
        if (diaChiCanXoa.macDinh === true) {
            const diaChiDauTienConLai = await this.prisma.diaChi.findFirst({
                where: {
                    nguoiDungId: nguoiDungId,
                },
            });
            if (diaChiDauTienConLai !== null) {
                await this.prisma.diaChi.update({
                    where: {
                        id: diaChiDauTienConLai.id,
                    },
                    data: {
                        macDinh: true,
                    },
                });
            }
        }
        const danhSachDiaChi = await this.prisma.diaChi.findMany({
            where: {
                nguoiDungId: nguoiDungId,
            },
            orderBy: {
                macDinh: 'desc',
            },
        });
        return {
            thongBao: 'Đã xóa địa chỉ nhận hàng',
            danhSachDiaChi: danhSachDiaChi,
        };
    }
    // 7. Đổi mật khẩu (dành cho tài khoản đăng ký hệ thống)
    async doiMatKhau(taiKhoanId: string, duLieu: ChangePasswordDto) {
        const taiKhoan = await this.timTaiKhoanTheoId(taiKhoanId);
        if (taiKhoan === null) {
            throw new NotFoundException('Không tìm thấy tài khoản');
        }
        if (taiKhoan.matKhau === null) {
            throw new BadRequestException(
                'Tài khoản của bạn đăng nhập bằng Google nên không sử dụng mật khẩu hệ thống',
            );
        }
        if (duLieu.matKhauMoi !== duLieu.xacNhanMatKhauMoi) {
            throw new BadRequestException('Mật khẩu xác nhận không khớp với mật khẩu mới');
        }
        const khopMatKhauCu: boolean = await bcrypt.compare(
            duLieu.matKhauHienTai,
            taiKhoan.matKhau,
        );
        if (khopMatKhauCu === false) {
            throw new BadRequestException('Mật khẩu hiện tại không chính xác');
        }
        const soVongSalt: number = 10;
        const matKhauMoiDaMaHoa: string = await bcrypt.hash(duLieu.matKhauMoi, soVongSalt);
        await this.prisma.taiKhoan.update({
            where: {
                id: taiKhoanId,
            },
            data: {
                matKhau: matKhauMoiDaMaHoa,
            },
        });
        return {
            thongBao: 'Đổi mật khẩu thành công',
        };
    }
    // 8. Lấy danh sách toàn bộ tài khoản và người dùng cho trang Admin
    async layDanhSachNguoiDungChoAdmin() {
        const danhSachTaiKhoan = await this.prisma.taiKhoan.findMany({
            include: {
                nguoiDung: true,
            },
            orderBy: {
                ngayTao: 'desc',
            },
        });
        const ketQuaTraVe = [];
        for (let i = 0; i < danhSachTaiKhoan.length; i = i + 1) {
            const tk = danhSachTaiKhoan[i];
            let hoTenNguoiDung: string = 'Chưa cập nhật';
            let soDienThoaiNguoiDung: string | null = null;
            let anhDaiDienNguoiDung: string | null = null;
            if (tk.nguoiDung !== null) {
                hoTenNguoiDung = tk.nguoiDung.hoTen;
                soDienThoaiNguoiDung = tk.nguoiDung.soDienThoai;
                anhDaiDienNguoiDung = tk.nguoiDung.anhDaiDien;
            }
            ketQuaTraVe.push({
                id: tk.id,
                email: tk.email,
                hoTen: hoTenNguoiDung,
                soDienThoai: soDienThoaiNguoiDung,
                anhDaiDien: anhDaiDienNguoiDung,
                vaiTro: tk.vaiTro,
                phuongThuc: tk.phuongThuc,
                trangThai: tk.trangThai,
                ngayTao: tk.ngayTao,
            });
        }
        return ketQuaTraVe;
    }
    // 9. Khóa hoặc Mở khóa tài khoản người dùng (Dành cho Admin)
    async capNhatTrangThaiTaiKhoan(
        adminTaiKhoanId: string,
        idTaiKhoanCanCapNhat: string,
        trangThaiMoi: boolean,
    ) {
        // Không cho phép Admin tự khóa chính tài khoản đang đăng nhập của mình
        if (adminTaiKhoanId === idTaiKhoanCanCapNhat) {
            throw new BadRequestException('Bạn không thể tự khóa tài khoản của chính mình');
        }
        const taiKhoan = await this.timTaiKhoanTheoId(idTaiKhoanCanCapNhat);
        if (taiKhoan === null) {
            throw new NotFoundException('Không tìm thấy tài khoản người dùng');
        }
        await this.prisma.taiKhoan.update({
            where: {
                id: idTaiKhoanCanCapNhat,
            },
            data: {
                trangThai: trangThaiMoi,
            },
        });
        let cauThongBao: string = 'Đã khóa tài khoản thành công';
        if (trangThaiMoi === true) {
            cauThongBao = 'Đã mở khóa tài khoản thành công';
        }
        return {
            thongBao: cauThongBao,
            id: idTaiKhoanCanCapNhat,
            trangThai: trangThaiMoi,
        };
    }
    // 10. Thay đổi vai trò của tài khoản (Khách hàng / Nhân viên / Quản trị viên)
    async capNhatVaiTroTaiKhoan(
        adminTaiKhoanId: string,
        idTaiKhoanCanCapNhat: string,
        vaiTroMoi: VaiTro,
    ) {
        if (adminTaiKhoanId === idTaiKhoanCanCapNhat) {
            throw new BadRequestException('Bạn không thể tự thay đổi vai trò của chính mình');
        }
        const taiKhoan = await this.timTaiKhoanTheoId(idTaiKhoanCanCapNhat);
        if (taiKhoan === null) {
            throw new NotFoundException('Không tìm thấy tài khoản người dùng');
        }
        await this.prisma.taiKhoan.update({
            where: {
                id: idTaiKhoanCanCapNhat,
            },
            data: {
                vaiTro: vaiTroMoi,
            },
        });
        return {
            thongBao: 'Đã cập nhật vai trò tài khoản thành công',
            id: idTaiKhoanCanCapNhat,
            vaiTro: vaiTroMoi,
        };
    }

    // 11. Admin tạo tài khoản mới (Nhân viên / Quản trị viên / Khách hàng)
    async taoTaiKhoanBoiAdmin(duLieu: AdminCreateUserDto) {
        const emailChuan: string = duLieu.email.trim().toLowerCase();
        const daTonTaiEmail = await this.timTaiKhoanTheoEmail(emailChuan);
        if (daTonTaiEmail !== null) {
            throw new BadRequestException('Email này đã được sử dụng trong hệ thống');
        }

        let soDienThoaiLuu: string | null = null;
        if (duLieu.soDienThoai !== undefined && duLieu.soDienThoai !== null) {
            const sdtTam: string = duLieu.soDienThoai.trim();
            if (sdtTam !== '') {
                soDienThoaiLuu = sdtTam;
            }
        }

        const matKhauDaMaHoa: string = await bcrypt.hash(duLieu.matKhau, 10);

        const ketQua = await this.prisma.$transaction(async (prisma) => {
            const tkMoi = await prisma.taiKhoan.create({
                data: {
                    email: emailChuan,
                    matKhau: matKhauDaMaHoa,
                    phuongThuc: PhuongThucDangNhap.HE_THONG,
                    vaiTro: duLieu.vaiTro,
                    trangThai: true,
                },
            });

            const ndMoi = await prisma.nguoiDung.create({
                data: {
                    taiKhoanId: tkMoi.id,
                    hoTen: duLieu.hoTen.trim(),
                    soDienThoai: soDienThoaiLuu,
                },
            });

            return { tkMoi, ndMoi };
        });

        return {
            thongBao: 'Đã tạo tài khoản người dùng mới thành công',
            duLieu: {
                id: ketQua.tkMoi.id,
                email: ketQua.tkMoi.email,
                hoTen: ketQua.ndMoi.hoTen,
                soDienThoai: ketQua.ndMoi.soDienThoai,
                anhDaiDien: ketQua.ndMoi.anhDaiDien,
                vaiTro: ketQua.tkMoi.vaiTro,
                phuongThuc: ketQua.tkMoi.phuongThuc,
                trangThai: ketQua.tkMoi.trangThai,
                ngayTao: ketQua.tkMoi.ngayTao,
            },
        };
    }
}

"use client";

import { useEffect, useRef, useState } from "react";
import { Camera } from "lucide-react";
import { toast } from "react-toastify";
import { Avatar } from "@/components/ui/avatar";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { AuthUser } from "@/features/auth/store/auth-store";
import {
    capNhatHoSoCaNhanApi,
    taiLenAnhDaiDienApi,
    type DuLieuHoSoBackend,
} from "@/features/user/services/users.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import type { GioiTinh } from "@/types";

interface ProfileInfoTabProps {
    user: AuthUser;
    onSyncProfile: (duLieuServer: DuLieuHoSoBackend) => void;
}

export function ProfileInfoTab({ user, onSyncProfile }: ProfileInfoTabProps) {
    const oChonFileAnhRef = useRef<HTMLInputElement | null>(null);

    const [form, setForm] = useState({
        hoTen: "",
        soDienThoai: "",
        gioiTinh: "" as GioiTinh | "",
        chieuCao: "",
        canNang: "",
    });
    const [dangLuuHoSo, setDangLuuHoSo] = useState<boolean>(false);
    const [dangTaiAnh, setDangTaiAnh] = useState<boolean>(false);

    useEffect(() => {
        setForm({
            hoTen: user.hoTen ?? "",
            soDienThoai: user.nguoiDung?.soDienThoai ?? "",
            gioiTinh: user.nguoiDung?.gioiTinh ?? "",
            chieuCao:
                user.nguoiDung?.chieuCao != null
                    ? String(user.nguoiDung.chieuCao)
                    : "",
            canNang:
                user.nguoiDung?.canNang != null
                    ? String(user.nguoiDung.canNang)
                    : "",
        });
    }, [user]);

    async function xuLyChonAnhDaiDien(e: React.ChangeEvent<HTMLInputElement>) {
        const fileDuocChon = e.target.files?.[0];
        if (!fileDuocChon) return;

        setDangTaiAnh(true);
        try {
            const ketQua = await taiLenAnhDaiDienApi(fileDuocChon);
            onSyncProfile(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangTaiAnh(false);
            if (oChonFileAnhRef.current) {
                oChonFileAnhRef.current.value = "";
            }
        }
    }

    async function saveProfile(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();
        const hoTenDaCat = form.hoTen.trim();
        if (!hoTenDaCat) {
            toast.error("Họ và tên không được để trống.");
            return;
        }

        setDangLuuHoSo(true);
        try {
            const ketQua = await capNhatHoSoCaNhanApi({
                hoTen: hoTenDaCat,
                soDienThoai: form.soDienThoai.trim() || null,
                gioiTinh:
                    form.gioiTinh === "NAM" || form.gioiTinh === "NU"
                        ? form.gioiTinh
                        : null,
                chieuCao: form.chieuCao.trim() ? Number(form.chieuCao) : null,
                canNang: form.canNang.trim() ? Number(form.canNang) : null,
            });

            onSyncProfile(ketQua.duLieu);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangLuuHoSo(false);
        }
    }

    return (
        <form onSubmit={saveProfile} className="space-y-6">
            <div>
                <h2 className="text-lg font-bold text-slate-900">
                    Thông tin cá nhân &amp; Chỉ số thể chất
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                    Thông tin chiều cao, cân nặng là tùy chọn giúp gợi ý kích cỡ quần áo, giày thể thao chuẩn xác hơn.
                </p>
            </div>

            <div className="flex flex-wrap items-center gap-5 rounded-2xl border border-slate-100 bg-slate-50/70 p-4">
                <Avatar src={user.anhDaiDien} name={user.hoTen} size="xl" />
                <div className="space-y-1.5">
                    <p className="text-sm font-semibold text-slate-900">
                        Ảnh đại diện cá nhân
                    </p>
                    <p className="text-xs text-slate-500">
                        Hỗ trợ định dạng JPG, PNG hoặc WEBP (Dung lượng tối đa 5MB).
                    </p>
                    <div className="pt-1">
                        <input
                            ref={oChonFileAnhRef}
                            type="file"
                            accept="image/jpeg,image/png,image/webp"
                            onChange={xuLyChonAnhDaiDien}
                            className="hidden"
                        />
                        <Button
                            type="button"
                            variant="outline"
                            size="sm"
                            loading={dangTaiAnh}
                            leftIcon={<Camera size={15} />}
                            onClick={() => oChonFileAnhRef.current?.click()}
                        >
                            Chọn ảnh mới
                        </Button>
                    </div>
                </div>
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
                <Input
                    label="Họ và tên"
                    value={form.hoTen}
                    onChange={(e) => setForm({ ...form, hoTen: e.target.value })}
                    required
                />
                <Input
                    label="Địa chỉ email"
                    value={user.email}
                    readOnly
                    hint="Email đăng nhập cố định theo tài khoản."
                />
                <Input
                    label="Số điện thoại"
                    type="tel"
                    value={form.soDienThoai}
                    onChange={(e) => setForm({ ...form, soDienThoai: e.target.value })}
                    placeholder="0901234567"
                />
                <Select
                    label="Giới tính (tùy chọn)"
                    value={form.gioiTinh}
                    onChange={(e) => {
                        const v = e.target.value;
                        setForm({
                            ...form,
                            gioiTinh: v === "NAM" || v === "NU" ? v : "",
                        });
                    }}
                    options={[
                        { value: "", label: "Chưa chọn" },
                        { value: "NAM", label: "Nam" },
                        { value: "NU", label: "Nữ" },
                    ]}
                />
                <Input
                    label="Chiều cao (cm – tùy chọn)"
                    type="number"
                    min={80}
                    max={250}
                    value={form.chieuCao}
                    onChange={(e) => setForm({ ...form, chieuCao: e.target.value })}
                    placeholder="Ví dụ: 172"
                />
                <Input
                    label="Cân nặng (kg – tùy chọn)"
                    type="number"
                    min={20}
                    max={250}
                    step="0.5"
                    value={form.canNang}
                    onChange={(e) => setForm({ ...form, canNang: e.target.value })}
                    placeholder="Ví dụ: 65"
                />
            </div>

            <div className="flex items-center gap-4 pt-2">
                <Button type="submit" loading={dangLuuHoSo}>
                    Lưu cập nhật
                </Button>
            </div>
        </form>
    );
}
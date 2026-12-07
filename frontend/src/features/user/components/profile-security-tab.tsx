"use client";

import { useState } from "react";
import { Lock } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import type { AuthUser } from "@/features/auth/store/auth-store";
import { doiMatKhauApi } from "@/features/user/services/users.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { getVaiTroLabel } from "@/lib/utils";

const INITIAL_PASSWORD_FORM = {
    matKhauHienTai: "",
    matKhauMoi: "",
    xacNhanMatKhauMoi: "",
};

export function ProfileSecurityTab({ user }: { user: AuthUser }) {
    const [form, setForm] = useState(INITIAL_PASSWORD_FORM);
    const [dangDoiMatKhau, setDangDoiMatKhau] = useState<boolean>(false);

    async function xuLyDoiMatKhau(e: React.FormEvent<HTMLFormElement>) {
        e.preventDefault();

        if (
            !form.matKhauHienTai ||
            !form.matKhauMoi ||
            !form.xacNhanMatKhauMoi
        ) {
            toast.error("Vui lòng nhập đầy đủ mật khẩu hiện tại và mật khẩu mới.");
            return;
        }

        if (form.matKhauMoi.length < 6) {
            toast.error("Mật khẩu mới phải có ít nhất 6 ký tự.");
            return;
        }

        if (form.matKhauMoi !== form.xacNhanMatKhauMoi) {
            toast.error("Mật khẩu xác nhận không khớp với mật khẩu mới.");
            return;
        }

        setDangDoiMatKhau(true);
        try {
            const ketQua = await doiMatKhauApi(form);
            setForm(INITIAL_PASSWORD_FORM);
            toast.success(ketQua.thongBao);
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangDoiMatKhau(false);
        }
    }

    return (
        <div className="space-y-6">
            <div>
                <h2 className="text-lg font-bold text-slate-900">
                    Thông tin đăng nhập &amp; Bảo mật
                </h2>
                <p className="mt-1 text-sm text-slate-600">
                    Quản lý phương thức xác thực và mật khẩu tài khoản của bạn.
                </p>
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                <p className="text-sm font-semibold text-slate-900">
                    Thông tin tài khoản
                </p>
                <p className="mt-1 text-sm text-slate-600">
                    Vai trò: {getVaiTroLabel(user.vaiTro)} ({user.email})
                </p>
            </div>

            {user.phuongThuc === "GOOGLE" ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-6">
                    <p className="text-sm font-semibold text-slate-900">
                        Đăng nhập qua Google OAuth
                    </p>
                    <p className="mt-1 text-sm text-slate-600">
                        Tài khoản của bạn được liên kết và bảo mật trực tiếp qua Google nên không sử dụng mật khẩu riêng trên hệ thống.
                    </p>
                </div>
            ) : (
                <form
                    onSubmit={xuLyDoiMatKhau}
                    className="space-y-4 rounded-2xl border border-slate-200 p-6"
                >
                    <div>
                        <h3 className="text-base font-bold text-slate-900">Đổi mật khẩu</h3>
                        <p className="mt-1 text-xs text-slate-500">
                            Mật khẩu mới cần có tối thiểu 6 ký tự để đảm bảo an toàn.
                        </p>
                    </div>

                    <div className="max-w-md space-y-4">
                        <Input
                            label="Mật khẩu hiện tại"
                            type="password"
                            required
                            value={form.matKhauHienTai}
                            onChange={(e) =>
                                setForm({ ...form, matKhauHienTai: e.target.value })
                            }
                            leftIcon={<Lock size={16} />}
                            placeholder="Nhập mật khẩu hiện tại"
                        />
                        <Input
                            label="Mật khẩu mới"
                            type="password"
                            required
                            value={form.matKhauMoi}
                            onChange={(e) => setForm({ ...form, matKhauMoi: e.target.value })}
                            leftIcon={<Lock size={16} />}
                            placeholder="Tối thiểu 6 ký tự"
                        />
                        <Input
                            label="Xác nhận mật khẩu mới"
                            type="password"
                            required
                            value={form.xacNhanMatKhauMoi}
                            onChange={(e) =>
                                setForm({ ...form, xacNhanMatKhauMoi: e.target.value })
                            }
                            leftIcon={<Lock size={16} />}
                            placeholder="Nhập lại mật khẩu mới"
                        />
                        <div className="pt-1">
                            <Button type="submit" loading={dangDoiMatKhau}>
                                Cập nhật mật khẩu
                            </Button>
                        </div>
                    </div>
                </form>
            )}
        </div>
    );
}
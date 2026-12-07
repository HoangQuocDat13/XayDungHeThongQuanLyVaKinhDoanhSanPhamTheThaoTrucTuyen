"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { ArrowLeft, CheckCircle2, KeyRound, LockKeyhole, Mail, RefreshCw } from "lucide-react";
import { useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  goiApiDatLaiMatKhau,
  goiApiQuenMatKhau,
} from "@/features/auth/services/auth.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";

export default function ForgotPasswordPage() {
  const router = useRouter();

  const [email, setEmail] = useState<string>("");
  const [submittedEmail, setSubmittedEmail] = useState<string | null>(null);

  const [maOtp, setMaOtp] = useState<string>("");
  const [matKhauMoi, setMatKhauMoi] = useState<string>("");
  const [xacNhanMatKhau, setXacNhanMatKhau] = useState<string>("");

  const [dangGuiYeuCau, setDangGuiYeuCau] = useState<boolean>(false);
  const [dangDatLai, setDangDatLai] = useState<boolean>(false);

  // Bước 1: Gửi Email để nhận mã OTP 6 chữ số qua hộp thư Gmail
  async function xuLyGuiEmail(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const emailDaCat: string = email.trim();
    if (emailDaCat === "") {
      toast.error("Vui lòng nhập địa chỉ email của bạn.");
      return;
    }

    setDangGuiYeuCau(true);
    try {
      const ketQua = await goiApiQuenMatKhau(emailDaCat);
      setSubmittedEmail(ketQua.email);
      toast.success(ketQua.thongBao);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangGuiYeuCau(false);
    }
  }

  // Bước 2: Nhập mã OTP từ Gmail và mật khẩu mới
  async function xuLyDatLaiMatKhau(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submittedEmail === null) {
      return;
    }

    if (maOtp.trim().length !== 6) {
      toast.error("Vui lòng nhập đúng mã OTP gồm 6 chữ số.");
      return;
    }

    if (matKhauMoi.length < 6) {
      toast.error("Mật khẩu mới phải có ít nhất 6 ký tự.");
      return;
    }

    if (matKhauMoi !== xacNhanMatKhau) {
      toast.error("Mật khẩu xác nhận không khớp với mật khẩu mới.");
      return;
    }

    setDangDatLai(true);
    try {
      const ketQua = await goiApiDatLaiMatKhau({
        email: submittedEmail,
        maOtp: maOtp.trim(),
        matKhauMoi: matKhauMoi,
      });

      toast.success(ketQua.thongBao);
      router.push("/login");
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangDatLai(false);
    }
  }

  if (submittedEmail !== null) {
    return (
      <div>
        <div className="mb-6 text-center">
          <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-success-light text-success">
            <CheckCircle2 size={28} aria-hidden="true" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Kiểm tra hộp thư Gmail của bạn
          </h1>
          <p className="mt-2 text-sm leading-relaxed text-slate-600">
            Chúng tôi đã gửi mã xác nhận OTP gồm 6 chữ số đến địa chỉ{" "}
            <strong className="text-slate-900">{submittedEmail}</strong>. Mã có
            hiệu lực trong vòng 15 phút.
          </p>
        </div>

        <form onSubmit={xuLyDatLaiMatKhau} className="space-y-4" noValidate>
          <Input
            label="Mã xác nhận OTP (6 chữ số trong Gmail)"
            required
            value={maOtp}
            onChange={function (e) {
              setMaOtp(e.target.value);
            }}
            leftIcon={<KeyRound size={18} />}
            placeholder="Nhập 6 chữ số nhận được từ email"
          />
          <Input
            label="Mật khẩu mới"
            type="password"
            required
            value={matKhauMoi}
            onChange={function (e) {
              setMatKhauMoi(e.target.value);
            }}
            leftIcon={<LockKeyhole size={18} />}
            placeholder="Tối thiểu 6 ký tự"
          />
          <Input
            label="Xác nhận mật khẩu mới"
            type="password"
            required
            value={xacNhanMatKhau}
            onChange={function (e) {
              setXacNhanMatKhau(e.target.value);
            }}
            leftIcon={<LockKeyhole size={18} />}
            placeholder="Nhập lại mật khẩu mới"
          />

          <Button
            type="submit"
            fullWidth
            size="lg"
            loading={dangDatLai}
          >
            Xác nhận đổi mật khẩu
          </Button>
        </form>

        <div className="mt-6 flex flex-col gap-2">
          <Button
            variant="ghost"
            fullWidth
            size="sm"
            leftIcon={<RefreshCw size={15} />}
            onClick={function () {
              setSubmittedEmail(null);
              setMaOtp("");
              setMatKhauMoi("");
              setXacNhanMatKhau("");
            }}
          >
            Nhập địa chỉ email khác hoặc gửi lại mã
          </Button>
          <Link
            href="/login"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-xl text-sm font-semibold text-primary hover:bg-primary-50 transition-colors"
          >
            <ArrowLeft size={16} aria-hidden="true" />
            <span>Quay lại đăng nhập</span>
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-2xl bg-primary-50 text-primary">
          <Mail size={22} aria-hidden="true" />
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Khôi phục mật khẩu
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Nhập địa chỉ email liên kết với tài khoản để nhận mã OTP qua hộp thư Gmail.
        </p>
      </div>

      <form className="space-y-4" onSubmit={xuLyGuiEmail} noValidate>
        <Input
          label="Địa chỉ email"
          type="email"
          placeholder="ban@example.com"
          autoComplete="email"
          required
          value={email}
          onChange={function (e) {
            setEmail(e.target.value);
          }}
          leftIcon={<Mail size={18} />}
        />
        <Button type="submit" fullWidth size="lg" loading={dangGuiYeuCau}>
          Gửi mã OTP về Email
        </Button>
      </form>

      <Link
        href="/login"
        className="mt-6 inline-flex w-full min-h-10 items-center justify-center gap-2 rounded-xl text-sm font-medium text-slate-600 transition-colors hover:text-primary"
      >
        <ArrowLeft size={16} aria-hidden="true" />
        <span>Quay lại đăng nhập</span>
      </Link>
    </div>
  );
}
"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole, Mail } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  chuyenDoiDuLieuNguoiDung,
  useAuthStore,
} from "@/features/auth/store/auth-store";
import {
  goiApiDangNhap,
  goiApiDangNhapGoogle,
} from "@/features/auth/services/auth.service";
import {
  docVaXoaSanPhamChoDangNhap,
  useCartStore,
} from "@/features/cart/store/cart-store";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";

const loginSchema = z.object({
  email: z
    .string()
    .trim()
    .min(1, "Vui lòng nhập địa chỉ Email.")
    .email("Định dạng Email không hợp lệ."),
  matKhau: z.string().min(6, "Mật khẩu phải có ít nhất 6 ký tự."),
});

type LoginValues = z.infer<typeof loginSchema>;

export default function LoginPage() {
  const router = useRouter();
  const loginStore = useAuthStore(function (state) {
    return state.login;
  });

  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [dangXuLyGoogle, setDangXuLyGoogle] = useState<boolean>(false);

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginValues>({
    resolver: zodResolver(loginSchema),
  });

  // Hoàn tất sau đăng nhập: tải giỏ hàng DB, thêm sản phẩm chờ (nếu có) và quay lại trang trước đó
  async function hoanTatSauDangNhap(vaiTro: string, thongBao: string) {
    const cartState = useCartStore.getState();
    await cartState.fetchServerCart();

    const pendingAction = docVaXoaSanPhamChoDangNhap();
    if (pendingAction !== null) {
      cartState.addItem(pendingAction.item);
      toast.success(
        `Đăng nhập thành công! Đã thêm "${pendingAction.item.tenSanPham}" vào giỏ hàng.`
      );
      router.push(pendingAction.returnUrl || "/");
      return;
    }

    toast.success(thongBao);

    let redirectParam: string | null = null;
    if (typeof window !== "undefined") {
      const params = new URLSearchParams(window.location.search);
      redirectParam = params.get("redirect");
    }

    if (redirectParam && redirectParam.startsWith("/")) {
      router.push(redirectParam);
      return;
    }

    if (vaiTro === "KHACH_HANG") {
      router.push("/");
    } else {
      router.push("/admin/dashboard");
    }
  }

  // Xử lý đăng nhập bằng Email và Mật khẩu
  async function onSubmit(values: LoginValues) {
    try {
      // Bước 1: Gọi API đăng nhập tới Backend
      const ketQua = await goiApiDangNhap({
        email: values.email,
        matKhau: values.matKhau,
      });

      // Bước 2: Chuyển đổi dữ liệu và lưu vào Zustand Store + localStorage
      const thongTinUser = chuyenDoiDuLieuNguoiDung(ketQua.nguoiDung);
      loginStore(thongTinUser, ketQua.accessToken);

      // Bước 3: Xử lý giỏ hàng chờ & điều hướng
      await hoanTatSauDangNhap(thongTinUser.vaiTro, ketQua.thongBao);
    } catch (error: unknown) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    }
  }

  // Xử lý khi người dùng chọn tài khoản Google thành công
  async function xuLyDangNhapGoogleThanhCong(
    credentialResponse: CredentialResponse
  ) {
    const idTokenTuGoogle: string | undefined = credentialResponse.credential;

    if (idTokenTuGoogle === undefined || idTokenTuGoogle === "") {
      toast.error("Không nhận được mã xác thực (idToken) từ Google.");
      return;
    }

    setDangXuLyGoogle(true);
    try {
      // Bước 1: Gửi idToken lên Backend để xác thực và lấy JWT của hệ thống
      const ketQua = await goiApiDangNhapGoogle(idTokenTuGoogle);

      // Bước 2: Lưu thông tin người dùng và token vào Store
      const thongTinUser = chuyenDoiDuLieuNguoiDung(ketQua.nguoiDung);
      loginStore(thongTinUser, ketQua.accessToken);

      // Bước 3: Xử lý giỏ hàng chờ & điều hướng
      await hoanTatSauDangNhap(thongTinUser.vaiTro, ketQua.thongBao);
    } catch (error: unknown) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangXuLyGoogle(false);
    }
  }

  function xuLyDangNhapGoogleThatBai() {
    toast.error("Đăng nhập bằng Google thất bại hoặc đã bị hủy.");
  }

  function doiTrangThaiHienMatKhau() {
    if (showPassword === true) {
      setShowPassword(false);
    } else {
      setShowPassword(true);
    }
  }

  return (
    <div>
      <div className="mb-6 text-center">
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          Chào mừng bạn trở lại
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Đăng nhập để theo dõi đơn hàng và tận hưởng ưu đãi thể thao.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="Địa chỉ Email"
          type="email"
          placeholder="ban@example.com"
          autoComplete="email"
          required
          leftIcon={<Mail size={18} />}
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label="Mật khẩu"
          type={showPassword === true ? "text" : "password"}
          placeholder="Nhập mật khẩu của bạn"
          autoComplete="current-password"
          required
          leftIcon={<LockKeyhole size={18} />}
          rightIcon={
            <button
              type="button"
              onClick={doiTrangThaiHienMatKhau}
              className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800 transition-colors"
              aria-label={showPassword === true ? "Ẩn mật khẩu" : "Hiện mật khẩu"}
            >
              {showPassword === true ? <EyeOff size={17} /> : <Eye size={17} />}
            </button>
          }
          error={errors.matKhau?.message}
          {...register("matKhau")}
        />

        <div className="flex items-center justify-end">
          <Link
            href="/forgot-password"
            className="text-sm font-medium text-primary hover:text-primary-dark"
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting || dangXuLyGoogle}
        >
          Đăng nhập
        </Button>
      </form>

      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium text-slate-500">
          hoặc tiếp tục với
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={xuLyDangNhapGoogleThanhCong}
          onError={xuLyDangNhapGoogleThatBai}
          text="signin_with"
          shape="rectangular"
          size="large"
          width="360"
        />
      </div>

      <p className="mt-6 text-center text-sm text-slate-600">
        Chưa có tài khoản?{" "}
        <Link
          href="/register"
          className="font-semibold text-primary hover:text-primary-dark"
        >
          Đăng ký ngay
        </Link>
      </p>
    </div>
  );
}
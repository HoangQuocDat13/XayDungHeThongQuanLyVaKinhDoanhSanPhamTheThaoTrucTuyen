"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { zodResolver } from "@hookform/resolvers/zod";
import { Eye, EyeOff, LockKeyhole, Mail, Phone, UserRound } from "lucide-react";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { toast } from "react-toastify";
import { z } from "zod";
import { GoogleLogin, type CredentialResponse } from "@react-oauth/google";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import {
  chuyenDoiDuLieuNguoiDung,
  useAuthStore,
} from "@/features/auth/store/auth-store";
import {
  goiApiDangKy,
  goiApiDangNhapGoogle,
} from "@/features/auth/services/auth.service";
import {
  docVaXoaSanPhamChoDangNhap,
  useCartStore,
} from "@/features/cart/store/cart-store";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";

const registerSchema = z
  .object({
    hoTen: z
      .string()
      .trim()
      .min(2, "Họ tên phải có ít nhất 2 ký tự.")
      .max(100, "Họ tên không được vượt quá 100 ký tự."),
    email: z.string().trim().email("Định dạng Email không hợp lệ."),
    soDienThoai: z
      .string()
      .trim()
      .optional()
      .refine(
        function (val) {
          if (val === undefined || val === "") {
            return true;
          }
          return /^(0|\+84)[0-9]{9}$/.test(val);
        },
        {
          message: "Số điện thoại không đúng định dạng Việt Nam (10 chữ số).",
        }
      ),
    matKhau: z
      .string()
      .min(6, "Mật khẩu phải có ít nhất 6 ký tự.")
      .max(50, "Mật khẩu không được vượt quá 50 ký tự."),
    xacNhanMatKhau: z.string().min(1, "Vui lòng nhập lại mật khẩu xác nhận."),
    dongYDieuKhoan: z.boolean().refine(
      function (val) {
        return val === true;
      },
      {
        message: "Vui lòng đồng ý với điều khoản sử dụng để tiếp tục.",
      }
    ),
  })
  .refine(
    function (values) {
      return values.matKhau === values.xacNhanMatKhau;
    },
    {
      path: ["xacNhanMatKhau"],
      message: "Mật khẩu xác nhận chưa trùng khớp.",
    }
  );

type RegisterValues = z.infer<typeof registerSchema>;

export default function RegisterPage() {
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
  } = useForm<RegisterValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      dongYDieuKhoan: false,
    },
  });

  // Hoàn tất sau đăng ký: tải giỏ hàng DB, thêm sản phẩm chờ (nếu có) và quay lại trang trước đó
  async function hoanTatSauDangKy(thongBao: string) {
    const cartState = useCartStore.getState();
    await cartState.fetchServerCart();

    const pendingAction = docVaXoaSanPhamChoDangNhap();
    if (pendingAction !== null) {
      cartState.addItem(pendingAction.item);
      toast.success(
        `Đăng ký thành công! Đã thêm "${pendingAction.item.tenSanPham}" vào giỏ hàng.`
      );
      router.push(pendingAction.returnUrl || "/");
      return;
    }

    toast.success(thongBao);
    router.push("/");
  }

  // Xử lý khi bấm nút Đăng ký tài khoản
  async function onSubmit(values: RegisterValues) {
    try {
      // Bước 1: Gọi API đăng ký tới Backend
      const ketQua = await goiApiDangKy({
        hoTen: values.hoTen,
        email: values.email,
        matKhau: values.matKhau,
        soDienThoai: values.soDienThoai,
      });

      // Bước 2: Lưu thông tin người dùng và accessToken vào Store (tự động đăng nhập sau khi đăng ký)
      const thongTinUser = chuyenDoiDuLieuNguoiDung(ketQua.nguoiDung);
      loginStore(thongTinUser, ketQua.accessToken);

      // Bước 3: Thêm sản phẩm chờ (nếu có) và điều hướng
      await hoanTatSauDangKy(ketQua.thongBao);
    } catch (error: unknown) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    }
  }

  // Xử lý khi người dùng Đăng ký nhanh bằng Google
  async function xuLyDangKyGoogleThanhCong(
    credentialResponse: CredentialResponse
  ) {
    const idTokenTuGoogle: string | undefined = credentialResponse.credential;

    if (idTokenTuGoogle === undefined || idTokenTuGoogle === "") {
      toast.error("Không nhận được mã xác thực (idToken) từ Google.");
      return;
    }

    setDangXuLyGoogle(true);
    try {
      const ketQua = await goiApiDangNhapGoogle(idTokenTuGoogle);
      const thongTinUser = chuyenDoiDuLieuNguoiDung(ketQua.nguoiDung);
      loginStore(thongTinUser, ketQua.accessToken);

      await hoanTatSauDangKy(ketQua.thongBao);
    } catch (error: unknown) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangXuLyGoogle(false);
    }
  }

  function xuLyDangKyGoogleThatBai() {
    toast.error("Đăng ký bằng Google thất bại hoặc đã bị hủy.");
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
          Tạo tài khoản mới
        </h1>
        <p className="mt-2 text-sm text-slate-600">
          Tham gia SportZone để lưu địa chỉ nhận hàng và theo dõi đơn mua dễ dàng.
        </p>
      </div>

      <form className="space-y-4" onSubmit={handleSubmit(onSubmit)} noValidate>
        <Input
          label="Họ và tên"
          placeholder="Nguyễn Văn An"
          autoComplete="name"
          required
          leftIcon={<UserRound size={18} />}
          error={errors.hoTen?.message}
          {...register("hoTen")}
        />
        <Input
          label="Địa chỉ email"
          type="email"
          placeholder="ban@example.com"
          autoComplete="email"
          required
          leftIcon={<Mail size={18} />}
          error={errors.email?.message}
          {...register("email")}
        />
        <Input
          label="Số điện thoại (không bắt buộc)"
          type="tel"
          placeholder="0912345678"
          autoComplete="tel"
          leftIcon={<Phone size={18} />}
          error={errors.soDienThoai?.message}
          {...register("soDienThoai")}
        />
        <Input
          label="Mật khẩu"
          type={showPassword === true ? "text" : "password"}
          placeholder="Tối thiểu 6 ký tự"
          autoComplete="new-password"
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
        <Input
          label="Xác nhận mật khẩu"
          type={showPassword === true ? "text" : "password"}
          placeholder="Nhập lại mật khẩu phía trên"
          autoComplete="new-password"
          required
          leftIcon={<LockKeyhole size={18} />}
          error={errors.xacNhanMatKhau?.message}
          {...register("xacNhanMatKhau")}
        />

        <Checkbox
          label="Tôi đồng ý với điều khoản dịch vụ và chính sách bảo mật của SportZone."
          error={errors.dongYDieuKhoan?.message}
          {...register("dongYDieuKhoan")}
        />

        <Button
          type="submit"
          fullWidth
          size="lg"
          loading={isSubmitting || dangXuLyGoogle}
        >
          Đăng ký tài khoản
        </Button>
      </form>

      <div className="my-6 flex items-center gap-4">
        <div className="h-px flex-1 bg-slate-200" />
        <span className="text-xs font-medium text-slate-500">
          hoặc đăng ký nhanh với
        </span>
        <div className="h-px flex-1 bg-slate-200" />
      </div>

      <div className="flex justify-center">
        <GoogleLogin
          onSuccess={xuLyDangKyGoogleThanhCong}
          onError={xuLyDangKyGoogleThatBai}
          text="signup_with"
          shape="rectangular"
          size="large"
          width="360"
        />
      </div>

      <p className="mt-6 text-center text-sm text-slate-600">
        Đã có tài khoản?{" "}
        <Link
          href="/login"
          className="font-semibold text-primary hover:text-primary-dark"
        >
          Đăng nhập
        </Link>
      </p>
    </div>
  );
}
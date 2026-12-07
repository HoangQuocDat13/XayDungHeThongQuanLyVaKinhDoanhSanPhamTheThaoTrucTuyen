"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import { toast } from "react-toastify";
import { AdminHeader } from "@/components/layouts/admin-header";
import { AdminSidebar } from "@/components/layouts/admin-sidebar";
import {
  kiemTraTokenDaHetHan,
  useAuthStore,
} from "@/features/auth/store/auth-store";

const pageTitles: Record<string, string> = {
  "/admin/dashboard": "Bảng điều khiển",
  "/admin/statistics": "Thống kê doanh thu & kinh doanh",
  "/admin/products": "Quản lý sản phẩm & biến thể",
  "/admin/brands": "Quản lý thương hiệu",
  "/admin/sports": "Quản lý môn thể thao",
  "/admin/promotions": "Quản lý khuyến mãi",
  "/admin/orders": "Quản lý đơn hàng",
  "/admin/payments": "Quản lý thanh toán",
  "/admin/returns": "Quản lý yêu cầu đổi / trả",
  "/admin/reviews": "Quản lý đánh giá sản phẩm",
  "/admin/news": "Quản lý tin tức",
  "/admin/users": "Quản lý tài khoản & người dùng",
};

export default function AdminLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, accessToken, isAuthenticated, logout } = useAuthStore();

  const [collapsed, setCollapsed] = useState(false);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [daKiemTraQuyen, setDaKiemTraQuyen] = useState(false);

  const title = pageTitles[pathname] ?? "Khu vực quản trị";

  useEffect(() => {
    if (!isAuthenticated || !user || kiemTraTokenDaHetHan(accessToken)) {
      logout();
      router.replace("/login");
      return;
    }

    if (user.vaiTro === "KHACH_HANG") {
      toast.error("Bạn không có quyền truy cập khu vực quản trị.");
      router.replace("/");
      return;
    }

    if (
      pathname.startsWith("/admin/users") &&
      user.vaiTro !== "QUAN_TRI_VIEN"
    ) {
      toast.warning(
        "Chỉ Quản trị viên mới có quyền quản lý tài khoản & phân quyền."
      );
      router.replace("/admin/dashboard");
      return;
    }

    setDaKiemTraQuyen(true);
  }, [isAuthenticated, user, accessToken, pathname, router, logout]);

  if (
    !daKiemTraQuyen ||
    !isAuthenticated ||
    !user ||
    user.vaiTro === "KHACH_HANG" ||
    (pathname.startsWith("/admin/users") && user.vaiTro !== "QUAN_TRI_VIEN")
  ) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-slate-50 text-sm text-slate-600">
        Đang kiểm tra quyền truy cập quản trị...
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 lg:flex">
      <a
        href="#admin-main-content"
        className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:rounded-xl focus:bg-primary focus:px-4 focus:py-2 focus:text-sm focus:font-semibold focus:text-white focus:shadow-lg"
      >
        Chuyển đến nội dung quản trị
      </a>
      <AdminSidebar
        collapsed={collapsed}
        onToggle={() => setCollapsed((value) => !value)}
        mobileOpen={mobileOpen}
        onMobileClose={() => setMobileOpen(false)}
      />
      <div className="min-w-0 flex-1 flex flex-col">
        <AdminHeader
          title={title}
          breadcrumbs={[
            { label: "Quản trị", href: "/admin/dashboard" },
            { label: title },
          ]}
          onMobileMenuOpen={() => setMobileOpen(true)}
        />
        <main
          id="admin-main-content"
          className="mx-auto w-full max-w-[1600px] flex-1 px-4 py-6 sm:px-6 sm:py-8 lg:px-8"
        >
          {children}
        </main>
      </div>
    </div>
  );
}

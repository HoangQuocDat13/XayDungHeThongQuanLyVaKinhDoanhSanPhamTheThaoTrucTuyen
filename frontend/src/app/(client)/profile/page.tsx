"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  ArrowRight,
  MapPin,
  Package,
  RefreshCw,
  ShieldCheck,
  Star,
  UserRound,
} from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { layDanhGiaCuaKhachApi } from "@/features/review/services/reviews.service";
import { ProfileAddressesTab } from "@/features/user/components/profile-addresses-tab";
import { ProfileInfoTab } from "@/features/user/components/profile-info-tab";
import { ProfileReviewsTab } from "@/features/user/components/profile-reviews-tab";
import { ProfileSecurityTab } from "@/features/user/components/profile-security-tab";
import {
  layHoSoCaNhanApi,
  type DuLieuHoSoBackend,
} from "@/features/user/services/users.service";
import { cn, getVaiTroLabel } from "@/lib/utils";
import type { DanhGia } from "@/types";

type ProfileTab = "profile" | "addresses" | "reviews" | "security";

const TABS: { id: ProfileTab; label: string; icon: typeof UserRound }[] = [
  { id: "profile", label: "Thông tin cá nhân", icon: UserRound },
  { id: "addresses", label: "Sổ địa chỉ", icon: MapPin },
  { id: "reviews", label: "Đánh giá sản phẩm", icon: Star },
  { id: "security", label: "Tài khoản & Bảo mật", icon: ShieldCheck },
];

export default function ProfilePage() {
  const user = useAuthStore((state) => state.user);
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const updateProfile = useAuthStore((state) => state.updateProfile);
  const updateAddresses = useAuthStore((state) => state.updateAddresses);

  const [activeTab, setActiveTab] = useState<ProfileTab>("profile");
  const [myReviews, setMyReviews] = useState<DanhGia[]>([]);

  function dongBoDuLieuVaoStore(duLieuTuServer: DuLieuHoSoBackend) {
    const hoSo = duLieuTuServer.nguoiDung;
    updateProfile({
      hoTen: hoSo.hoTen,
      anhDaiDien: hoSo.anhDaiDien ?? null,
      vaiTro: duLieuTuServer.vaiTro,
      phuongThuc: duLieuTuServer.phuongThuc,
      nguoiDung: hoSo,
    });
  }

  useEffect(() => {
    if (!isAuthenticated) return;

    async function taiHoSoTuServer() {
      try {
        const [duLieuServer, dsDanhGia] = await Promise.all([
          layHoSoCaNhanApi(),
          layDanhGiaCuaKhachApi(),
        ]);
        dongBoDuLieuVaoStore(duLieuServer);
        setMyReviews(dsDanhGia);
      } catch {
        // Giữ dữ liệu hiện tại trong Store nếu mạng gián đoạn
      }
    }

    taiHoSoTuServer();
  }, [isAuthenticated]);

  if (!user) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-12 sm:px-6 lg:py-16">
        <EmptyState
          icon={UserRound}
          title="Đăng nhập để quản lý hồ sơ của bạn"
          description="Lưu thông tin cá nhân, chiều cao/cân nặng gợi ý kích cỡ, sổ địa chỉ nhận hàng và theo dõi đơn mua thuận tiện."
          action={
            <Link
              href="/login"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              <span>Đi đến trang đăng nhập</span>
              <ArrowRight size={16} aria-hidden="true" />
            </Link>
          }
        />
      </section>
    );
  }

  const addresses = user.nguoiDung?.diaChi ?? [];

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb items={[{ label: "Hồ sơ tài khoản" }]} className="mb-4" />
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Không gian cá nhân
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Hồ sơ &amp; Sổ địa chỉ
      </h1>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        {/* Sidebar Nav */}
        <aside className="lg:col-span-3 h-fit rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
          <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
            <Avatar src={user.anhDaiDien} name={user.hoTen} size="md" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-bold text-slate-900">
                {user.hoTen}
              </p>
              <p className="truncate text-xs text-slate-600">{user.email}</p>
              <Badge size="sm" variant="primary" className="mt-1.5">
                {getVaiTroLabel(user.vaiTro)}
              </Badge>
            </div>
          </div>

          <nav
            className="mt-4 space-y-1"
            aria-label="Điều hướng hồ sơ người dùng"
          >
            {TABS.map((tabItem) => {
              const Icon = tabItem.icon;
              const isSelected = activeTab === tabItem.id;

              return (
                <button
                  key={tabItem.id}
                  type="button"
                  onClick={() => setActiveTab(tabItem.id)}
                  aria-current={isSelected ? "page" : undefined}
                  className={cn(
                    "flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-left text-sm font-medium transition-colors",
                    isSelected
                      ? "bg-primary-50 text-primary font-semibold"
                      : "text-slate-700 hover:bg-slate-50 hover:text-slate-900"
                  )}
                >
                  <Icon size={17} className="shrink-0" aria-hidden="true" />
                  <span>{tabItem.label}</span>
                </button>
              );
            })}

            <div className="my-2 border-t border-slate-100 pt-2">
              <Link
                href="/orders"
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary transition-colors"
              >
                <Package size={17} className="shrink-0" aria-hidden="true" />
                <span>Đơn hàng của tôi</span>
              </Link>
              <Link
                href="/returns"
                className="flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-primary transition-colors"
              >
                <RefreshCw size={17} className="shrink-0" aria-hidden="true" />
                <span>Yêu cầu đổi / trả</span>
              </Link>
            </div>
          </nav>
        </aside>

        {/* Tab Content */}
        <div className="lg:col-span-9 rounded-2xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
          {activeTab === "profile" && (
            <ProfileInfoTab
              user={user}
              onSyncProfile={dongBoDuLieuVaoStore}
            />
          )}

          {activeTab === "addresses" && (
            <ProfileAddressesTab
              user={user}
              addresses={addresses}
              onAddressesChange={updateAddresses}
            />
          )}

          {activeTab === "reviews" && (
            <ProfileReviewsTab reviews={myReviews} />
          )}

          {activeTab === "security" && <ProfileSecurityTab user={user} />}
        </div>
      </div>
    </section>
  );
}
"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  ArrowRight,
  Minus,
  Plus,
  ShoppingBag,
  Tag,
  Trash2,
  Truck,
  X,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuthStore } from "@/features/auth/store/auth-store";
import {
  isCartItemPurchasable,
  useCartStore,
} from "@/features/cart/store/cart-store";
import { kiemTraMaGiamGiaApi } from "@/features/promotions/services/promotions.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { cn, formatVND, isConfiguredImageHost } from "@/lib/utils";

export default function CartPage() {
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const items = useCartStore((state) => state.items);
  const selectedIds = useCartStore((state) => state.selectedIds);
  const couponCode = useCartStore((state) => state.couponCode);
  const setCouponCode = useCartStore((state) => state.setCouponCode);
  const removeItem = useCartStore((state) => state.removeItem);
  const updateQuantity = useCartStore((state) => state.updateQuantity);
  const toggleSelectItem = useCartStore((state) => state.toggleSelectItem);
  const toggleSelectAll = useCartStore((state) => state.toggleSelectAll);
  const clearCart = useCartStore((state) => state.clearCart);
  const fetchServerCart = useCartStore((state) => state.fetchServerCart);

  useEffect(() => {
    if (isAuthenticated) {
      fetchServerCart();
    }
  }, [isAuthenticated, fetchServerCart]);

  const [couponInput, setCouponInput] = useState(couponCode ?? "");
  const [discount, setDiscount] = useState<number>(0);
  const [dangKiemTraMa, setDangKiemTraMa] = useState<boolean>(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);

  const purchasableItems = useMemo(
    () => items.filter(isCartItemPurchasable),
    [items]
  );

  const selectedItems = useMemo(
    () =>
      purchasableItems.filter((item) => selectedIds.includes(item.bienTheId)),
    [purchasableItems, selectedIds]
  );

  const allPurchasableSelected =
    purchasableItems.length > 0 &&
    purchasableItems.every((item) => selectedIds.includes(item.bienTheId));

  const soSanPhamHetHang = useMemo(
    () => items.filter((i) => i.soLuongTon <= 0).length,
    [items]
  );

  const subtotal = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.gia * item.soLuong, 0),
    [selectedItems]
  );
  const tongSoLuongDaChon = useMemo(
    () => selectedItems.reduce((sum, item) => sum + item.soLuong, 0),
    [selectedItems]
  );
  const total = Math.max(0, subtotal - discount);

  useEffect(() => {
    setCouponInput(couponCode ?? "");
    if (!couponCode || subtotal <= 0 || selectedItems.length === 0) {
      setDiscount(0);
      return;
    }

    let daHuy = false;
    async function dongBoMaGiamGia() {
      try {
        const ketQua = await kiemTraMaGiamGiaApi(
          couponCode!,
          subtotal,
          selectedItems.map((i) => ({
            sanPhamId: i.sanPhamId,
            gia: i.gia,
            soLuong: i.soLuong,
          }))
        );
        if (!daHuy) {
          setDiscount(ketQua.soTienGiam);
        }
      } catch {
        if (!daHuy) {
          setCouponCode(null);
          setDiscount(0);
        }
      }
    }
    dongBoMaGiamGia();
    return () => {
      daHuy = true;
    };
  }, [couponCode, subtotal, selectedItems, setCouponCode]);

  const handleApplyCoupon = async (e: React.FormEvent) => {
    e.preventDefault();
    if (selectedItems.length === 0) {
      toast.warning("Vui lòng chọn ít nhất 1 sản phẩm trước khi áp dụng mã.");
      return;
    }
    const normalized = couponInput.trim().toUpperCase();
    if (!normalized) {
      toast.error("Vui lòng nhập mã giảm giá.");
      return;
    }

    setDangKiemTraMa(true);
    try {
      const ketQua = await kiemTraMaGiamGiaApi(
        normalized,
        subtotal,
        selectedItems.map((i) => ({
          sanPhamId: i.sanPhamId,
          gia: i.gia,
          soLuong: i.soLuong,
        }))
      );
      setCouponCode(ketQua.maGiamGia);
      setDiscount(ketQua.soTienGiam);
      toast.success(
        `${ketQua.thongBao}: giảm ${formatVND(ketQua.soTienGiam)}.`
      );
    } catch (error: unknown) {
      setCouponCode(null);
      setDiscount(0);
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangKiemTraMa(false);
    }
  };

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb items={[{ label: "Giỏ hàng" }]} className="mb-4" />
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Mua sắm trực tuyến
          </p>
          <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Giỏ hàng của bạn
          </h1>
        </div>
        {items.length > 0 && (
          <Button
            variant="ghost"
            size="sm"
            leftIcon={<Trash2 size={15} />}
            onClick={() => setConfirmClearOpen(true)}
            className="text-danger hover:bg-danger-light/50 hover:text-danger"
          >
            Làm trống giỏ hàng
          </Button>
        )}
      </div>

      {items.length === 0 ? (
        <div className="mt-8">
          <EmptyState
            icon={ShoppingBag}
            title="Giỏ hàng hiện đang trống"
            description="Hãy dạo quanh danh mục môn thể thao và chọn những sản phẩm ưng ý cho buổi tập sắp tới."
            action={
              <Link
                href="/products"
                className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
              >
                <span>Khám phá sản phẩm</span>
                <ArrowRight size={17} aria-hidden="true" />
              </Link>
            }
          />
        </div>
      ) : (
        <div className="mt-8 grid gap-8 lg:grid-cols-12">
          {/* Items Column */}
          <div className="lg:col-span-8 space-y-4">
            {/* Shipping policy banner */}
            <div className="flex items-center gap-3 rounded-2xl border border-teal-200/80 bg-primary-50/70 p-4 text-sm text-slate-800">
              <Truck size={20} className="shrink-0 text-primary" aria-hidden="true" />
              <div className="flex-1 min-w-0">
                <p>
                  Phí vận chuyển sẽ được tính tự động theo địa chỉ nhận hàng ở bước Thanh toán. Bạn có thể tích chọn riêng từng sản phẩm muốn đặt mua.
                </p>
              </div>
            </div>

            {soSanPhamHetHang > 0 && (
              <div className="flex items-start gap-3 rounded-2xl border border-red-200 bg-red-50/70 p-4 text-sm text-red-900">
                <AlertTriangle
                  size={18}
                  className="mt-0.5 shrink-0 text-danger"
                  aria-hidden="true"
                />
                <p>
                  Có <strong>{soSanPhamHetHang} sản phẩm</strong> trong giỏ hiện đã hết hàng nên không thể chọn thanh toán. Bạn có thể giữ lại theo dõi hoặc xóa khỏi giỏ.
                </p>
              </div>
            )}

            {/* Select All bar */}
            <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200/80 bg-white px-4 py-3 sm:px-6 shadow-xs">
              <Checkbox
                checked={allPurchasableSelected}
                disabled={purchasableItems.length === 0}
                onChange={toggleSelectAll}
                label={`Chọn tất cả (${selectedItems.length}/${purchasableItems.length} sản phẩm khả dụng)`}
              />
              <span className="text-xs text-slate-500">
                Các sản phẩm không chọn sẽ vẫn được giữ lại trong giỏ hàng
              </span>
            </div>

            {items.map((item) => {
              const hetHang = item.soLuongTon <= 0;
              const vuotTonKho = !hetHang && item.soLuong > item.soLuongTon;
              const khaDung = !hetHang && !vuotTonKho;
              const isSelected =
                khaDung && selectedIds.includes(item.bienTheId);

              return (
                <article
                  key={item.bienTheId}
                  className={cn(
                    "flex flex-col sm:flex-row gap-4 rounded-2xl border p-4 sm:p-6 shadow-xs transition",
                    hetHang
                      ? "border-red-200/80 bg-slate-50/80 opacity-75"
                      : isSelected
                        ? "border-primary/60 bg-white ring-1 ring-primary/15"
                        : "border-slate-200/80 bg-white"
                  )}
                >
                  <div className="flex items-start gap-3 shrink-0">
                    <div className="pt-1">
                      <Checkbox
                        checked={isSelected}
                        disabled={!khaDung}
                        onChange={() => toggleSelectItem(item.bienTheId)}
                        aria-label={`Chọn thanh toán ${item.tenSanPham}`}
                      />
                    </div>
                    <Link
                      href={`/products/${item.sanPhamSlug}`}
                      className="relative h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100"
                    >
                      {item.anhUrl && (
                        <Image
                          src={item.anhUrl}
                          alt={item.tenSanPham}
                          fill
                          sizes="96px"
                          unoptimized={!isConfiguredImageHost(item.anhUrl)}
                          className={cn(
                            "object-cover",
                            hetHang && "grayscale"
                          )}
                        />
                      )}
                    </Link>
                  </div>

                  <div className="min-w-0 flex-1 flex flex-col justify-between gap-4">
                    <div className="flex items-start justify-between gap-4">
                      <div className="min-w-0">
                        <div className="flex flex-wrap items-center gap-2">
                          <Link
                            href={`/products/${item.sanPhamSlug}`}
                            className="line-clamp-2 text-base font-semibold text-slate-900 hover:text-primary transition-colors"
                          >
                            {item.tenSanPham}
                          </Link>
                          {hetHang && (
                            <Badge size="sm" variant="danger">
                              Hết hàng
                            </Badge>
                          )}
                          {vuotTonKho && (
                            <Badge size="sm" variant="warning">
                              Chỉ còn {item.soLuongTon} trong kho
                            </Badge>
                          )}
                        </div>
                        <p className="mt-1 text-xs text-slate-600">
                          Màu sắc:{" "}
                          <strong className="text-slate-800">
                            {item.mauSac}
                          </strong>{" "}
                          · Kích cỡ:{" "}
                          <strong className="text-slate-800">
                            {item.kichCo}
                          </strong>{" "}
                          · Tồn kho: {item.soLuongTon}
                        </p>

                        {hetHang && (
                          <p className="mt-1.5 text-xs font-medium text-danger">
                            Sản phẩm này hiện đã hết hàng, không thể chọn thanh toán.
                          </p>
                        )}
                        {vuotTonKho && (
                          <div className="mt-2 flex flex-wrap items-center gap-2">
                            <span className="text-xs font-medium text-amber-800">
                              Số lượng trong giỏ ({item.soLuong}) vượt quá tồn kho hiện tại ({item.soLuongTon}).
                            </span>
                            <Button
                              type="button"
                              size="xs"
                              variant="outline"
                              onClick={() => {
                                updateQuantity(item.bienTheId, item.soLuongTon);
                                toast.info(
                                  `Đã điều chỉnh số lượng "${item.tenSanPham}" về ${item.soLuongTon}.`
                                );
                              }}
                            >
                              Điều chỉnh về {item.soLuongTon}
                            </Button>
                          </div>
                        )}
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          removeItem(item.bienTheId);
                          toast.info(
                            `Đã xóa "${item.tenSanPham}" khỏi giỏ hàng.`
                          );
                        }}
                        className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl text-slate-500 transition hover:bg-red-50 hover:text-danger"
                        aria-label={`Xóa ${item.tenSanPham} khỏi giỏ hàng`}
                      >
                        <Trash2 size={18} />
                      </button>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100">
                      <div>
                        <p className="text-xs text-slate-500">
                          Đơn giá: {formatVND(item.gia)}
                        </p>
                        <p className="text-base font-bold text-slate-900">
                          {formatVND(item.gia * item.soLuong)}
                        </p>
                      </div>

                      <div
                        className="inline-flex min-h-10 items-center rounded-xl border border-slate-200 bg-white"
                        role="group"
                        aria-label={`Số lượng của ${item.tenSanPham}`}
                      >
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(item.bienTheId, item.soLuong - 1)
                          }
                          disabled={hetHang || item.soLuong <= 1}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-l-xl text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label="Giảm số lượng"
                        >
                          <Minus size={15} />
                        </button>
                        <span
                          className="min-w-8 px-2 text-center text-sm font-semibold text-slate-900"
                          aria-live="polite"
                        >
                          {item.soLuong}
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            updateQuantity(
                              item.bienTheId,
                              Math.min(item.soLuongTon, item.soLuong + 1)
                            )
                          }
                          disabled={hetHang || item.soLuong >= item.soLuongTon}
                          className="inline-flex h-10 w-10 items-center justify-center rounded-r-xl text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                          aria-label="Tăng số lượng"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}

            <p className="text-xs text-slate-500">
              {isAuthenticated
                ? "Giỏ hàng đang được đồng bộ trực tiếp với tài khoản của bạn trên hệ thống."
                : "Giỏ hàng đang lưu tạm trên trình duyệt và sẽ tự động đồng bộ vào tài khoản khi bạn đăng nhập."}
            </p>
          </div>

          {/* Order Summary */}
          <aside className="lg:col-span-4 h-fit rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs lg:sticky lg:top-24">
            <h2 className="text-lg font-bold text-slate-900">
              Tóm tắt đơn hàng
            </h2>
            <p className="mt-1 text-xs text-slate-600">
              Đã chọn{" "}
              <strong className="text-slate-900">
                {selectedItems.length} mặt hàng ({tongSoLuongDaChon} sản phẩm)
              </strong>
            </p>

            <form
              className="mt-4 flex flex-wrap sm:flex-nowrap gap-2"
              onSubmit={handleApplyCoupon}
            >
              <label htmlFor="cart-coupon" className="sr-only">
                Nhập mã giảm giá
              </label>
              <input
                id="cart-coupon"
                value={couponInput}
                onChange={(e) => setCouponInput(e.target.value)}
                placeholder="Nhập mã khuyến mãi..."
                className="min-h-11 min-w-0 flex-1 rounded-xl border border-slate-200 px-4 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-primary/25 focus:border-primary"
              />
              <Button
                type="submit"
                variant="outline"
                size="md"
                loading={dangKiemTraMa}
                disabled={selectedItems.length === 0}
              >
                Áp dụng
              </Button>
            </form>

            {couponCode && selectedItems.length > 0 ? (
              <div className="mt-3 flex items-center justify-between gap-2 rounded-xl bg-teal-50 px-3 py-2 text-xs font-medium text-primary-dark">
                <span className="inline-flex items-center gap-1.5">
                  <Tag size={14} aria-hidden="true" />
                  Đã áp dụng mã <strong>{couponCode}</strong>
                </span>
                <button
                  type="button"
                  onClick={() => {
                    setCouponCode(null);
                    setCouponInput("");
                    setDiscount(0);
                  }}
                  aria-label="Gỡ mã giảm giá"
                  className="inline-flex h-6 w-6 items-center justify-center rounded-md hover:bg-teal-100"
                >
                  <X size={14} />
                </button>
              </div>
            ) : (
              <p className="mt-2 text-xs text-slate-600">
                Nhập mã khuyến mãi đang hiệu lực của cửa hàng để nhận ưu đãi.
              </p>
            )}

            <div className="mt-6 space-y-3 border-t border-slate-100 pt-4 text-sm">
              {/* <div className="flex justify-between gap-4 text-slate-600">
                <span>Tiền hàng tạm tính</span>
                <span className="font-medium text-slate-900">
                  {formatVND(subtotal)}
                </span>
              </div> */}
              {/* <div className="flex justify-between gap-4 text-slate-600">
                <span>Phí vận chuyển</span>
                <span className="text-xs font-medium text-slate-600">
                  Tính theo địa chỉ ở bước sau
                </span>
              </div> */}
              {discount > 0 && (
                <div className="flex justify-between gap-4 text-success font-medium">
                  <span>Giảm giá khuyến mãi</span>
                  <span>-{formatVND(discount)}</span>
                </div>
              )}
              <div className="flex justify-between gap-4 border-t border-slate-100 pt-4 text-base font-bold text-slate-900">
                <span>Tạm tính (chưa gồm ship)</span>
                <span className="text-primary text-lg">
                  {formatVND(total)}
                </span>
              </div>
            </div>

            {selectedItems.length > 0 ? (
              <Link
                href="/checkout"
                className="mt-6 flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-primary px-6 py-3 text-base font-semibold text-white transition hover:bg-primary-dark shadow-xs"
              >
                <span>Tiến hành thanh toán ({selectedItems.length})</span>
                <ArrowRight size={18} aria-hidden="true" />
              </Link>
            ) : (
              <Button
                type="button"
                fullWidth
                size="lg"
                disabled
                className="mt-6"
              >
                Chọn sản phẩm để thanh toán
              </Button>
            )}

            <Link
              href="/products"
              className="mt-3 flex min-h-10 w-full items-center justify-center rounded-xl text-sm font-medium text-slate-600 hover:bg-slate-50 hover:text-primary transition-colors"
            >
              Tiếp tục mua thêm sản phẩm
            </Link>
          </aside>
        </div>
      )}

      <ConfirmDialog
        open={confirmClearOpen}
        onClose={() => setConfirmClearOpen(false)}
        onConfirm={() => {
          clearCart();
          setConfirmClearOpen(false);
          toast.info("Đã làm trống giỏ hàng.");
        }}
        title="Làm trống giỏ hàng?"
        description="Tất cả sản phẩm trong giỏ hàng sẽ bị xóa. Bạn có chắc chắn muốn tiếp tục?"
        confirmLabel="Xóa tất cả"
      />
    </section>
  );
}

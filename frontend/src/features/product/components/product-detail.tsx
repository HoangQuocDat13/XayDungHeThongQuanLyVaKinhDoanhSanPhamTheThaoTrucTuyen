"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  Minus,
  PackageCheck,
  Plus,
  RefreshCw,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { StarRating } from "@/components/ui/star-rating";
import { ProductCard } from "@/features/product/components/product-card";
import { ProductReviewSection } from "@/features/review/components/product-review-section";
import { useAuthStore } from "@/features/auth/store/auth-store";
import {
  luuSanPhamChoDangNhap,
  useCartStore,
} from "@/features/cart/store/cart-store";
import {
  cn,
  formatVND,
  getLoaiSanPhamLabel,
  isConfiguredImageHost,
} from "@/lib/utils";
import type { DanhGia, SanPham } from "@/types";

const EMPTY_VARIANTS: NonNullable<SanPham["bienThe"]> = [];

export function ProductDetail({
  product,
  relatedProducts,
  reviews: initialReviews,
}: {
  product: SanPham;
  relatedProducts: SanPham[];
  reviews: DanhGia[];
}) {
  const router = useRouter();
  const isAuthenticated = useAuthStore((state) => state.isAuthenticated);
  const addItem = useCartStore((state) => state.addItem);

  const variants = product.bienThe ?? EMPTY_VARIANTS;
  const firstInStock =
    variants.find((variant) => variant.soLuongTon > 0) ?? variants[0];

  const [selectedColor, setSelectedColor] = useState(
    firstInStock?.mauSac ?? ""
  );
  const [selectedSize, setSelectedSize] = useState(
    firstInStock?.kichCo ?? ""
  );
  const [quantity, setQuantity] = useState(1);
  const [activeImage, setActiveImage] = useState<string>(
    product.anhDaiDien ??
      product.hinhAnh?.[0]?.duongDan ??
      firstInStock?.anhBienThe ??
      ""
  );
  const [reviews, setReviews] = useState<DanhGia[]>(initialReviews);

  const colors = useMemo(
    () => Array.from(new Set(variants.map((variant) => variant.mauSac))),
    [variants]
  );

  const sizes = useMemo(
    () =>
      Array.from(
        new Set(
          variants
            .filter((variant) => variant.mauSac === selectedColor)
            .map((variant) => variant.kichCo)
        )
      ),
    [selectedColor, variants]
  );

  const galleryImages = useMemo(() => {
    const subImages = (product.hinhAnh ?? []).map((ha) => ha.duongDan);
    const urls = [
      product.anhDaiDien,
      ...subImages,
      ...variants.map((v) => v.anhBienThe),
    ].filter((u): u is string => Boolean(u));
    return Array.from(new Set(urls));
  }, [product.anhDaiDien, product.hinhAnh, variants]);

  const selectedVariant = variants.find(
    (variant) =>
      variant.mauSac === selectedColor && variant.kichCo === selectedSize
  );
  const available = selectedVariant?.soLuongTon ?? 0;
  const originalPrice = selectedVariant?.gia ?? product.giaGoc ?? 0;
  const price =
    selectedVariant?.giaSauGiam ??
    (selectedVariant &&
    product.giaGoc &&
    product.giaHienThi !== undefined &&
    product.giaHienThi < product.giaGoc
      ? Math.max(
          0,
          Math.round(
            selectedVariant.gia * (product.giaHienThi / product.giaGoc)
          )
        )
      : selectedVariant?.gia ?? product.giaHienThi ?? 0);
  const isOnSale =
    originalPrice > 0 &&
    originalPrice > price &&
    (product.phanTramGiam ?? 0) > 0;

  const avgStars = useMemo(() => {
    if (reviews.length === 0) return product.soSaoTrungBinh ?? 0;
    const sum = reviews.reduce((acc, r) => acc + r.soSao, 0);
    return sum / reviews.length;
  }, [reviews, product.soSaoTrungBinh]);

  function handleColorChange(color: string) {
    setSelectedColor(color);
    const chosen =
      variants.find((v) => v.mauSac === color && v.soLuongTon > 0) ??
      variants.find((v) => v.mauSac === color);

    setSelectedSize(chosen?.kichCo ?? "");
    if (chosen?.anhBienThe) {
      setActiveImage(chosen.anhBienThe);
    }
    setQuantity(1);
  }

  function handleAddToCart(redirectToCart = false) {
    if (!selectedVariant || available < 1) {
      toast.error("Phiên bản này hiện đã hết hàng.");
      return;
    }

    const cartItem = {
      bienTheId: selectedVariant.id,
      sanPhamId: product.id,
      sanPhamSlug: product.duongDanNgan,
      tenSanPham: product.ten,
      mauSac: selectedVariant.mauSac,
      kichCo: selectedVariant.kichCo,
      gia: price,
      soLuong: quantity,
      anhUrl: selectedVariant.anhBienThe ?? product.anhDaiDien ?? "",
      soLuongTon: selectedVariant.soLuongTon,
    };

    const returnUrl = `/products/${product.duongDanNgan}`;

    // Nếu chưa đăng nhập: lưu tạm sản phẩm chờ và chuyển sang trang đăng nhập
    if (!isAuthenticated) {
      luuSanPhamChoDangNhap({
        item: cartItem,
        returnUrl,
      });
      toast.info("Vui lòng đăng nhập để thêm sản phẩm vào giỏ hàng.");
      router.push(`/login?redirect=${encodeURIComponent(returnUrl)}`);
      return;
    }

    addItem(cartItem);

    if (redirectToCart) {
      router.push("/cart");
    } else {
      toast.success(`Đã thêm ${quantity} "${product.ten}" vào giỏ hàng.`);
    }
  }

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
      <Breadcrumb
        className="mb-6"
        items={[
          { label: "Sản phẩm", href: "/products" },
          ...(product.monTheThao
            ? [
              {
                label: product.monTheThao.ten,
                href: `/sports/${product.monTheThao.duongDanNgan}`,
              },
            ]
            : []),
          { label: product.ten },
        ]}
      />

      <div className="grid gap-8 lg:grid-cols-12 lg:gap-12">
        {/* Image Gallery */}
        <div className="lg:col-span-6 space-y-4">
          <div className="relative aspect-square overflow-hidden rounded-3xl border border-slate-200/80 bg-white">
            {activeImage ? (
              <Image
                src={activeImage}
                alt={product.ten}
                fill
                priority
                sizes="(max-width: 1024px) 100vw, 50vw"
                unoptimized={!isConfiguredImageHost(activeImage)}
                className="object-cover"
              />
            ) : (
              <div className="flex h-full items-center justify-center p-6 text-slate-500">
                Chưa có hình ảnh
              </div>
            )}
            {isOnSale && (
              <Badge variant="danger" className="absolute left-4 top-4">
                Tiết kiệm {product.phanTramGiam}%
              </Badge>
            )}
          </div>

          {galleryImages.length > 1 && (
            <div className="grid grid-cols-4 gap-3 sm:grid-cols-6 sm:gap-3">
              {galleryImages.map((imgUrl, idx) => (
                <button
                  key={`${imgUrl}-${idx}`}
                  type="button"
                  onClick={() => setActiveImage(imgUrl)}
                  aria-label={`Xem ảnh sản phẩm ${idx + 1}`}
                  aria-pressed={activeImage === imgUrl}
                  className={cn(
                    "relative aspect-square overflow-hidden rounded-2xl border-2 bg-white transition-all",
                    activeImage === imgUrl
                      ? "border-primary ring-2 ring-primary/20"
                      : "border-slate-200 opacity-80 hover:opacity-100 hover:border-slate-300"
                  )}
                >
                  <Image
                    src={imgUrl}
                    alt={`${product.ten} - góc chụp ${idx + 1}`}
                    fill
                    sizes="120px"
                    unoptimized={!isConfiguredImageHost(imgUrl)}
                    className="object-cover"
                  />
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Product Info */}
        <div className="lg:col-span-6 flex flex-col">
          <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-8 shadow-xs">
            <div className="flex flex-wrap items-center gap-2">
              {product.thuongHieu?.ten && (
                <Badge variant="primary" size="sm">
                  {product.thuongHieu.ten}
                </Badge>
              )}
              {product.monTheThao?.ten && (
                <Badge variant="default" size="sm">
                  {product.monTheThao.ten}
                </Badge>
              )}
              <Badge variant="info" size="sm">
                {getLoaiSanPhamLabel(product.loaiSanPham)}
              </Badge>
            </div>

            <h1 className="mt-4 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              {product.ten}
            </h1>

            <div className="mt-3 flex flex-wrap items-center gap-3">
              <StarRating value={avgStars} size="md" />
              <span className="text-sm font-semibold text-slate-800">
                {avgStars.toFixed(1)}/5
              </span>
              <span className="text-sm text-slate-600">
                ({reviews.length} đánh giá)
              </span>
            </div>

            <div className="mt-6 flex flex-wrap items-baseline gap-3 rounded-2xl bg-slate-50 p-4">
              <p className="text-2xl font-bold text-primary sm:text-3xl">
                {formatVND(price)}
              </p>
              {isOnSale && originalPrice > price && (
                <p className="text-base text-slate-500 line-through">
                  {formatVND(originalPrice)}
                </p>
              )}
            </div>

            <p className="mt-6 whitespace-pre-line text-sm leading-relaxed text-slate-700">
              {product.moTa}
            </p>

            {/* Color selector */}
            {colors.length > 0 && (
              <fieldset className="mt-6">
                <legend className="text-sm font-semibold text-slate-900">
                  Màu sắc:{" "}
                  <span className="font-normal text-slate-600">
                    {selectedColor}
                  </span>
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {colors.map((color) => (
                    <button
                      key={color}
                      type="button"
                      onClick={() => handleColorChange(color)}
                      aria-pressed={selectedColor === color}
                      className={cn(
                        "min-h-10 rounded-xl border px-4 py-2 text-sm font-medium transition-all",
                        selectedColor === color
                          ? "border-primary bg-primary-50 text-primary ring-1 ring-primary/30"
                          : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                      )}
                    >
                      {color}
                    </button>
                  ))}
                </div>
              </fieldset>
            )}

            {/* Size selector */}
            {sizes.length > 0 && (
              <fieldset className="mt-6">
                <legend className="text-sm font-semibold text-slate-900">
                  Kích cỡ:{" "}
                  <span className="font-normal text-slate-600">
                    {selectedSize}
                  </span>
                </legend>
                <div className="mt-2 flex flex-wrap gap-2">
                  {sizes.map((size) => {
                    const variant = variants.find(
                      (item) =>
                        item.mauSac === selectedColor && item.kichCo === size
                    );
                    const isAvailable = (variant?.soLuongTon ?? 0) > 0;
                    return (
                      <button
                        key={size}
                        type="button"
                        disabled={!isAvailable}
                        onClick={() => {
                          setSelectedSize(size);
                          setQuantity(1);
                        }}
                        aria-pressed={selectedSize === size}
                        className={cn(
                          "min-h-10 min-w-12 rounded-xl border px-4 py-2 text-sm font-medium transition-all disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through",
                          selectedSize === size
                            ? "border-primary bg-primary-50 text-primary ring-1 ring-primary/30"
                            : "border-slate-200 bg-white text-slate-700 hover:border-slate-300 hover:bg-slate-50"
                        )}
                      >
                        {size}
                      </button>
                    );
                  })}
                </div>
              </fieldset>
            )}

            {/* Stock indicator */}
            <div className="mt-6 flex flex-wrap items-center justify-between gap-2 text-sm">
              <span
                className={cn(
                  "inline-flex items-center gap-2 font-medium",
                  available > 0 ? "text-success" : "text-danger"
                )}
              >
                <CheckCircle2 size={16} aria-hidden="true" />
                {available > 0
                  ? `Còn ${available} sản phẩm trong kho`
                  : "Phiên bản này tạm hết hàng"}
              </span>
              <span className="text-xs text-slate-600">
                Mã SKU:{" "}
                <strong className="text-slate-800">
                  {selectedVariant?.sku ?? "Đang cập nhật"}
                </strong>
              </span>
            </div>

            {/* Quantity + Actions */}
            <div className="mt-6 flex flex-wrap items-center gap-4">
              <div
                className="inline-flex min-h-12 items-center rounded-xl border border-slate-200 bg-white"
                role="group"
                aria-label="Chọn số lượng"
              >
                <button
                  type="button"
                  onClick={() => setQuantity((v) => Math.max(1, v - 1))}
                  disabled={quantity <= 1 || available < 1}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-l-xl text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Giảm số lượng"
                >
                  <Minus size={16} />
                </button>
                <span
                  className="min-w-10 px-2 text-center text-sm font-semibold text-slate-900"
                  aria-live="polite"
                >
                  {quantity}
                </span>
                <button
                  type="button"
                  onClick={() => setQuantity((v) => Math.min(available, v + 1))}
                  disabled={quantity >= available || available < 1}
                  className="inline-flex h-12 w-12 items-center justify-center rounded-r-xl text-slate-700 hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed"
                  aria-label="Tăng số lượng"
                >
                  <Plus size={16} />
                </button>
              </div>

              <Button
                size="lg"
                leftIcon={<ShoppingBag size={18} />}
                disabled={!selectedVariant || available < 1}
                onClick={() => handleAddToCart(false)}
                className="flex-1 min-w-44"
              >
                Thêm vào giỏ hàng
              </Button>

              <Button
                size="lg"
                variant="outline"
                disabled={!selectedVariant || available < 1}
                onClick={() => handleAddToCart(true)}
              >
                Mua ngay
              </Button>
            </div>

            {/* Commitments */}
            <div className="mt-8 grid gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
              {[
                { icon: PackageCheck, text: "Hàng chính hãng 100%" },
                { icon: Truck, text: "Phí vận chuyển theo km" },
                { icon: RefreshCw, text: "Đổi trả dễ dàng 15 ngày" },
              ].map(({ icon: Icon, text }) => (
                <div
                  key={text}
                  className="flex items-center gap-2 text-xs font-medium text-slate-700"
                >
                  <Icon
                    size={16}
                    className="shrink-0 text-primary"
                    aria-hidden="true"
                  />
                  <span>{text}</span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Khu vực Đánh giá đã tách riêng */}
      <ProductReviewSection
        productId={product.id}
        initialReviews={initialReviews}
        onReviewsChange={setReviews}
      />

      {/* Related Products */}
      {relatedProducts.length > 0 && (
        <section className="mt-12">
          <h2 className="mb-6 text-xl font-bold text-slate-900 sm:text-2xl">
            Sản phẩm cùng môn thể thao
          </h2>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 sm:gap-6 lg:grid-cols-4">
            {relatedProducts.map((item) => (
              <ProductCard key={item.id} product={item} />
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
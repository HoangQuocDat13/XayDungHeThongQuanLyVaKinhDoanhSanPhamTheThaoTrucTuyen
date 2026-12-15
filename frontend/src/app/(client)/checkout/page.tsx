"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  CheckCircle2,
  CreditCard,
  Package,
  ShieldCheck,
  ShoppingBag,
  Truck,
} from "lucide-react";
import { toast } from "react-toastify";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { useAuthStore } from "@/features/auth/store/auth-store";
import {
  isCartItemPurchasable,
  useCartStore,
} from "@/features/cart/store/cart-store";
import {
  CheckoutAddressSection,
  type CheckoutAddressFormValues,
} from "@/features/order/components/checkout-address-section";
import { CheckoutSummarySidebar } from "@/features/order/components/checkout-summary-sidebar";
import { OrderVnpayBox } from "@/features/order/components/order-vnpay-box";
import {
  taoDonHangMoiApi,
  tinhPhiVanChuyenGhnApi,
} from "@/features/order/services/orders.service";
import { kiemTraMaGiamGiaApi } from "@/features/promotions/services/promotions.service";
import { layHoSoCaNhanApi } from "@/features/user/services/users.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
  cn,
  formatDiaChi,
  formatVND,
  getPhuongThucThanhToanLabel,
} from "@/lib/utils";
import type { DonHang, PhuongThucThanhToan } from "@/types";

export default function CheckoutPage() {
  const user = useAuthStore((s) => s.user);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const updateAddresses = useAuthStore((s) => s.updateAddresses);

  const items = useCartStore((state) => state.items);
  const selectedIds = useCartStore((state) => state.selectedIds);
  const couponCode = useCartStore((state) => state.couponCode);
  const setCouponCode = useCartStore((state) => state.setCouponCode);
  const removePurchasedItems = useCartStore(
    (state) => state.removePurchasedItems
  );
  const fetchServerCart = useCartStore((state) => state.fetchServerCart);

  useEffect(() => {
    if (isAuthenticated) {
      void fetchServerCart();
    }
  }, [isAuthenticated, fetchServerCart]);

  const checkoutItems = useMemo(
    () =>
      items.filter(
        (i) => isCartItemPurchasable(i) && selectedIds.includes(i.bienTheId)
      ),
    [items, selectedIds]
  );

  const savedAddresses = user?.nguoiDung?.diaChi ?? [];
  const defaultAddress =
    savedAddresses.find((a) => a.macDinh && a.maQuanGhn && a.maPhuongGhn) ??
    savedAddresses.find((a) => a.maQuanGhn && a.maPhuongGhn) ??
    savedAddresses[0] ??
    null;

  const [selectedAddressId, setSelectedAddressId] = useState<string>(
    defaultAddress?.id ?? "NEW"
  );
  const [addressForm, setAddressForm] = useState<CheckoutAddressFormValues>({
    tenNguoiNhan: defaultAddress?.tenNguoiNhan ?? user?.hoTen ?? "",
    soDienThoaiNhan:
      defaultAddress?.soDienThoai ?? user?.nguoiDung?.soDienThoai ?? "",
    duong: "",
    phuong: "",
    quan: "",
    thanhPho: "",
    maTinhGhn: null,
    maQuanGhn: null,
    maPhuongGhn: null,
    ghiChu: "",
  });

  const [paymentMethod, setPaymentMethod] =
    useState<PhuongThucThanhToan>("COD");
  const [promoInput, setPromoInput] = useState<string>(couponCode ?? "");
  const [soTienGiamMa, setSoTienGiamMa] = useState<number>(0);
  const [dangKiemTraMa, setDangKiemTraMa] = useState<boolean>(false);
  const [dangDatHang, setDangDatHang] = useState<boolean>(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [placedOrder, setPlacedOrder] = useState<DonHang | null>(null);

  const [shipping, setShipping] = useState<number>(0);
  const [shippingServiceLabel, setShippingServiceLabel] = useState<string>(
    "Vui lòng chọn địa chỉ nhận hàng"
  );
  const [shippingError, setShippingError] = useState<string | null>(null);
  const [dangTinhShip, setDangTinhShip] = useState<boolean>(false);

  const subtotal = useMemo(
    () => checkoutItems.reduce((sum, i) => sum + i.gia * i.soLuong, 0),
    [checkoutItems]
  );
  const tongSoLuongGioHang = useMemo(
    () => checkoutItems.reduce((sum, i) => sum + i.soLuong, 0),
    [checkoutItems]
  );
  const finalTotal = Math.max(0, subtotal + shipping - soTienGiamMa);

  useEffect(() => {
    if (!isAuthenticated) return;

    async function taiSoDiaChi() {
      try {
        const hoSo = await layHoSoCaNhanApi();
        if (hoSo.nguoiDung.diaChi) {
          updateAddresses(hoSo.nguoiDung.diaChi);
          if (hoSo.nguoiDung.diaChi.length > 0 && selectedAddressId === "NEW") {
            const addrHopLe =
              hoSo.nguoiDung.diaChi.find(
                (a) => a.macDinh && a.maQuanGhn && a.maPhuongGhn
              ) ??
              hoSo.nguoiDung.diaChi.find((a) => a.maQuanGhn && a.maPhuongGhn) ??
              hoSo.nguoiDung.diaChi[0];
            if (addrHopLe) {
              setSelectedAddressId(addrHopLe.id);
            }
          }
        }
      } catch {
        // Giữ sổ địa chỉ hiện tại trong Store
      }
    }
    taiSoDiaChi();
  }, [isAuthenticated]);

  // Tính phí vận chuyển trực tiếp từ API GHN Sandbox theo DistrictID & WardCode
  useEffect(() => {
    if (!isAuthenticated || checkoutItems.length === 0) return;

    const chosenSaved = savedAddresses.find((a) => a.id === selectedAddressId);
    const maQuanGhn = chosenSaved
      ? chosenSaved.maQuanGhn ?? null
      : addressForm.maQuanGhn;
    const maPhuongGhn = chosenSaved
      ? chosenSaved.maPhuongGhn ?? null
      : addressForm.maPhuongGhn;

    if (!maQuanGhn || !maPhuongGhn) {
      setShipping(0);
      setShippingError(
        chosenSaved
          ? "Địa chỉ đã lưu chưa đầy đủ thông tin khu vực. Hãy chọn 'Giao đến địa chỉ mới' hoặc cập nhật trong Sổ địa chỉ."
          : null
      );
      setShippingServiceLabel("Vui lòng chọn địa chỉ nhận hàng");
      return;
    }

    const boHenGio = setTimeout(async () => {
      setDangTinhShip(true);
      setShippingError(null);
      try {
        const ketQuaGhn = await tinhPhiVanChuyenGhnApi({
          maQuanGhn,
          maPhuongGhn,
          khoiLuongGram: Math.max(500, tongSoLuongGioHang * 600),
          giaTriHang: subtotal,
        });
        setShipping(ketQuaGhn.phiVanChuyen);
        setShippingServiceLabel(ketQuaGhn.moTaDichVu);
      } catch (error) {
        setShipping(0);
        setShippingError(layThongBaoLoiTuBackend(error));
      } finally {
        setDangTinhShip(false);
      }
    }, 350);

    return () => clearTimeout(boHenGio);
  }, [
    isAuthenticated,
    checkoutItems.length,
    selectedAddressId,
    addressForm.maQuanGhn,
    addressForm.maPhuongGhn,
    savedAddresses.length,
    subtotal,
    tongSoLuongGioHang,
  ]);

  useEffect(() => {
    if (!couponCode || subtotal <= 0 || checkoutItems.length === 0) {
      setSoTienGiamMa(0);
      return;
    }

    let daHuy = false;
    async function dongBoMaGiamGiaTuGioHang() {
      try {
        const ketQua = await kiemTraMaGiamGiaApi(
          couponCode!,
          subtotal,
          checkoutItems.map((i) => ({
            sanPhamId: i.sanPhamId,
            gia: i.gia,
            soLuong: i.soLuong,
          }))
        );
        if (!daHuy) {
          setPromoInput(ketQua.maGiamGia);
          setSoTienGiamMa(ketQua.soTienGiam);
        }
      } catch {
        if (!daHuy) {
          setCouponCode(null);
          setSoTienGiamMa(0);
        }
      }
    }
    dongBoMaGiamGiaTuGioHang();
    return () => {
      daHuy = true;
    };
  }, [couponCode, subtotal, checkoutItems, setCouponCode]);

  async function handleApplyPromo() {
    const code = promoInput.trim().toUpperCase();
    if (!code) {
      setCouponCode(null);
      setSoTienGiamMa(0);
      return;
    }

    setDangKiemTraMa(true);
    try {
      const ketQua = await kiemTraMaGiamGiaApi(
        code,
        subtotal,
        checkoutItems.map((i) => ({
          sanPhamId: i.sanPhamId,
          gia: i.gia,
          soLuong: i.soLuong,
        }))
      );
      setCouponCode(ketQua.maGiamGia);
      setSoTienGiamMa(ketQua.soTienGiam);
      toast.success(`${ketQua.thongBao}: giảm ${formatVND(ketQua.soTienGiam)}`);
    } catch (error) {
      setCouponCode(null);
      setSoTienGiamMa(0);
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangKiemTraMa(false);
    }
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    if (!isAuthenticated || !user) {
      toast.warning("Vui lòng đăng nhập tài khoản để hoàn tất đặt hàng!");
      return;
    }

    const chosenSaved = savedAddresses.find((a) => a.id === selectedAddressId);
    const finalName = chosenSaved
      ? chosenSaved.tenNguoiNhan
      : addressForm.tenNguoiNhan.trim();
    const finalPhone = chosenSaved
      ? chosenSaved.soDienThoai
      : addressForm.soDienThoaiNhan.trim();
    const finalMaQuanGhn = chosenSaved
      ? chosenSaved.maQuanGhn ?? null
      : addressForm.maQuanGhn;
    const finalMaPhuongGhn = chosenSaved
      ? chosenSaved.maPhuongGhn ?? null
      : addressForm.maPhuongGhn;

    let finalAddress = "";
    if (chosenSaved) {
      finalAddress = formatDiaChi(
        chosenSaved.duong,
        chosenSaved.phuong,
        chosenSaved.quan,
        chosenSaved.thanhPho
      );
    } else {
      if (
        !addressForm.duong.trim() ||
        !addressForm.phuong.trim() ||
        !addressForm.quan.trim() ||
        !addressForm.thanhPho.trim()
      ) {
        setFormError(
          "Vui lòng nhập số nhà/đường và chọn đầy đủ Tỉnh/Thành, Quận/Huyện, Phường/Xã theo chuẩn GHN."
        );
        return;
      }
      finalAddress = formatDiaChi(
        addressForm.duong.trim(),
        addressForm.phuong.trim(),
        addressForm.quan.trim(),
        addressForm.thanhPho.trim()
      );
    }

    if (!finalMaQuanGhn || !finalMaPhuongGhn) {
      setFormError(
        "Địa chỉ giao hàng chưa có mã Quận/Huyện và Phường/Xã chuẩn GHN. Vui lòng chọn 'Giao đến địa chỉ mới' hoặc cập nhật địa chỉ trong Hồ sơ."
      );
      return;
    }

    if (finalName.length < 2) {
      setFormError("Vui lòng nhập đầy đủ họ tên người nhận hàng.");
      return;
    }
    if (!/^[0-9+\s]{9,15}$/.test(finalPhone)) {
      setFormError(
        "Số điện thoại người nhận chưa đúng định dạng (9–15 chữ số)."
      );
      return;
    }

    if (checkoutItems.length === 0) {
      setFormError("Không còn sản phẩm khả dụng nào được chọn để đặt hàng.");
      return;
    }

    setDangDatHang(true);
    try {
      const danhSachMua = checkoutItems.map((i) => ({
        bienTheId: i.bienTheId,
        soLuong: i.soLuong,
      }));
      const ketQua = await taoDonHangMoiApi({
        tenNguoiNhan: finalName,
        soDienThoaiNhan: finalPhone,
        diaChiGiaoHang: finalAddress,
        maQuanGhn: finalMaQuanGhn,
        maPhuongGhn: finalMaPhuongGhn,
        phuongThucThanhToan: paymentMethod,
        maGiamGia: couponCode,
        ghiChu: addressForm.ghiChu.trim(),
        danhSachSanPham: danhSachMua,
      });

      removePurchasedItems(danhSachMua.map((i) => i.bienTheId));
      toast.success(ketQua.thongBao);

      // Nếu chọn thanh toán trực tuyến VNPay và nhận được paymentUrl -> chuyển thẳng sang cổng VNPay Sandbox
      if (paymentMethod === "TRUYEN_TUYEN" && ketQua.paymentUrl) {
        window.location.href = ketQua.paymentUrl;
        return;
      }

      setPlacedOrder(ketQua.duLieu);
    } catch (error) {
      const thongBaoLoi = layThongBaoLoiTuBackend(error);
      setFormError(thongBaoLoi);
      toast.error(thongBaoLoi);
      // Đồng bộ lại tồn kho mới nhất nếu sản phẩm vừa bị người khác mua hết
      void fetchServerCart();
    } finally {
      setDangDatHang(false);
    }
  }

  if (placedOrder) {
    const tongSoLuongDaMua =
      placedOrder.chiTiet?.reduce((sum, ct) => sum + ct.soLuong, 0) ?? 0;
    const laThanhToanOnlineChuaTra =
      placedOrder.thanhToan?.phuongThuc === "TRUYEN_TUYEN" &&
      placedOrder.thanhToan?.trangThai === "CHUA_THANH_TOAN";

    return (
      <section className="mx-auto max-w-2xl px-4 py-12 sm:px-6 lg:py-16">
        <div className="rounded-3xl border border-slate-200/80 bg-white p-6 text-center shadow-sm sm:p-10">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-success-light text-success">
            <CheckCircle2 size={32} aria-hidden="true" />
          </div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Đặt hàng thành công
          </p>
          <h1 className="mt-2 text-2xl font-bold text-slate-900 sm:text-3xl">
            Cảm ơn bạn đã đặt hàng!
          </h1>
          <p className="mt-2 text-sm text-slate-600">
            Mã đơn hàng của bạn:{" "}
            <strong className="font-mono text-slate-900">
              {placedOrder.maDonHang}
            </strong>
          </p>

          <div className="mt-6 rounded-2xl bg-slate-50 p-6 text-left text-sm space-y-2">
            <p className="text-slate-700">
              <strong className="text-slate-900">Người nhận:</strong>{" "}
              {placedOrder.tenNguoiNhan} · {placedOrder.soDienThoaiNhan}
            </p>
            <p className="text-slate-700">
              <strong className="text-slate-900">Địa chỉ giao:</strong>{" "}
              {placedOrder.diaChiGiaoHang}
            </p>
            <p className="text-slate-700">
              <strong className="text-slate-900">Đơn vị vận chuyển:</strong>{" "}
              Giao Hàng Nhanh · Phí vận chuyển:{" "}
              <strong>{formatVND(placedOrder.phiVanChuyen)}</strong>
            </p>
            <p className="text-slate-700">
              <strong className="text-slate-900">Hình thức thanh toán:</strong>{" "}
              {getPhuongThucThanhToanLabel(
                placedOrder.thanhToan?.phuongThuc ?? "COD"
              )}
            </p>
            <p className="text-slate-700">
              <strong className="text-slate-900">Tổng thanh toán:</strong>{" "}
              <span className="font-bold text-primary">
                {formatVND(placedOrder.thanhTien)}
              </span>{" "}
              ({tongSoLuongDaMua} sản phẩm)
            </p>
          </div>

          {laThanhToanOnlineChuaTra && (
            <div className="mt-6">
              <OrderVnpayBox order={placedOrder} />
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
            <Link
              href={`/orders/${placedOrder.id}`}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              <Package size={17} aria-hidden="true" />
              <span>Xem chi tiết đơn hàng</span>
            </Link>
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary hover:text-primary"
            >
              <span>Tiếp tục mua sắm</span>
            </Link>
          </div>
        </div>
      </section>
    );
  }

  if (checkoutItems.length === 0) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:py-16">
        <EmptyState
          icon={ShoppingBag}
          title="Chưa có sản phẩm được chọn để thanh toán"
          description={
            items.length > 0
              ? "Sản phẩm bạn chọn có thể vừa hết hàng hoặc bạn chưa tích chọn sản phẩm nào trong giỏ hàng."
              : "Vui lòng chọn sản phẩm vào giỏ hàng trước khi tiến hành đặt mua."
          }
          action={
            <Link
              href={items.length > 0 ? "/cart" : "/products"}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
            >
              <span>
                {items.length > 0 ? "Quay lại giỏ hàng" : "Khám phá sản phẩm"}
              </span>
              <ArrowRight size={17} aria-hidden="true" />
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Giỏ hàng", href: "/cart" },
          { label: "Thanh toán" },
        ]}
        className="mb-4"
      />
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Hoàn tất đơn mua
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Thanh toán đơn hàng
      </h1>

      <form
        onSubmit={handleSubmit}
        noValidate
        className="mt-8 grid gap-8 lg:grid-cols-12"
      >
        <div className="lg:col-span-8 space-y-6">
          <CheckoutAddressSection
            savedAddresses={savedAddresses}
            selectedAddressId={selectedAddressId}
            onSelectAddressId={setSelectedAddressId}
            form={addressForm}
            onFormChange={setAddressForm}
            formError={formError}
          />

          {/* Payment Method */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="mb-6 flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary-50 text-primary">
                <CreditCard size={20} aria-hidden="true" />
              </span>
              <div>
                <h2 className="text-base font-bold text-slate-900">
                  Phương thức thanh toán
                </h2>
                <p className="text-xs text-slate-600">
                  Chọn hình thức thanh toán phù hợp với bạn
                </p>
              </div>
            </div>

            <div className="space-y-3">
              {[
                {
                  id: "COD" as PhuongThucThanhToan,
                  title: "Thanh toán khi nhận hàng",
                  detail:
                    "Kiểm tra kiện hàng khi nhận và thanh toán tiền mặt trực tiếp cho nhân viên giao hàng.",
                  icon: Truck,
                },
                {
                  id: "TRUYEN_TUYEN" as PhuongThucThanhToan,
                  title: "Thanh toán trực tuyến qua VNPay",
                  detail:
                    "Thanh toán nhanh chóng bằng thẻ ATM nội địa, thẻ quốc tế hoặc ứng dụng ngân hàng qua cổng VNPay.",
                  icon: ShieldCheck,
                },
              ].map((method) => {
                const MethodIcon = method.icon;
                return (
                  <label
                    key={method.id}
                    className={cn(
                      "flex cursor-pointer items-start gap-3 rounded-xl border p-4 transition",
                      paymentMethod === method.id
                        ? "border-primary bg-primary-50/50 ring-1 ring-primary/20"
                        : "border-slate-200 hover:border-slate-300"
                    )}
                  >
                    <input
                      type="radio"
                      name="phuongThucThanhToan"
                      value={method.id}
                      checked={paymentMethod === method.id}
                      onChange={() => setPaymentMethod(method.id)}
                      className="mt-1 h-4 w-4 accent-teal-700"
                    />
                    <MethodIcon
                      size={18}
                      className="mt-0.5 shrink-0 text-primary"
                      aria-hidden="true"
                    />
                    <span>
                      <span className="block text-sm font-semibold text-slate-900">
                        {method.title}
                      </span>
                      <span className="mt-1 block text-xs leading-relaxed text-slate-600">
                        {method.detail}
                      </span>
                    </span>
                  </label>
                );
              })}
            </div>
          </section>
        </div>

        <CheckoutSummarySidebar
          items={checkoutItems}
          subtotal={subtotal}
          tongSoLuongGioHang={tongSoLuongGioHang}
          shipping={shipping}
          shippingServiceLabel={shippingServiceLabel}
          dangTinhShip={dangTinhShip}
          shippingError={shippingError}
          promoInput={promoInput}
          onPromoInputChange={setPromoInput}
          onApplyPromo={handleApplyPromo}
          dangKiemTraMa={dangKiemTraMa}
          couponCode={couponCode}
          soTienGiamMa={soTienGiamMa}
          finalTotal={finalTotal}
          dangDatHang={dangDatHang}
        />
      </form>
    </section>
  );
}

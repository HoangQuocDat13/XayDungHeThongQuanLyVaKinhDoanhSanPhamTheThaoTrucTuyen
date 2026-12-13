"use client";

import Image from "next/image";
import Link from "next/link";
import { useParams } from "next/navigation";
import { useEffect, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  Clock3,
  MapPin,
  PackageCheck,
  PackageSearch,
  RefreshCw,
  Star,
  Truck,
  XCircle,
} from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { EmptyState } from "@/components/ui/empty-state";
import { OrderCancelModal } from "@/features/order/components/order-cancel-modal";
import { OrderReviewModal } from "@/features/order/components/order-review-modal";
import { OrderVnpayBox } from "@/features/order/components/order-vnpay-box";
import {
  kiemTraYeuCauHuyDon,
  layChiTietDonHangApi,
  xacNhanDaNhanHangApi,
} from "@/features/order/services/orders.service";
import { layDanhGiaCuaKhachApi } from "@/features/review/services/reviews.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
  formatDateTime,
  formatVND,
  getPhuongThucThanhToanLabel,
  getTrangThaiDonLabel,
  getTrangThaiDonVariant,
  getTrangThaiThanhToanLabel,
  getTrangThaiThanhToanVariant,
  isConfiguredImageHost,
} from "@/lib/utils";
import type { DonHang, SanPham } from "@/types";

export default function OrderDetailPage() {
  const params = useParams<{ id: string }>();

  const [order, setOrder] = useState<DonHang | null>(null);
  const [dangTai, setDangTai] = useState<boolean>(true);
  const [dangXacNhanNhanHang, setDangXacNhanNhanHang] =
    useState<boolean>(false);

  const [cancelModalOpen, setCancelModalOpen] = useState<boolean>(false);
  const [confirmReceivedModalOpen, setConfirmReceivedModalOpen] =
    useState<boolean>(false);
  const [sanPhamDangDanhGia, setSanPhamDangDanhGia] =
    useState<SanPham | null>(null);
  const [danhSachSpDaDanhGia, setDanhSachSpDaDanhGia] = useState<string[]>([]);

  useEffect(() => {
    if (!params.id) {
      setDangTai(false);
      return;
    }

    async function taiChiTiet() {
      setDangTai(true);
      try {
        const [duLieu, dsDanhGia] = await Promise.all([
          layChiTietDonHangApi(params.id),
          layDanhGiaCuaKhachApi().catch(() => []),
        ]);
        setOrder(duLieu);
        setDanhSachSpDaDanhGia(dsDanhGia.map((dg) => dg.sanPhamId));
      } catch {
        setOrder(null);
      } finally {
        setDangTai(false);
      }
    }
    taiChiTiet();
  }, [params.id]);

  async function handleConfirmReceived() {
    if (!order) return;

    setDangXacNhanNhanHang(true);
    try {
      const ketQua = await xacNhanDaNhanHangApi(order.id);
      setOrder(ketQua.duLieu);
      setConfirmReceivedModalOpen(false);
      toast.success(ketQua.thongBao);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangXacNhanNhanHang(false);
    }
  }

  if (dangTai) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-600">
        Đang tải thông tin đơn hàng...
      </section>
    );
  }

  if (!order) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={PackageSearch}
          title="Không tìm thấy đơn hàng"
          description="Đơn hàng không tồn tại hoặc bạn không có quyền truy cập."
          action={
            <Link
              href="/orders"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Quay lại danh sách đơn hàng
            </Link>
          }
        />
      </section>
    );
  }

  const history = order.lichSu ?? [];
  const returnRequest = order.yeuCauDoiTra;
  const thongTinYeuCauHuy = kiemTraYeuCauHuyDon(order);
  const daThanhToanTruoc = order.thanhToan?.trangThai === "DA_THANH_TOAN";
  const hienThiKhungVnpay =
    order.thanhToan?.phuongThuc === "TRUYEN_TUYEN" &&
    order.thanhToan?.trangThai === "CHUA_THANH_TOAN" &&
    order.trangThai !== "DA_HUY";

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Đơn hàng của tôi", href: "/orders" },
          { label: order.maDonHang },
        ]}
        className="mb-4"
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Chi tiết đơn mua
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Đơn hàng {order.maDonHang}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Đặt lúc {formatDateTime(order.ngayTao)}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {order.laDonDoiHang && (
            <Badge variant="info">Đơn đổi hàng</Badge>
          )}
          {thongTinYeuCauHuy.dangChoDuyetHuy && (
            <Badge variant="warning" dot>
              Đang chờ người bán duyệt hủy
            </Badge>
          )}
          <Badge variant={getTrangThaiDonVariant(order.trangThai)} dot>
            {getTrangThaiDonLabel(order.trangThai)}
          </Badge>
        </div>
      </div>

      {order.trangThai === "DANG_VAN_CHUYEN" &&
        (() => {
          const daGiaoThanhCong =
            !order.maVanDon ||
            (order.trangThaiVanChuyen ?? "").toLowerCase() === "delivered";
          const coYeuCauDoiTraDangXuLy = Boolean(
            returnRequest && returnRequest.trangThai !== "TU_CHOI"
          );

          return (
            <div className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-teal-200 bg-primary-50/70 p-5">
              <div>
                <p className="text-sm font-bold text-slate-900">
                  {daGiaoThanhCong
                    ? "Đơn hàng đã được giao thành công!"
                    : "Đơn hàng đang trên đường giao đến bạn"}
                </p>
                <p className="mt-1 text-xs text-slate-600">
                  {daGiaoThanhCong
                    ? "Vui lòng kiểm tra kiện hàng và bấm xác nhận. Nếu sau 3 ngày bạn không xác nhận và không gửi yêu cầu đổi/trả, đơn hàng sẽ tự động hoàn tất."
                    : "Nút xác nhận sẽ được mở khóa ngay khi đơn vị vận chuyển báo giao hàng thành công."}
                </p>
              </div>
              {!coYeuCauDoiTraDangXuLy && (
                <Button
                  disabled={!daGiaoThanhCong}
                  leftIcon={<CheckCircle2 size={17} />}
                  onClick={() => setConfirmReceivedModalOpen(true)}
                >
                  Đã nhận được hàng
                </Button>
              )}
            </div>
          );
        })()}

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          {/* Ordered Items */}
          <section
            id="danh-gia"
            className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs"
          >
            <h2 className="text-base font-bold text-slate-900">
              Sản phẩm trong đơn ({order.chiTiet?.length ?? 0})
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {order.chiTiet?.map((line) => {
                const product = line.bienThe?.sanPham;
                const anhHienThi =
                  line.bienThe?.anhBienThe ?? product?.anhDaiDien;
                const daDanhGia = product
                  ? danhSachSpDaDanhGia.includes(product.id)
                  : false;

                return (
                  <div
                    key={line.id}
                    className="flex flex-wrap items-start justify-between gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="flex items-start gap-4 min-w-0 flex-1">
                      <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                        {anhHienThi && (
                          <Image
                            src={anhHienThi}
                            alt={product?.ten ?? "Sản phẩm"}
                            fill
                            sizes="64px"
                            unoptimized={!isConfiguredImageHost(anhHienThi)}
                            className="object-cover"
                          />
                        )}
                      </div>
                      <div className="min-w-0 flex-1">
                        {product?.duongDanNgan ? (
                          <Link
                            href={`/products/${product.duongDanNgan}`}
                            className="text-sm font-semibold text-slate-900 hover:text-primary"
                          >
                            {product.ten}
                          </Link>
                        ) : (
                          <p className="text-sm font-semibold text-slate-900">
                            {product?.ten ?? "Sản phẩm"}
                          </p>
                        )}
                        <p className="mt-1 text-xs text-slate-600">
                          Màu {line.bienThe?.mauSac} · Cỡ {line.bienThe?.kichCo}{" "}
                          · Mã SKU: {line.bienThe?.sku}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">
                          {formatVND(line.gia)} × {line.soLuong}
                        </p>
                      </div>
                    </div>

                    <div className="flex flex-col items-end gap-2">
                      <p className="shrink-0 text-sm font-bold text-slate-900">
                        {formatVND(line.gia * line.soLuong)}
                      </p>

                      {order.trangThai === "HOAN_THANH" && product && (
                        <div>
                          {daDanhGia ? (
                            <span className="inline-flex items-center gap-1 rounded-lg bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                              <Check size={14} />
                              <span>Đã đánh giá</span>
                            </span>
                          ) : (
                            <button
                              type="button"
                              onClick={() => setSanPhamDangDanhGia(product)}
                              className="inline-flex items-center gap-1.5 rounded-xl border border-amber-300 bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 transition hover:bg-amber-100"
                            >
                              <Star size={14} aria-hidden="true" />
                              <span>Đánh giá sản phẩm</span>
                            </button>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          {hienThiKhungVnpay && (
            <OrderVnpayBox order={order} />
          )}

          {/* Status History */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Lịch sử trạng thái đơn hàng
            </h2>
            <ol className="mt-6 space-y-6">
              {history.map((event, index) => {
                const isLatest = index === history.length - 1;
                const isCancelled = event.trangThai === "DA_HUY";
                const ghiChuHienThi = (event.ghiChu ?? "")
                  .replace("[YEU_CAU_HUY] ", "")
                  .replace("[TU_CHOI_HUY] ", "")
                  .replace("[CHAP_NHAN_HUY] ", "");

                return (
                  <li key={event.id} className="relative flex gap-4">
                    {index < history.length - 1 && (
                      <span
                        className="absolute left-4 top-8 h-full w-px bg-slate-200"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={`relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${isCancelled
                        ? "bg-danger-light text-danger"
                        : isLatest
                          ? "bg-primary text-white"
                          : "bg-primary-50 text-primary"
                        }`}
                    >
                      {isCancelled ? (
                        <XCircle size={16} aria-hidden="true" />
                      ) : isLatest ? (
                        <Check size={16} aria-hidden="true" />
                      ) : (
                        <Clock3 size={16} aria-hidden="true" />
                      )}
                    </span>
                    <div className="min-w-0 pt-0.5">
                      <p className="text-sm font-semibold text-slate-900">
                        {getTrangThaiDonLabel(event.trangThai)}
                      </p>
                      {ghiChuHienThi && (
                        <p className="mt-1 text-sm text-slate-600">
                          {ghiChuHienThi}
                        </p>
                      )}
                      <p className="mt-1 text-xs text-slate-500">
                        {formatDateTime(event.thoiDiem)}
                      </p>
                    </div>
                  </li>
                );
              })}
            </ol>
          </section>
        </div>

        <aside className="lg:col-span-4 space-y-6">
          {/* Recipient Info */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <MapPin
                size={18}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />
              <h2>Thông tin người nhận</h2>
            </div>
            <p className="mt-4 text-sm font-semibold text-slate-900">
              {order.tenNguoiNhan}
            </p>
            <p className="mt-1 text-sm text-slate-600">
              SĐT: {order.soDienThoaiNhan}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-slate-600">
              {order.diaChiGiaoHang}
            </p>
          </section>

          {/* Payment Summary */}
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <div className="flex items-center gap-2 text-base font-bold text-slate-900">
              <PackageCheck
                size={18}
                className="shrink-0 text-primary"
                aria-hidden="true"
              />
              <h2>Chi tiết thanh toán</h2>
            </div>

            <div className="mt-4 space-y-3 text-sm">
              <div className="flex justify-between gap-4 text-slate-600">
                <span>Tiền hàng</span>
                <span className="font-medium text-slate-900">
                  {formatVND(order.tongTien)}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-slate-600">
                <span>Giảm giá</span>
                <span className="font-medium text-success">
                  -{formatVND(order.giamGia)}
                </span>
              </div>
              <div className="flex justify-between gap-4 text-slate-600">
                <span>Phí vận chuyển</span>
                <span className="font-medium text-slate-900">
                  {order.phiVanChuyen === 0
                    ? "Miễn phí"
                    : formatVND(order.phiVanChuyen)}
                </span>
              </div>
              <div className="flex justify-between gap-4 border-t border-slate-100 pt-3 text-base font-bold text-slate-900">
                <span>Thành tiền</span>
                <span className="text-primary">{formatVND(order.thanhTien)}</span>
              </div>
            </div>

            <div className="mt-4 pt-4 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="text-slate-600">
                {getPhuongThucThanhToanLabel(
                  order.thanhToan?.phuongThuc ?? "COD"
                )}
              </span>
              <Badge
                size="sm"
                variant={getTrangThaiThanhToanVariant(
                  order.thanhToan?.trangThai ?? "CHUA_THANH_TOAN",
                  order.thanhToan?.maGiaoDich
                )}
              >
                {getTrangThaiThanhToanLabel(
                  order.thanhToan?.trangThai ?? "CHUA_THANH_TOAN",
                  order.thanhToan?.maGiaoDich
                )}
              </Badge>
            </div>
          </section>

          {/* 1. CHỜ XÁC NHẬN -> ĐƯỢC HỦY NGAY */}
          {order.trangThai === "CHO_XAC_NHAN" && (
            <div className="space-y-2">
              <Button
                variant="danger"
                fullWidth
                leftIcon={<XCircle size={17} />}
                onClick={() => setCancelModalOpen(true)}
              >
                Hủy đơn hàng ngay
              </Button>
              <p className="text-[11px] text-slate-500 text-center">
                Đơn hàng đang ở bước <strong>Chờ xác nhận</strong> nên bạn được phép hủy ngay lập tức.
                {daThanhToanTruoc
                  ? " Số tiền đã thanh toán sẽ được chuyển sang trạng thái Hoàn tiền."
                  : ""}
              </p>
            </div>
          )}

          {/* 2. ĐANG CHUẨN BỊ / ĐANG VẬN CHUYỂN */}
          {(order.trangThai === "DANG_CHUAN_BI" ||
            order.trangThai === "DANG_VAN_CHUYEN") &&
            (() => {
              const trangThaiGhn = (
                order.trangThaiVanChuyen ?? ""
              ).toLowerCase();
              const daGiaoThanhCong =
                order.trangThai === "DANG_VAN_CHUYEN" &&
                (!order.maVanDon || trangThaiGhn === "delivered");
              const coYeuCauDoiTraDangXuLy = Boolean(
                returnRequest && returnRequest.trangThai !== "TU_CHOI"
              );
              const daGiaoChoBuuTa =
                Boolean(order.maVanDon) &&
                ![
                  "",
                  "ready_to_pick",
                  "picking",
                  "money_collect_picking",
                ].includes(trangThaiGhn);

              if (daGiaoThanhCong) {
                return (
                  <div className="space-y-3">
                    {!coYeuCauDoiTraDangXuLy && (
                      <div className="space-y-1.5">
                        <Button
                          fullWidth
                          loading={dangXacNhanNhanHang}
                          leftIcon={<CheckCircle2 size={17} />}
                          onClick={() => setConfirmReceivedModalOpen(true)}
                        >
                          Đã nhận được hàng
                        </Button>
                        <p className="text-[11px] text-slate-500 text-center">
                          Nếu sau 3 ngày không xác nhận và không gửi đổi/trả, đơn hàng sẽ tự động hoàn tất.
                        </p>
                      </div>
                    )}

                    {!order.laDonDoiHang &&
                      (!returnRequest ? (
                        <Link
                          href={`/returns/new/${order.id}`}
                          className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-50"
                        >
                          <RefreshCw size={16} aria-hidden="true" />
                          <span>Yêu cầu đổi / trả hàng &amp; hoàn tiền</span>
                        </Link>
                      ) : (
                        <div className="space-y-2">
                          <Link
                            href={`/returns/${returnRequest.id}`}
                            className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-50"
                          >
                            <RefreshCw size={16} aria-hidden="true" />
                            <span>Xem tiến trình đổi / trả</span>
                          </Link>
                          {returnRequest.trangThai === "TU_CHOI" && (
                            <Link
                              href={`/returns/new/${order.id}`}
                              className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                            >
                              <RefreshCw size={16} aria-hidden="true" />
                              <span>Gửi lại yêu cầu đổi / trả mới</span>
                            </Link>
                          )}
                        </div>
                      ))}
                  </div>
                );
              }

              return (
                <div className="space-y-3">
                  {order.trangThai === "DANG_VAN_CHUYEN" && (
                    <div className="space-y-1.5">
                      <Button
                        fullWidth
                        disabled
                        leftIcon={<CheckCircle2 size={17} />}
                      >
                        Đã nhận được hàng
                      </Button>
                      <p className="text-[11px] text-slate-500 text-center">
                        Nút xác nhận sẽ mở khóa khi đơn vị vận chuyển báo giao hàng thành công.
                      </p>
                    </div>
                  )}

                  {daGiaoChoBuuTa ? (
                    <div className="rounded-2xl border border-teal-200 bg-primary-50/50 p-4 text-xs text-slate-700 space-y-1">
                      <p className="font-bold text-slate-900 flex items-center gap-1.5">
                        <Truck size={15} className="shrink-0 text-primary" />
                        <span>Đơn hàng đang được Giao Hàng Nhanh vận chuyển</span>
                      </p>
                      <p className="leading-relaxed text-slate-600">
                        Kiện hàng đã rời khỏi kho nên không thể hủy trực tuyến. Khi bưu tá xác nhận giao thành công, bạn sẽ có thể bấm{" "}
                        <strong>Đã nhận được hàng</strong> hoặc gửi yêu cầu đổi/trả.
                      </p>
                    </div>
                  ) : thongTinYeuCauHuy.dangChoDuyetHuy ? (
                    <div className="rounded-2xl border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900 space-y-1">
                      <p className="font-bold flex items-center gap-1.5">
                        <Clock3 size={15} className="shrink-0" />
                        <span>Đang chờ người bán chấp nhận yêu cầu hủy</span>
                      </p>
                      <p className="text-amber-800 leading-relaxed">
                        {thongTinYeuCauHuy.ghiChuYeuCau}
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-2">
                      <Button
                        variant="outline"
                        fullWidth
                        leftIcon={<AlertCircle size={16} />}
                        onClick={() => setCancelModalOpen(true)}
                        className="border-red-200 text-danger hover:bg-red-50"
                      >
                        Gửi yêu cầu hủy đơn
                      </Button>
                      <p className="text-[11px] text-slate-500 text-center">
                        Đơn đang ở bước{" "}
                        <strong>{getTrangThaiDonLabel(order.trangThai)}</strong>{" "}
                        và chưa rời khỏi kho: yêu cầu hủy sẽ cần người bán xác nhận.
                      </p>
                    </div>
                  )}
                </div>
              );
            })()}

          {/* 3. GIAO HÀNG THÀNH CÔNG -> CHUYỂN SANG ĐỔI TRẢ / HOÀN TIỀN */}
          {order.trangThai === "HOAN_THANH" && !order.laDonDoiHang && (
            <div className="space-y-3">
              {!returnRequest ? (
                <>
                  <Link
                    href={`/returns/new/${order.id}`}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                  >
                    <RefreshCw size={16} aria-hidden="true" />
                    <span>Gửi yêu cầu đổi / trả hàng &amp; hoàn tiền</span>
                  </Link>
                  <p className="text-[11px] text-slate-500 text-center">
                    Đơn hàng đã giao thành công không thể hủy đơn, vui lòng sử dụng quy trình Trả hàng / Hoàn tiền nếu sản phẩm gặp vấn đề.
                  </p>
                </>
              ) : (
                <div className="space-y-2">
                  <Link
                    href={`/returns/${returnRequest.id}`}
                    className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl border border-primary bg-white px-4 py-2.5 text-sm font-semibold text-primary transition hover:bg-primary-50"
                  >
                    <RefreshCw size={16} aria-hidden="true" />
                    <span>Xem tiến trình đổi / trả</span>
                  </Link>
                  {returnRequest.trangThai === "TU_CHOI" && (
                    <Link
                      href={`/returns/new/${order.id}`}
                      className="flex min-h-11 w-full items-center justify-center gap-2 rounded-xl bg-primary px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
                    >
                      <RefreshCw size={16} aria-hidden="true" />
                      <span>Gửi lại yêu cầu đổi / trả mới</span>
                    </Link>
                  )}
                </div>
              )}
            </div>
          )}
        </aside>
      </div>

      <OrderCancelModal
        open={cancelModalOpen}
        order={order}
        onClose={() => setCancelModalOpen(false)}
        onOrderUpdated={setOrder}
      />

      <ConfirmDialog
        open={confirmReceivedModalOpen}
        onClose={() => setConfirmReceivedModalOpen(false)}
        onConfirm={handleConfirmReceived}
        variant="primary"
        title={`Xác nhận đã nhận đơn hàng ${order.maDonHang}?`}
        description="Sau khi xác nhận đã nhận được hàng, đơn hàng sẽ được chuyển sang trạng thái Hoàn thành."
        confirmLabel="Tôi đã nhận được hàng"
      />

      <OrderReviewModal
        product={sanPhamDangDanhGia}
        onClose={() => setSanPhamDangDanhGia(null)}
        onReviewed={(productId) =>
          setDanhSachSpDaDanhGia((prev) => [...prev, productId])
        }
      />
    </section>
  );
}
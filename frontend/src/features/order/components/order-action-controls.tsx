"use client";

import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  Clock3,
  RefreshCw,
  Truck,
  XCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { getTrangThaiDonLabel } from "@/lib/utils";
import type { DonHang, YeuCauDoiTra } from "@/types";

interface OrderActionControlsProps {
  order: DonHang;
  returnRequest: YeuCauDoiTra | null | undefined;
  daThanhToanTruoc: boolean;
  thongTinYeuCauHuy: {
    dangChoDuyetHuy: boolean;
    ghiChuYeuCau: string | null;
  };
  dangXacNhanNhanHang: boolean;
  onOpenCancelModal: () => void;
  onOpenConfirmReceivedModal: () => void;
}

export function OrderActionControls({
  order,
  returnRequest,
  daThanhToanTruoc,
  thongTinYeuCauHuy,
  dangXacNhanNhanHang,
  onOpenCancelModal,
  onOpenConfirmReceivedModal,
}: OrderActionControlsProps) {
  return (
    <>
      {/* 1. CHỜ XÁC NHẬN -> ĐƯỢC HỦY NGAY */}
      {order.trangThai === "CHO_XAC_NHAN" && !order.laDonDoiHang && (
        <div className="space-y-2">
          <Button
            variant="danger"
            fullWidth
            leftIcon={<XCircle size={17} />}
            onClick={onOpenCancelModal}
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
          const trangThaiGhn = (order.trangThaiVanChuyen ?? "").toLowerCase();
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
                      onClick={onOpenConfirmReceivedModal}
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
                    <strong>Đã nhận được hàng</strong>
                    {!order.laDonDoiHang ? " hoặc gửi yêu cầu đổi/trả" : ""}.
                  </p>
                </div>
              ) : order.laDonDoiHang ? (
                <div className="rounded-2xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 leading-relaxed">
                  Đơn đổi hàng không hỗ trợ tự hủy trực tuyến. Vui lòng liên hệ cửa hàng nếu cần thay đổi.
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
                    onClick={onOpenCancelModal}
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
    </>
  );
}

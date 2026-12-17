"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import {
  AlertCircle,
  ArrowRight,
  Check,
  CheckCircle2,
  Clock3,
  Landmark,
  PackageCheck,
  RefreshCw,
  Truck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { layChiTietDoiTraApi } from "@/features/return/services/returns.service";
import {
  formatDateTime,
  formatVND,
  getLoaiDoiTraLabel,
  getTrangThaiDoiTraLabel,
  getTrangThaiDoiTraVariant,
  getTrangThaiDonLabel,
  getTrangThaiDonVariant,
  getTrangThaiThuHoiGhnLabel,
  isConfiguredImageHost,
} from "@/lib/utils";
import type { YeuCauDoiTra } from "@/types";

export default function ReturnDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = use(params);

  const [request, setRequest] = useState<YeuCauDoiTra | null>(null);
  const [dangTai, setDangTai] = useState<boolean>(true);

  useEffect(
    function () {
      async function taiChiTietDoiTra() {
        if (!id) {
          setRequest(null);
          setDangTai(false);
          return;
        }
        setDangTai(true);
        try {
          const duLieu = await layChiTietDoiTraApi(id);
          setRequest(duLieu);
        } catch {
          setRequest(null);
        } finally {
          setDangTai(false);
        }
      }
      taiChiTietDoiTra();
    },
    [id]
  );

  if (dangTai === true) {
    return (
      <section className="mx-auto max-w-6xl px-4 py-16 text-center text-sm text-slate-600">
        Đang tải thông tin yêu cầu đổi / trả...
      </section>
    );
  }

  if (request === null) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={RefreshCw}
          title="Không tìm thấy yêu cầu đổi / trả"
          description="Yêu cầu không tồn tại hoặc bạn không có quyền xem."
          action={
            <Link
              href="/returns"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Quay lại danh sách
            </Link>
          }
        />
      </section>
    );
  }

  const steps = ["CHO_DUYET", "DA_PHE_DUYET", "DANG_XU_LY", "HOAN_TAT"];
  const currentStep = steps.indexOf(request.trangThai);
  const maRutGon = request.id.slice(0, 8).toUpperCase();

  return (
    <section className="mx-auto max-w-6xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Yêu cầu đổi / trả", href: "/returns" },
          { label: maRutGon },
        ]}
        className="mb-4"
      />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Chi tiết xử lý sau mua
          </p>
          <h1 className="mt-1 text-2xl font-bold text-slate-900 sm:text-3xl">
            Yêu cầu #{maRutGon}
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Thuộc đơn hàng:{" "}
            {request.donHang ? (
              <Link
                href={"/orders/" + request.donHang.id}
                className="font-semibold text-primary hover:underline"
              >
                {request.donHang.maDonHang}
              </Link>
            ) : (
              request.donHangId
            )}
          </p>
        </div>
        <Badge variant={getTrangThaiDoiTraVariant(request.trangThai)} dot>
          {getTrangThaiDoiTraLabel(request.trangThai)}
        </Badge>
      </div>

      <div className="mt-8 grid gap-8 lg:grid-cols-12">
        <div className="lg:col-span-8 space-y-6">
          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Sản phẩm đề nghị đổi / trả
            </h2>
            <div className="mt-4 divide-y divide-slate-100">
              {request.chiTiet?.map(function (line) {
                const anhSp =
                  line.bienThe?.anhBienThe ??
                  line.bienThe?.sanPham?.anhDaiDien;
                return (
                  <div
                    key={line.id}
                    className="flex items-start gap-4 py-4 first:pt-0 last:pb-0"
                  >
                    <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                      {anhSp && (
                        <Image
                          src={anhSp}
                          alt={line.bienThe?.sanPham?.ten ?? "Sản phẩm"}
                          fill
                          sizes="64px"
                          unoptimized={!isConfiguredImageHost(anhSp)}
                          className="object-cover"
                        />
                      )}
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className="text-sm font-semibold text-slate-900">
                          {line.bienThe?.sanPham?.ten}
                        </p>
                        <Badge size="sm" variant="primary">
                          {getLoaiDoiTraLabel(line.loai)}
                        </Badge>
                      </div>
                      <p className="mt-1 text-xs text-slate-600">
                        Phiên bản gốc: Màu {line.bienThe?.mauSac} · Cỡ{" "}
                        {line.bienThe?.kichCo} · Số lượng: {line.soLuong}
                      </p>
                      {line.bienTheMoi && (
                        <p className="mt-1.5 inline-block rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-primary-dark">
                          Đổi sang phiên bản: Màu {line.bienTheMoi.mauSac} · Cỡ{" "}
                          {line.bienTheMoi.kichCo} (SKU: {line.bienTheMoi.sku})
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>

          <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Lý do và hình ảnh minh chứng
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-slate-700">
              {request.lyDo}
            </p>
            <div className="mt-4 flex flex-wrap gap-3">
              {request.minhChung
                .split(",")
                .map(function (s) {
                  return s.trim();
                })
                .filter(Boolean)
                .map(function (src, idx) {
                  return (
                    <a
                      key={src + "-" + idx}
                      href={src}
                      target="_blank"
                      rel="noreferrer"
                      className="relative h-24 w-24 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
                    >
                      <Image
                        src={src}
                        alt={"Ảnh minh chứng " + (idx + 1)}
                        fill
                        sizes="96px"
                        unoptimized={!isConfiguredImageHost(src)}
                        className="object-cover"
                      />
                    </a>
                  );
                })}
            </div>
            {request.ghiChu && (
              <div className="mt-6 rounded-xl border border-teal-200 bg-primary-50/70 p-4 text-sm text-teal-950">
                <strong className="font-semibold">
                  Ghi chú từ nhân viên xử lý:
                </strong>{" "}
                {request.ghiChu}
              </div>
            )}
          </section>

          {(request.tenNganHang ||
            request.soTaiKhoan ||
            request.chuTaiKhoan ||
            (request.soTienHoan !== null &&
              request.soTienHoan !== undefined &&
              request.soTienHoan > 0)) && (
            <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
              <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                <Landmark size={18} className="text-primary" aria-hidden="true" />
                <h2>Thông tin hoàn tiền</h2>
              </div>
              <dl className="mt-4 grid grid-cols-1 gap-3 text-sm sm:grid-cols-2">
                {request.soTienHoan !== null &&
                  request.soTienHoan !== undefined &&
                  request.soTienHoan > 0 && (
                    <div>
                      <dt className="text-xs text-slate-500">Số tiền hoàn</dt>
                      <dd className="mt-0.5 font-bold text-primary">
                        {formatVND(request.soTienHoan)}
                      </dd>
                    </div>
                  )}
                {request.tenNganHang && (
                  <div>
                    <dt className="text-xs text-slate-500">Ngân hàng</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {request.tenNganHang}
                    </dd>
                  </div>
                )}
                {request.soTaiKhoan && (
                  <div>
                    <dt className="text-xs text-slate-500">Số tài khoản</dt>
                    <dd className="mt-0.5 font-mono font-semibold text-slate-900">
                      {request.soTaiKhoan}
                    </dd>
                  </div>
                )}
                {request.chuTaiKhoan && (
                  <div>
                    <dt className="text-xs text-slate-500">Chủ tài khoản</dt>
                    <dd className="mt-0.5 font-semibold text-slate-900">
                      {request.chuTaiKhoan}
                    </dd>
                  </div>
                )}
              </dl>
            </section>
          )}

          {request.donHangDoi && (
            <section className="rounded-2xl border border-teal-200 bg-primary-50/40 p-6 shadow-xs">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="space-y-1">
                  <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                    <PackageCheck
                      size={18}
                      className="text-primary"
                      aria-hidden="true"
                    />
                    <h2>Đơn hàng đổi mới đã được tạo</h2>
                  </div>
                  <p className="text-sm text-slate-700">
                    Mã đơn đổi:{" "}
                    <strong className="font-mono text-slate-900">
                      {request.donHangDoi.maDonHang}
                    </strong>{" "}
                    ·{" "}
                    <Badge
                      size="sm"
                      variant={getTrangThaiDonVariant(
                        request.donHangDoi.trangThai
                      )}
                    >
                      {getTrangThaiDonLabel(request.donHangDoi.trangThai)}
                    </Badge>
                  </p>
                </div>
                <Link
                  href={"/orders/" + request.donHangDoi.id}
                  className="inline-flex min-h-10 items-center gap-1.5 rounded-xl bg-primary px-4 py-2 text-sm font-semibold text-white transition hover:bg-primary-dark"
                >
                  <span>Theo dõi đơn đổi</span>
                  <ArrowRight size={15} aria-hidden="true" />
                </Link>
              </div>
            </section>
          )}
        </div>

        <aside className="lg:col-span-4 space-y-6">
          <div className="h-fit rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
            <h2 className="text-base font-bold text-slate-900">
              Tiến trình xử lý
            </h2>
            <ol className="mt-6 space-y-6">
              {steps.map(function (step, index) {
                const isDone: boolean = currentStep >= index && currentStep >= 0;
                return (
                  <li key={step} className="relative flex items-center gap-4">
                    {index < steps.length - 1 && (
                      <span
                        className="absolute left-4 top-8 h-full w-px bg-slate-200"
                        aria-hidden="true"
                      />
                    )}
                    <span
                      className={
                        "relative z-10 flex h-8 w-8 shrink-0 items-center justify-center rounded-full " +
                        (isDone
                          ? "bg-primary text-white"
                          : "bg-slate-100 text-slate-500")
                      }
                    >
                      {isDone ? (
                        <Check size={16} aria-hidden="true" />
                      ) : (
                        <Clock3 size={16} aria-hidden="true" />
                      )}
                    </span>
                    <span
                      className={
                        "text-sm " +
                        (isDone
                          ? "font-semibold text-slate-900"
                          : "text-slate-500")
                      }
                    >
                      {getTrangThaiDoiTraLabel(step)}
                    </span>
                  </li>
                );
              })}
              {request.trangThai === "TU_CHOI" && (
                <li className="flex items-center gap-4">
                  <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-danger-light text-danger">
                    <AlertCircle size={16} aria-hidden="true" />
                  </span>
                  <span className="text-sm font-semibold text-danger">
                    Yêu cầu bị từ chối
                  </span>
                </li>
              )}
            </ol>
          </div>

          {request.maVanDonThuHoi && (
            <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
              <div className="space-y-1">
                <div className="flex items-center gap-2 text-base font-bold text-slate-900">
                  <Truck size={17} className="text-primary" aria-hidden="true" />
                  <h2>Lịch sử vận chuyển thu hồi</h2>
                </div>
                <p className="text-xs text-slate-600">
                  Mã vận đơn:{" "}
                  <span className="font-mono font-semibold text-slate-900">
                    {request.maVanDonThuHoi}
                  </span>
                </p>
              </div>

              {request.lichSuThuHoi && request.lichSuThuHoi.length > 0 ? (
                <ol className="space-y-4">
                  {request.lichSuThuHoi.map(function (entry, idx) {
                    const isLatest =
                      idx === (request.lichSuThuHoi?.length ?? 0) - 1;
                    return (
                      <li
                        key={entry.trangThai + "-" + entry.thoiDiem + "-" + idx}
                        className="relative flex gap-3"
                      >
                        {idx < (request.lichSuThuHoi?.length ?? 0) - 1 && (
                          <span
                            className="absolute left-3.5 top-7 h-full w-px bg-slate-200"
                            aria-hidden="true"
                          />
                        )}
                        <span
                          className={
                            "relative z-10 flex h-7 w-7 shrink-0 items-center justify-center rounded-full " +
                            (isLatest
                              ? "bg-primary text-white"
                              : "bg-slate-100 text-slate-500")
                          }
                        >
                          {isLatest ? (
                            <CheckCircle2 size={14} aria-hidden="true" />
                          ) : (
                            <Clock3 size={14} aria-hidden="true" />
                          )}
                        </span>
                        <div className="min-w-0 flex-1 pb-1">
                          <p
                            className={
                              "text-xs font-semibold " +
                              (isLatest ? "text-slate-900" : "text-slate-700")
                            }
                          >
                            {getTrangThaiThuHoiGhnLabel(entry.trangThai)}
                          </p>
                          {entry.moTa && (
                            <p className="mt-0.5 text-xs text-slate-600 leading-relaxed">
                              {entry.moTa}
                            </p>
                          )}
                          <p className="mt-1 text-[11px] text-slate-500">
                            {formatDateTime(entry.thoiDiem)}
                          </p>
                        </div>
                      </li>
                    );
                  })}
                </ol>
              ) : (
                <p className="text-xs text-slate-600">
                  Trạng thái:{" "}
                  <strong className="text-slate-900">
                    {getTrangThaiThuHoiGhnLabel(request.trangThaiThuHoi)}
                  </strong>
                </p>
              )}
            </div>
          )}
        </aside>
      </div>
    </section>
  );
}
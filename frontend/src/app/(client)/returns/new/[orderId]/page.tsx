"use client";

import Link from "next/link";
import { use, useEffect, useState } from "react";
import { PackageSearch } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { ReturnRequestForm } from "@/features/return/components/return-request-form";
import { layChiTietDonHangApi } from "@/features/order/services/orders.service";
import type { DonHang } from "@/types";

export default function NewReturnPage({
  params,
}: {
  params: Promise<{ orderId: string }>;
}) {
  const { orderId } = use(params);

  const [order, setOrder] = useState<DonHang | null>(null);
  const [dangTai, setDangTai] = useState<boolean>(true);

  useEffect(
    function () {
      async function taiDonHang() {
        if (!orderId) {
          setOrder(null);
          setDangTai(false);
          return;
        }

        setDangTai(true);
        try {
          const duLieu = await layChiTietDonHangApi(orderId);
          setOrder(duLieu);
        } catch {
          setOrder(null);
        } finally {
          setDangTai(false);
        }
      }
      taiDonHang();
    },
    [orderId]
  );

  if (dangTai === true) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-600">
        Đang tải thông tin đơn hàng...
      </section>
    );
  }

  const choPhepDoiTra =
    order !== null &&
    !order.laDonDoiHang &&
    (order.trangThai === "HOAN_THANH" ||
      (order.trangThai === "DANG_VAN_CHUYEN" &&
        (order.trangThaiVanChuyen ?? "").toLowerCase() === "delivered"));

  if (!choPhepDoiTra) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={PackageSearch}
          title="Không thể tạo yêu cầu đổi / trả"
          description="Chỉ có thể tạo yêu cầu đổi/trả cho các đơn hàng đã giao thành công."
          action={
            <Link
              href="/orders"
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Quay lại đơn hàng của tôi
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <section className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Đơn hàng của tôi", href: "/orders" },
          { label: order.maDonHang, href: "/orders/" + order.id },
          { label: "Tạo yêu cầu đổi / trả" },
        ]}
        className="mb-4"
      />
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Hỗ trợ sau mua
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Tạo yêu cầu đổi / trả hàng
      </h1>
      <p className="mt-2 text-sm leading-relaxed text-slate-600">
        Chọn sản phẩm cần hỗ trợ từ đơn <strong>{order.maDonHang}</strong>, số lượng, hình thức đổi sang biến thể mới hoặc trả hàng hoàn tiền.
      </p>

      <ReturnRequestForm order={order} />
    </section>
  );
}
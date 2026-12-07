"use client";

import { useEffect, useMemo, useState } from "react";
import { Eye, RefreshCw } from "lucide-react";
import { toast } from "react-toastify";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Tabs } from "@/components/ui/tabs";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import { AdminOrderDetailModal } from "@/features/order/components/admin-order-detail-modal";
import {
  kiemTraYeuCauHuyDon,
  layTatCaDonHangAdminApi,
} from "@/features/order/services/orders.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
  formatDateTime,
  formatVND,
  getPhuongThucThanhToanLabel,
  getTrangThaiDonLabel,
  getTrangThaiDonVariant,
  getTrangThaiThanhToanLabel,
  getTrangThaiThanhToanVariant,
} from "@/lib/utils";
import type { DonHang } from "@/types";

export default function AdminOrdersPage() {
  const [orders, setOrders] = useState<DonHang[]>([]);
  const [dangTaiDuLieu, setDangTaiDuLieu] = useState<boolean>(true);
  const [statusTab, setStatusTab] = useState<string>("ALL");
  const [selectedOrderId, setSelectedOrderId] = useState<string | null>(null);

  async function taiDanhSachDonHang() {
    setDangTaiDuLieu(true);
    try {
      const duLieu = await layTatCaDonHangAdminApi();
      setOrders(duLieu);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangTaiDuLieu(false);
    }
  }

  useEffect(() => {
    taiDanhSachDonHang();
  }, []);

  const selectedOrder = useMemo(
    () => orders.find((o) => o.id === selectedOrderId) ?? null,
    [orders, selectedOrderId]
  );

  const tabItems = useMemo(
    () => [
      { key: "ALL", label: "Tất cả", count: orders.length },
      {
        key: "CHO_XAC_NHAN",
        label: "Chờ xác nhận",
        count: orders.filter((o) => o.trangThai === "CHO_XAC_NHAN").length,
      },
      {
        key: "DANG_CHUAN_BI",
        label: "Đang chuẩn bị",
        count: orders.filter((o) => o.trangThai === "DANG_CHUAN_BI").length,
      },
      {
        key: "DANG_VAN_CHUYEN",
        label: "Đang vận chuyển",
        count: orders.filter((o) => o.trangThai === "DANG_VAN_CHUYEN").length,
      },
      {
        key: "HOAN_THANH",
        label: "Hoàn thành",
        count: orders.filter((o) => o.trangThai === "HOAN_THANH").length,
      },
      {
        key: "DA_HUY",
        label: "Đã hủy",
        count: orders.filter((o) => o.trangThai === "DA_HUY").length,
      },
    ],
    [orders]
  );

  const filteredOrders = useMemo(
    () =>
      statusTab === "ALL"
        ? orders
        : orders.filter((o) => o.trangThai === statusTab),
    [orders, statusTab]
  );

  const rows = useMemo<AdminTableRow[]>(
    () =>
      filteredOrders.map((order) => {
        const yeuCauHuy = kiemTraYeuCauHuyDon(order);

        return {
          id: order.id,
          searchable: [
            order.maDonHang,
            order.maVanDon ?? "",
            order.tenNguoiNhan,
            order.soDienThoaiNhan,
            order.diaChiGiaoHang,
          ].join(" "),
          cells: [
            <div key="code">
              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() => setSelectedOrderId(order.id)}
                  className="font-semibold text-primary hover:underline text-left"
                >
                  {order.maDonHang}
                </button>
                {order.laDonDoiHang && (
                  <Badge size="sm" variant="info">
                    Đơn đổi hàng
                  </Badge>
                )}
              </div>
              {order.maVanDon && (
                <p className="mt-0.5 font-mono text-[11px] text-slate-600">
                  GHN: {order.maVanDon}
                </p>
              )}
            </div>,
            <div key="customer">
              <p className="font-medium text-slate-900">{order.tenNguoiNhan}</p>
              <p className="mt-0.5 text-xs text-slate-600">
                {order.soDienThoaiNhan}
              </p>
            </div>,
            <span key="date" className="text-slate-700">
              {formatDateTime(order.ngayTao)}
            </span>,
            <span key="amount" className="font-bold text-slate-900">
              {formatVND(order.thanhTien)}
            </span>,
            <div key="payment" className="space-y-1">
              <p className="text-xs font-medium text-slate-800">
                {getPhuongThucThanhToanLabel(
                  order.thanhToan?.phuongThuc ?? "COD"
                )}
              </p>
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
            </div>,
            <div key="status" className="space-y-1">
              <Badge variant={getTrangThaiDonVariant(order.trangThai)} dot>
                {getTrangThaiDonLabel(order.trangThai)}
              </Badge>
              {yeuCauHuy.dangChoDuyetHuy && (
                <div>
                  <Badge size="sm" variant="danger">
                    Khách xin hủy đơn
                  </Badge>
                </div>
              )}
            </div>,
            <Button
              key="action"
              size="xs"
              variant="secondary"
              leftIcon={<Eye size={14} />}
              onClick={() => setSelectedOrderId(order.id)}
            >
              Chi tiết &amp; Xử lý
            </Button>,
          ],
        };
      }),
    [filteredOrders]
  );

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Quản lý đơn hàng
            </h2>
            <Badge variant="primary" size="sm">
              Tổng số: {orders.length} đơn hàng
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Tra cứu thông tin giao hàng, kiểm tra thanh toán, phê duyệt yêu cầu hủy có điều kiện và cập nhật trạng thái đơn.
          </p>
        </div>
        <Button
          variant="outline"
          loading={dangTaiDuLieu}
          leftIcon={<RefreshCw size={15} />}
          onClick={taiDanhSachDonHang}
        >
          Làm mới
        </Button>
      </div>

      <Tabs
        items={tabItems}
        activeKey={statusTab}
        onChange={setStatusTab}
        variant="pills"
        ariaLabel="Lọc đơn hàng theo trạng thái"
      />

      <AdminDataTable
        columns={[
          "Mã đơn hàng",
          "Người nhận",
          "Ngày đặt",
          "Thành tiền",
          "Thanh toán",
          "Trạng thái",
          "Thao tác",
        ]}
        rows={rows}
        searchPlaceholder="Tìm mã đơn, tên người nhận, số điện thoại..."
      />

      <AdminOrderDetailModal
        order={selectedOrder}
        onClose={() => setSelectedOrderId(null)}
        onOrderUpdated={(updatedOrder) => {
          setOrders((prev) =>
            prev.map((o) => (o.id === updatedOrder.id ? updatedOrder : o))
          );
        }}
      />
    </div>
  );
}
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
import { AdminReturnDetailModal } from "@/features/return/components/admin-return-detail-modal";
import { layTatCaDoiTraAdminApi } from "@/features/return/services/returns.service";
import {
  layDanhSachNguoiDungAdminApi,
  type NguoiDungAdmin,
} from "@/features/user/services/users.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import {
  formatDate,
  getLoaiDoiTraLabel,
  getTrangThaiDoiTraLabel,
  getTrangThaiDoiTraVariant,
} from "@/lib/utils";
import type { YeuCauDoiTra } from "@/types";

export default function AdminReturnsPage() {
  const [requests, setRequests] = useState<YeuCauDoiTra[]>([]);
  const [staffMembers, setStaffMembers] = useState<NguoiDungAdmin[]>([]);
  const [dangTaiDuLieu, setDangTaiDuLieu] = useState<boolean>(true);
  const [statusTab, setStatusTab] = useState<string>("ALL");
  const [selectedRequestId, setSelectedRequestId] = useState<string | null>(
    null
  );

  async function taiDuLieuDoiTra() {
    setDangTaiDuLieu(true);
    try {
      const dsYeuCau = await layTatCaDoiTraAdminApi();
      setRequests(dsYeuCau);

      try {
        const dsUser = await layDanhSachNguoiDungAdminApi();
        setStaffMembers(
          dsUser.filter(
            (u) =>
              u.vaiTro === "QUAN_TRI_VIEN" || u.vaiTro === "NHAN_VIEN"
          )
        );
      } catch {
        // Nếu người đăng nhập là Nhân viên (không gọi được API /users/admin/all của Quản trị viên) thì bỏ qua
      }
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangTaiDuLieu(false);
    }
  }

  useEffect(() => {
    taiDuLieuDoiTra();
  }, []);

  const selectedRequest = useMemo(
    () => requests.find((r) => r.id === selectedRequestId) ?? null,
    [requests, selectedRequestId]
  );

  function handleUpdatedRequest(updated: YeuCauDoiTra) {
    setRequests((prev) =>
      prev.map((item) => (item.id === updated.id ? updated : item))
    );
  }

  const tabItems = useMemo(
    () => [
      { key: "ALL", label: "Tất cả", count: requests.length },
      {
        key: "CHO_DUYET",
        label: "Chờ duyệt",
        count: requests.filter((r) => r.trangThai === "CHO_DUYET").length,
      },
      {
        key: "DA_PHE_DUYET",
        label: "Đã phê duyệt",
        count: requests.filter((r) => r.trangThai === "DA_PHE_DUYET").length,
      },
      {
        key: "DANG_XU_LY",
        label: "Đang xử lý",
        count: requests.filter((r) => r.trangThai === "DANG_XU_LY").length,
      },
      {
        key: "HOAN_TAT",
        label: "Hoàn tất",
        count: requests.filter((r) => r.trangThai === "HOAN_TAT").length,
      },
      {
        key: "TU_CHOI",
        label: "Từ chối",
        count: requests.filter((r) => r.trangThai === "TU_CHOI").length,
      },
    ],
    [requests]
  );

  const filteredRequests = useMemo(() => {
    if (statusTab === "ALL") return requests;
    return requests.filter((r) => r.trangThai === statusTab);
  }, [requests, statusTab]);

  const rows = useMemo<AdminTableRow[]>(() => {
    return filteredRequests.map((request) => {
      const customerName =
        request.nguoiDung?.hoTen ??
        request.donHang?.tenNguoiNhan ??
        "Khách hàng";

      return {
        id: request.id,
        searchable: `${request.id} ${request.donHang?.maDonHang ?? ""} ${request.lyDo} ${customerName} ${request.nhanVienXuLy?.hoTen ?? ""}`,
        cells: [
          <div key="req">
            <button
              type="button"
              onClick={() => setSelectedRequestId(request.id)}
              className="font-semibold text-primary hover:underline"
            >
              #{request.id.slice(0, 8).toUpperCase()}
            </button>
            <p className="mt-0.5 text-xs text-slate-600">
              Đơn: {request.donHang?.maDonHang ?? "—"}
            </p>
          </div>,
          <span key="customer" className="font-medium text-slate-900">
            {customerName}
          </span>,
          <div key="types" className="flex flex-wrap gap-1">
            {request.chiTiet?.map((line) => (
              <Badge
                key={line.id}
                size="sm"
                variant={line.loai === "DOI_HANG" ? "info" : "warning"}
              >
                {getLoaiDoiTraLabel(line.loai)}
              </Badge>
            ))}
          </div>,
          <p
            key="reason"
            className="max-w-60 truncate text-slate-700"
            title={request.lyDo}
          >
            {request.lyDo}
          </p>,
          <span key="staff" className="text-slate-700">
            {request.nhanVienXuLy?.hoTen ?? (
              <span className="text-xs italic text-slate-500">
                Chưa phân công
              </span>
            )}
          </span>,
          <Badge
            key="status"
            variant={getTrangThaiDoiTraVariant(request.trangThai)}
            dot
          >
            {getTrangThaiDoiTraLabel(request.trangThai)}
          </Badge>,
          <span key="date" className="text-slate-700">
            {formatDate(request.ngayTao)}
          </span>,
          <Button
            key="action"
            size="xs"
            variant="secondary"
            leftIcon={<Eye size={14} />}
            onClick={() => setSelectedRequestId(request.id)}
          >
            Xử lý
          </Button>,
        ],
      };
    });
  }, [filteredRequests]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Yêu cầu đổi / trả hàng
            </h2>
            <Badge variant="primary" size="sm">
              Tổng số: {requests.length} yêu cầu
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Kiểm tra lý do, hình ảnh minh chứng, biến thể đổi mới, phân công nhân viên phụ trách và phản hồi cho khách hàng.
          </p>
        </div>
        <Button
          variant="outline"
          loading={dangTaiDuLieu}
          leftIcon={<RefreshCw size={15} />}
          onClick={taiDuLieuDoiTra}
        >
          Làm mới
        </Button>
      </div>

      <Tabs
        items={tabItems}
        activeKey={statusTab}
        onChange={setStatusTab}
        variant="pills"
        ariaLabel="Lọc yêu cầu đổi trả theo trạng thái"
      />

      <AdminDataTable
        columns={[
          "Mã yêu cầu",
          "Khách hàng",
          "Hình thức",
          "Lý do",
          "Nhân viên xử lý",
          "Trạng thái",
          "Ngày gửi",
          "Thao tác",
        ]}
        rows={rows}
        searchPlaceholder="Tìm mã yêu cầu, mã đơn hàng, tên khách hoặc lý do..."
      />

      <AdminReturnDetailModal
        selectedRequest={selectedRequest}
        staffMembers={staffMembers}
        onClose={() => setSelectedRequestId(null)}
        onUpdated={handleUpdatedRequest}
      />
    </div>
  );
}
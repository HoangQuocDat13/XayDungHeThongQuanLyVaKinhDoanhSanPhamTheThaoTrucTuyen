"use client";

import Image from "next/image";
import { Building2, ExternalLink, FileText, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Modal } from "@/components/ui/modal";
import {
  formatDateTime,
  formatVND,
  isConfiguredImageHost,
} from "@/lib/utils";
import type { PhieuNhapKho } from "@/types";

interface AdminReceiptDetailModalProps {
  receipt: PhieuNhapKho | null;
  onClose: () => void;
}

export function AdminReceiptDetailModal({
  receipt,
  onClose,
}: AdminReceiptDetailModalProps) {
  return (
    <Modal
      open={Boolean(receipt)}
      onClose={onClose}
      size="xl"
      title={receipt ? `Phiếu nhập kho ${receipt.maPhieuNhap}` : "Chi tiết phiếu nhập"}
      description={
        receipt ? `Lập lúc ${formatDateTime(receipt.ngayNhap)}` : undefined
      }
    >
      {receipt && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <Building2 size={14} className="text-primary" />
                <span>Nhà cung cấp</span>
              </div>
              <p className="font-bold text-slate-900">
                {receipt.nhaCungCap?.ten ?? "—"}
              </p>
              {receipt.nhaCungCap?.maSoThue && (
                <p className="text-xs text-slate-700">
                  Mã số thuế:{" "}
                  <span className="font-mono font-semibold">
                    {receipt.nhaCungCap.maSoThue}
                  </span>
                </p>
              )}
              {receipt.nhaCungCap?.soDienThoai && (
                <p className="text-xs text-slate-600">
                  SĐT: {receipt.nhaCungCap.soDienThoai}
                </p>
              )}
              {receipt.nhaCungCap?.diaChi && (
                <p className="text-xs text-slate-600">
                  Địa chỉ: {receipt.nhaCungCap.diaChi}
                </p>
              )}
            </div>

            <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-1.5 text-sm">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-slate-600">
                <FileText size={14} className="text-primary" />
                <span>Chứng từ &amp; Nhân viên tiếp nhận</span>
              </div>
              <p className="text-xs text-slate-700">
                Số hóa đơn GTGT:{" "}
                <strong className="font-mono text-slate-900">
                  {receipt.soHoaDon ?? "—"}
                </strong>
              </p>
              <p className="flex items-center gap-1.5 text-xs text-slate-700">
                <User size={13} className="text-slate-400" />
                <span>
                  Nhân viên lập:{" "}
                  <strong>{receipt.nhanVien?.hoTen ?? "Quản trị viên"}</strong>
                </span>
              </p>
              {receipt.ghiChu && (
                <p className="text-xs text-slate-600">
                  Ghi chú: {receipt.ghiChu}
                </p>
              )}
            </div>
          </div>

          {receipt.anhChungTu && (
            <div className="rounded-2xl border border-slate-200 p-4 space-y-2">
              <h3 className="text-xs font-semibold uppercase tracking-wider text-slate-600">
                Ảnh hóa đơn / Chứng từ gốc
              </h3>
              <a
                href={receipt.anhChungTu}
                target="_blank"
                rel="noreferrer"
                className="group relative inline-block h-36 w-52 overflow-hidden rounded-xl border border-slate-200 bg-slate-100"
              >
                <Image
                  src={receipt.anhChungTu}
                  alt={`Chứng từ ${receipt.soHoaDon ?? receipt.maPhieuNhap}`}
                  fill
                  sizes="208px"
                  unoptimized={!isConfiguredImageHost(receipt.anhChungTu)}
                  className="object-cover transition-transform group-hover:scale-105"
                />
                <span className="absolute right-2 top-2 inline-flex items-center gap-1 rounded-lg bg-slate-900/75 px-2 py-1 text-[11px] font-medium text-white">
                  <ExternalLink size={12} />
                  <span>Xem ảnh gốc</span>
                </span>
              </a>
            </div>
          )}

          <div className="space-y-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Danh sách biến thể đã nhập ({receipt.chiTiet?.length ?? 0})
            </h3>
            <div className="overflow-x-auto rounded-2xl border border-slate-200">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Sản phẩm / Biến thể</th>
                    <th className="px-4 py-3 text-center">Số lượng</th>
                    <th className="px-4 py-3 text-right">Đơn giá nhập</th>
                    <th className="px-4 py-3 text-right">Thành tiền</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {receipt.chiTiet?.map((ct) => (
                    <tr key={ct.id}>
                      <td className="px-4 py-3">
                        <p className="font-semibold text-slate-900">
                          {ct.bienThe?.sanPham?.ten ?? "Sản phẩm thể thao"}
                        </p>
                        <p className="text-xs text-slate-600">
                          SKU:{" "}
                          <span className="font-mono">{ct.bienThe?.sku}</span> ·
                          Màu {ct.bienThe?.mauSac} · Cỡ {ct.bienThe?.kichCo}
                        </p>
                      </td>
                      <td className="px-4 py-3 text-center font-semibold text-slate-900">
                        +{ct.soLuong}
                      </td>
                      <td className="px-4 py-3 text-right text-slate-700">
                        {formatVND(ct.donGiaNhap)}
                      </td>
                      <td className="px-4 py-3 text-right font-bold text-slate-900">
                        {formatVND(ct.soLuong * ct.donGiaNhap)}
                      </td>
                    </tr>
                  ))}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50/70">
                  <tr>
                    <td
                      colSpan={3}
                      className="px-4 py-3 text-right text-sm font-bold text-slate-900"
                    >
                      Tổng giá trị phiếu nhập
                    </td>
                    <td className="px-4 py-3 text-right text-base font-bold text-primary">
                      {formatVND(receipt.tongTienNhap)}
                    </td>
                  </tr>
                </tfoot>
              </table>
            </div>
          </div>

          <div className="flex justify-end">
            <Button variant="secondary" onClick={onClose}>
              Đóng
            </Button>
          </div>
        </div>
      )}
    </Modal>
  );
}

"use client";

import { useEffect, useState } from "react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import {
  capNhatNhaCungCapApi,
  taoNhaCungCapApi,
} from "@/features/inventory/services/inventory.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import type { NhaCungCap } from "@/types";

interface AdminSupplierModalProps {
  open: boolean;
  editingSupplier: NhaCungCap | null;
  onClose: () => void;
  onSaved: (supplier: NhaCungCap, isEdit: boolean) => void;
}

export function AdminSupplierModal({
  open,
  editingSupplier,
  onClose,
  onSaved,
}: AdminSupplierModalProps) {
  const [ten, setTen] = useState("");
  const [maSoThue, setMaSoThue] = useState("");
  const [soDienThoai, setSoDienThoai] = useState("");
  const [email, setEmail] = useState("");
  const [diaChi, setDiaChi] = useState("");
  const [ghiChu, setGhiChu] = useState("");
  const [kichHoat, setKichHoat] = useState(true);
  const [dangLuu, setDangLuu] = useState(false);

  useEffect(() => {
    if (!open) return;
    if (editingSupplier) {
      setTen(editingSupplier.ten);
      setMaSoThue(editingSupplier.maSoThue ?? "");
      setSoDienThoai(editingSupplier.soDienThoai ?? "");
      setEmail(editingSupplier.email ?? "");
      setDiaChi(editingSupplier.diaChi ?? "");
      setGhiChu(editingSupplier.ghiChu ?? "");
      setKichHoat(editingSupplier.kichHoat);
    } else {
      setTen("");
      setMaSoThue("");
      setSoDienThoai("");
      setEmail("");
      setDiaChi("");
      setGhiChu("");
      setKichHoat(true);
    }
  }, [open, editingSupplier]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!ten.trim()) {
      toast.error("Vui lòng nhập tên nhà cung cấp.");
      return;
    }

    setDangLuu(true);
    try {
      const payload = {
        ten: ten.trim(),
        maSoThue: maSoThue.trim() || undefined,
        soDienThoai: soDienThoai.trim() || undefined,
        email: email.trim() || undefined,
        diaChi: diaChi.trim() || undefined,
        ghiChu: ghiChu.trim() || undefined,
        kichHoat,
      };

      if (editingSupplier) {
        const res = await capNhatNhaCungCapApi(editingSupplier.id, payload);
        toast.success(res.thongBao);
        onSaved(res.duLieu, true);
      } else {
        const res = await taoNhaCungCapApi(payload);
        toast.success(res.thongBao);
        onSaved(res.duLieu, false);
      }
      onClose();
    } catch (error: unknown) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangLuu(false);
    }
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      size="lg"
      title={
        editingSupplier ? "Chỉnh sửa nhà cung cấp" : "Thêm nhà cung cấp mới"
      }
      description="Khai báo thông tin nhà phân phối và mã số thuế để đối chiếu chứng từ khi nhập kho."
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <Input
          label="Tên nhà cung cấp / Nhà phân phối"
          required
          value={ten}
          onChange={(e) => setTen(e.target.value)}
          placeholder="VD: Công ty TNHH Phân phối Thể thao Việt Nam"
        />

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Mã số thuế"
            value={maSoThue}
            onChange={(e) => setMaSoThue(e.target.value)}
            placeholder="VD: 0301245678"
          />
          <Input
            label="Số điện thoại"
            value={soDienThoai}
            onChange={(e) => setSoDienThoai(e.target.value)}
            placeholder="VD: 02838221199"
          />
        </div>

        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Input
            label="Email liên hệ"
            type="email"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="VD: supply@company.vn"
          />
          <Input
            label="Địa chỉ"
            value={diaChi}
            onChange={(e) => setDiaChi(e.target.value)}
            placeholder="Số nhà, đường, quận/huyện, tỉnh/thành"
          />
        </div>

        <Textarea
          label="Ghi chú"
          rows={2}
          value={ghiChu}
          onChange={(e) => setGhiChu(e.target.value)}
          placeholder="VD: Nhà phân phối chính hãng có đầy đủ hóa đơn GTGT và CO/CQ..."
        />

        {editingSupplier && (
          <Checkbox
            checked={kichHoat}
            onChange={(e) => setKichHoat(e.target.checked)}
            label="Đang hợp tác (cho phép chọn khi lập phiếu nhập kho)"
          />
        )}

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Hủy
          </Button>
          <Button type="submit" loading={dangLuu}>
            {editingSupplier ? "Lưu thay đổi" : "Thêm nhà cung cấp"}
          </Button>
        </div>
      </form>
    </Modal>
  );
}

"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { Plus, Search, Trash2, Upload } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { taoPhieuNhapKhoApi } from "@/features/inventory/services/inventory.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatVND } from "@/lib/utils";
import type { NhaCungCap, PhieuNhapKho, SanPham } from "@/types";

interface AdminImportReceiptModalProps {
  open: boolean;
  suppliers: NhaCungCap[];
  products: SanPham[];
  onClose: () => void;
  onCreated: (receipt: PhieuNhapKho) => void;
}

interface FlatVariantOption {
  bienTheId: string;
  sku: string;
  tenSanPham: string;
  mauSac: string;
  kichCo: string;
  soLuongTon: number;
  giaBan: number;
}

interface ReceiptLineState {
  bienTheId: string;
  sku: string;
  tenSanPham: string;
  mauSac: string;
  kichCo: string;
  soLuongTonHienTai: number;
  soLuong: string;
  donGiaNhap: string;
}

export function AdminImportReceiptModal({
  open,
  suppliers,
  products,
  onClose,
  onCreated,
}: AdminImportReceiptModalProps) {
  const activeSuppliers = useMemo(
    () => suppliers.filter((s) => s.kichHoat),
    [suppliers]
  );

  const [nhaCungCapId, setNhaCungCapId] = useState("");
  const [soHoaDon, setSoHoaDon] = useState("");
  const [ghiChu, setGhiChu] = useState("");
  const [fileChungTu, setFileChungTu] = useState<File | null>(null);
  const [anhXemTruoc, setAnhXemTruoc] = useState<string | null>(null);

  const [tuKhoaTim, setTuKhoaTim] = useState("");
  const [selectedVariantId, setSelectedVariantId] = useState("");
  const [lines, setLines] = useState<ReceiptLineState[]>([]);
  const [dangLuu, setDangLuu] = useState(false);

  const allVariants = useMemo<FlatVariantOption[]>(() => {
    if (!nhaCungCapId) return [];
    const list: FlatVariantOption[] = [];
    for (const sp of products) {
      if (sp.nhaCungCapId !== nhaCungCapId) continue;
      for (const bt of sp.bienThe ?? []) {
        list.push({
          bienTheId: bt.id,
          sku: bt.sku,
          tenSanPham: sp.ten,
          mauSac: bt.mauSac,
          kichCo: bt.kichCo,
          soLuongTon: bt.soLuongTon,
          giaBan: Number(bt.gia ?? 0),
        });
      }
    }
    return list;
  }, [products, nhaCungCapId]);

  const filteredVariants = useMemo(() => {
    const q = tuKhoaTim.trim().toLowerCase();
    const chosenIds = new Set(lines.map((l) => l.bienTheId));
    return allVariants.filter((v) => {
      if (chosenIds.has(v.bienTheId)) return false;
      if (!q) return true;
      return (
        v.sku.toLowerCase().includes(q) ||
        v.tenSanPham.toLowerCase().includes(q) ||
        v.mauSac.toLowerCase().includes(q) ||
        v.kichCo.toLowerCase().includes(q)
      );
    });
  }, [allVariants, lines, tuKhoaTim]);

  useEffect(() => {
    if (!open) return;
    setNhaCungCapId(activeSuppliers[0]?.id ?? "");
    setSoHoaDon("");
    setGhiChu("");
    setFileChungTu(null);
    setAnhXemTruoc(null);
    setTuKhoaTim("");
    setSelectedVariantId("");
    setLines([]);
  }, [open, activeSuppliers]);

  useEffect(() => {
    if (
      filteredVariants.length > 0 &&
      !filteredVariants.some((v) => v.bienTheId === selectedVariantId)
    ) {
      setSelectedVariantId(filteredVariants[0].bienTheId);
    } else if (filteredVariants.length === 0 && selectedVariantId !== "") {
      setSelectedVariantId("");
    }
  }, [filteredVariants, selectedVariantId]);

  function handleAddVariantLine() {
    if (!selectedVariantId) return;
    const found = allVariants.find((v) => v.bienTheId === selectedVariantId);
    if (!found) return;

    const giaNhapGoiY = Math.round((found.giaBan * 0.7) / 1000) * 1000;
    setLines((prev) => [
      ...prev,
      {
        bienTheId: found.bienTheId,
        sku: found.sku,
        tenSanPham: found.tenSanPham,
        mauSac: found.mauSac,
        kichCo: found.kichCo,
        soLuongTonHienTai: found.soLuongTon,
        soLuong: "10",
        donGiaNhap: String(Math.max(0, giaNhapGoiY)),
      },
    ]);
  }

  function handleRemoveLine(bienTheId: string) {
    setLines((prev) => prev.filter((l) => l.bienTheId !== bienTheId));
  }

  function handleUpdateLine(
    bienTheId: string,
    field: "soLuong" | "donGiaNhap",
    value: string
  ) {
    setLines((prev) =>
      prev.map((l) => (l.bienTheId === bienTheId ? { ...l, [field]: value } : l))
    );
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setFileChungTu(file);
    setAnhXemTruoc(URL.createObjectURL(file));
  }

  const tongTienNhap = useMemo(() => {
    return lines.reduce((sum, l) => {
      const sl = Math.max(0, Number(l.soLuong) || 0);
      const gia = Math.max(0, Number(l.donGiaNhap) || 0);
      return sum + sl * gia;
    }, 0);
  }, [lines]);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();

    if (!nhaCungCapId) {
      toast.error("Vui lòng chọn nhà cung cấp.");
      return;
    }
    if (!soHoaDon.trim()) {
      toast.error("Vui lòng nhập số hóa đơn GTGT hoặc số chứng từ.");
      return;
    }
    if (lines.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 biến thể sản phẩm để nhập kho.");
      return;
    }

    const chiTiet = [];
    for (const l of lines) {
      const soLuong = Number(l.soLuong);
      const donGiaNhap = Number(l.donGiaNhap);
      if (!Number.isInteger(soLuong) || soLuong < 1) {
        toast.error(`Số lượng nhập của ${l.sku} phải là số nguyên lớn hơn 0.`);
        return;
      }
      if (!Number.isFinite(donGiaNhap) || donGiaNhap < 0) {
        toast.error(`Đơn giá nhập của ${l.sku} không hợp lệ.`);
        return;
      }
      chiTiet.push({
        bienTheId: l.bienTheId,
        soLuong,
        donGiaNhap: Math.round(donGiaNhap),
      });
    }

    setDangLuu(true);
    try {
      const res = await taoPhieuNhapKhoApi({
        nhaCungCapId,
        soHoaDon: soHoaDon.trim(),
        ghiChu: ghiChu.trim() || undefined,
        fileChungTu,
        chiTiet,
      });
      toast.success(res.thongBao);
      onCreated(res.duLieu);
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
      size="xl"
      title="Lập phiếu nhập kho"
      description="Chọn nhà cung cấp, đính kèm số/ảnh hóa đơn GTGT và chọn các biến thể sản phẩm nhập về kho."
    >
      <form onSubmit={handleSubmit} className="space-y-5">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Select
            label="Nhà cung cấp / Nhà phân phối"
            required
            value={nhaCungCapId}
            onChange={(e) => {
              const nextId = e.target.value;
              setNhaCungCapId(nextId);
              if (lines.length > 0) {
                setLines([]);
                toast.info(
                  "Đã làm mới danh sách biến thể theo nhà cung cấp vừa chọn."
                );
              }
              setTuKhoaTim("");
            }}
            options={
              activeSuppliers.length > 0
                ? activeSuppliers.map((s) => ({
                    value: s.id,
                    label: s.maSoThue ? `${s.ten} (MST: ${s.maSoThue})` : s.ten,
                  }))
                : [{ value: "", label: "Chưa có nhà cung cấp hoạt động" }]
            }
          />
          <Input
            label="Số hóa đơn GTGT / Số chứng từ"
            required
            value={soHoaDon}
            onChange={(e) => setSoHoaDon(e.target.value)}
            placeholder="VD: HD-GTGT-0004521"
          />
        </div>

        {/* Chọn nhanh biến thể sản phẩm có sẵn trong hệ thống */}
        <div className="rounded-2xl border border-slate-200 bg-slate-50/70 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <h3 className="text-sm font-semibold text-slate-900">
              Chọn biến thể sản phẩm nhập kho
            </h3>
            <span className="text-xs text-slate-500">
              Chỉ hiển thị các sản phẩm thuộc nhà cung cấp đã chọn ({allVariants.length} biến thể)
            </span>
          </div>

          {allVariants.length === 0 && nhaCungCapId && (
            <p className="rounded-xl border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-900">
              Nhà cung cấp này hiện chưa có sản phẩm nào được gán. Vui lòng gán nhà cung cấp cho sản phẩm tại mục <strong>Sản phẩm &amp; Biến thể</strong> trước khi lập phiếu nhập.
            </p>
          )}

          <div className="grid grid-cols-1 gap-3 md:grid-cols-12 md:items-end">
            <div className="md:col-span-4">
              <Input
                label="Tìm nhanh theo tên hoặc SKU"
                value={tuKhoaTim}
                onChange={(e) => setTuKhoaTim(e.target.value)}
                placeholder="Gõ tên giày, vợt hoặc mã SKU..."
                leftIcon={<Search size={15} />}
              />
            </div>
            <div className="md:col-span-6">
              <Select
                label="Chọn biến thể"
                value={selectedVariantId}
                onChange={(e) => setSelectedVariantId(e.target.value)}
                options={
                  filteredVariants.length > 0
                    ? filteredVariants.map((v) => ({
                        value: v.bienTheId,
                        label: `${v.sku} — ${v.tenSanPham} (${v.mauSac} · Cỡ ${v.kichCo} · Tồn: ${v.soLuongTon})`,
                      }))
                    : [{ value: "", label: "Không còn biến thể phù hợp" }]
                }
              />
            </div>
            <div className="md:col-span-2">
              <Button
                type="button"
                fullWidth
                disabled={!selectedVariantId}
                leftIcon={<Plus size={15} />}
                onClick={handleAddVariantLine}
              >
                Thêm
              </Button>
            </div>
          </div>

          {lines.length > 0 && (
            <div className="mt-3 overflow-x-auto rounded-xl border border-slate-200 bg-white">
              <table className="w-full text-left text-sm">
                <thead className="border-b border-slate-100 bg-slate-50 text-xs font-semibold text-slate-600">
                  <tr>
                    <th className="px-3 py-2.5">Sản phẩm / Biến thể</th>
                    <th className="px-3 py-2.5 w-28">Số lượng</th>
                    <th className="px-3 py-2.5 w-40">Đơn giá nhập (đ)</th>
                    <th className="px-3 py-2.5 text-right w-32">Thành tiền</th>
                    <th className="px-2 py-2.5 w-10"></th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {lines.map((line) => {
                    const thanhTien =
                      (Math.max(0, Number(line.soLuong) || 0)) *
                      (Math.max(0, Number(line.donGiaNhap) || 0));
                    return (
                      <tr key={line.bienTheId}>
                        <td className="px-3 py-2.5">
                          <p className="font-semibold text-slate-900">
                            {line.tenSanPham}
                          </p>
                          <p className="text-xs text-slate-600">
                            SKU: <span className="font-mono">{line.sku}</span> ·
                            Màu {line.mauSac} · Cỡ {line.kichCo} (Tồn hiện tại:{" "}
                            {line.soLuongTonHienTai})
                          </p>
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={1}
                            value={line.soLuong}
                            onChange={(e) =>
                              handleUpdateLine(
                                line.bienTheId,
                                "soLuong",
                                e.target.value
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2.5">
                          <input
                            type="number"
                            min={0}
                            step={1000}
                            value={line.donGiaNhap}
                            onChange={(e) =>
                              handleUpdateLine(
                                line.bienTheId,
                                "donGiaNhap",
                                e.target.value
                              )
                            }
                            className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-sm font-medium text-slate-900 focus:border-primary focus:outline-none"
                          />
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-slate-900">
                          {formatVND(thanhTien)}
                        </td>
                        <td className="px-2 py-2.5 text-right">
                          <button
                            type="button"
                            onClick={() => handleRemoveLine(line.bienTheId)}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-slate-400 hover:bg-red-50 hover:text-danger"
                            aria-label="Xóa dòng"
                          >
                            <Trash2 size={15} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
                <tfoot className="border-t border-slate-200 bg-slate-50/70">
                  <tr>
                    <td
                      colSpan={3}
                      className="px-3 py-2.5 text-right text-sm font-bold text-slate-900"
                    >
                      Tổng giá trị lô nhập ({lines.length} biến thể)
                    </td>
                    <td className="px-3 py-2.5 text-right text-base font-bold text-primary">
                      {formatVND(tongTienNhap)}
                    </td>
                    <td />
                  </tr>
                </tfoot>
              </table>
            </div>
          )}
        </div>

        {/* Ảnh hóa đơn / chứng từ + Ghi chú */}
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="invoice-proof"
              className="mb-1.5 block text-sm font-medium text-slate-800"
            >
              Ảnh hóa đơn GTGT / Chứng từ CO-CQ (tùy chọn)
            </label>
            <label
              htmlFor="invoice-proof"
              className="flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-4 text-center transition hover:border-primary hover:bg-primary-50/40"
            >
              <Upload size={18} className="text-primary" aria-hidden="true" />
              <span className="text-xs font-medium text-slate-700">
                Chọn ảnh hóa đơn chứng từ (JPG, PNG, WEBP)
              </span>
              <input
                id="invoice-proof"
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleFileChange}
                className="sr-only"
              />
            </label>
            {anhXemTruoc && (
              <div className="mt-2 flex items-center gap-3">
                <div className="relative h-14 w-14 overflow-hidden rounded-lg border border-slate-200">
                  <Image
                    src={anhXemTruoc}
                    alt="Xem trước hóa đơn"
                    fill
                    unoptimized
                    className="object-cover"
                  />
                </div>
                <span className="truncate text-xs font-medium text-primary">
                  {fileChungTu?.name}
                </span>
              </div>
            )}
          </div>

          <Textarea
            label="Ghi chú nhập kho"
            rows={4}
            value={ghiChu}
            onChange={(e) => setGhiChu(e.target.value)}
            placeholder="VD: Đã kiểm đếm đủ số lượng, nguyên hộp tem mác chính hãng..."
          />
        </div>

        <div className="flex justify-end gap-2 pt-2">
          <Button type="button" variant="secondary" onClick={onClose}>
            Đóng
          </Button>
          <Button
            type="submit"
            loading={dangLuu}
            disabled={activeSuppliers.length === 0 || lines.length === 0}
          >
            Xác nhận nhập kho
          </Button>
        </div>
      </form>
    </Modal>
  );
}

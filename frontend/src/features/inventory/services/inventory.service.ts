import { axiosClient } from "@/lib/axios-client";
import type { NhaCungCap, PhieuNhapKho } from "@/types";

export interface ThamSoNhaCungCap {
  ten: string;
  maSoThue?: string;
  soDienThoai?: string;
  email?: string;
  diaChi?: string;
  ghiChu?: string;
  kichHoat?: boolean;
}

export interface DongChiTietPhieuNhapInput {
  bienTheId: string;
  soLuong: number;
  donGiaNhap: number;
}

export interface ThamSoTaoPhieuNhap {
  nhaCungCapId: string;
  soHoaDon: string;
  ghiChu?: string;
  fileChungTu?: File | null;
  chiTiet: DongChiTietPhieuNhapInput[];
}

export async function layDanhSachNhaCungCapApi(): Promise<NhaCungCap[]> {
  const res = await axiosClient.get<NhaCungCap[]>("/inventory/suppliers");
  return res.data;
}

export async function taoNhaCungCapApi(
  duLieu: ThamSoNhaCungCap
): Promise<{ thongBao: string; duLieu: NhaCungCap }> {
  const res = await axiosClient.post<{ thongBao: string; duLieu: NhaCungCap }>(
    "/inventory/suppliers",
    duLieu
  );
  return res.data;
}

export async function capNhatNhaCungCapApi(
  id: string,
  duLieu: Partial<ThamSoNhaCungCap>
): Promise<{ thongBao: string; duLieu: NhaCungCap }> {
  const res = await axiosClient.patch<{ thongBao: string; duLieu: NhaCungCap }>(
    `/inventory/suppliers/${id}`,
    duLieu
  );
  return res.data;
}

export async function xoaNhaCungCapApi(
  id: string
): Promise<{ thongBao: string }> {
  const res = await axiosClient.delete<{ thongBao: string }>(
    `/inventory/suppliers/${id}`
  );
  return res.data;
}

export async function layDanhSachPhieuNhapKhoApi(): Promise<PhieuNhapKho[]> {
  const res = await axiosClient.get<PhieuNhapKho[]>("/inventory/receipts");
  return res.data;
}

export async function taoPhieuNhapKhoApi(
  duLieu: ThamSoTaoPhieuNhap
): Promise<{ thongBao: string; duLieu: PhieuNhapKho }> {
  const formData = new FormData();
  formData.append("nhaCungCapId", duLieu.nhaCungCapId);
  formData.append("soHoaDon", duLieu.soHoaDon);
  formData.append("chiTietJson", JSON.stringify(duLieu.chiTiet));

  if (duLieu.ghiChu && duLieu.ghiChu.trim() !== "") {
    formData.append("ghiChu", duLieu.ghiChu.trim());
  }
  if (duLieu.fileChungTu) {
    formData.append("file", duLieu.fileChungTu);
  }

  const res = await axiosClient.post<{ thongBao: string; duLieu: PhieuNhapKho }>(
    "/inventory/receipts",
    formData,
    {
      headers: {
        "Content-Type": "multipart/form-data",
      },
    }
  );
  return res.data;
}

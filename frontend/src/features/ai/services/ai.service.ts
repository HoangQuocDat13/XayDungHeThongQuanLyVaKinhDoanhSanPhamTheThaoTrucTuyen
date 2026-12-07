import { axiosClient } from "@/lib/axios-client";
import type { LoaiSanPham } from "@/types";

export interface TinNhanLichSuGuiLen {
  role: "user" | "assistant";
  content: string;
}

export interface SanPhamGoiYAi {
  id: string;
  ten: string;
  duongDanNgan: string;
  anhDaiDien: string | null;
  thuongHieu: string;
  monTheThao: string;
  loaiSanPham: LoaiSanPham;
  giaHienThi: number;
  giaGoc: number;
  phanTramGiam: number;
  soSaoTrungBinh: number;
  kichCoConHang: string[];
  lyDo: string;
  sizePhuHop: string | null;
}

export interface PhanHoiChatAi {
  cauTraLoi: string;
  sizeDeXuat: string | null;
  sanPhamGoiY: SanPhamGoiYAi[];
  cauHoiGoiY: string[];
  nguonPhanHoi: "GEMINI" | "FALLBACK";
  moHinhSuDung: string;
  daDungHoSoTheChat: boolean;
}

export interface TinNhanHienThiAi {
  id: string;
  role: "user" | "assistant";
  content: string;
  sizeDeXuat?: string | null;
  sanPhamGoiY?: SanPhamGoiYAi[];
  cauHoiGoiY?: string[];
  nguonPhanHoi?: "GEMINI" | "FALLBACK";
  moHinhSuDung?: string;
  thoiGian: string;
}

export async function guiTinNhanTuVanAiApi(
  tinNhan: string,
  lichSu: TinNhanLichSuGuiLen[]
): Promise<PhanHoiChatAi> {
  const response = await axiosClient.post<PhanHoiChatAi>(
    "/ai/chat",
    {
      tinNhan,
      lichSu: lichSu.slice(-8),
    },
    {
      timeout: 35000,
    }
  );
  return response.data;
}

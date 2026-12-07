"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import {
  ArrowUpRight,
  Bot,
  RotateCcw,
  Ruler,
  SendHorizontal,
  Sparkles,
  Star,
  UserRound,
  X,
} from "lucide-react";
import { useAuthStore } from "@/features/auth/store/auth-store";
import {
  guiTinNhanTuVanAiApi,
  type TinNhanHienThiAi,
  type TinNhanLichSuGuiLen,
} from "@/features/ai/services/ai.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { cn, formatVND } from "@/lib/utils";

const SESSION_STORAGE_KEY = "sportzone_ai_chat_history_v1";

const QUICK_PROMPTS: string[] = [
  "Tư vấn giày chạy bộ êm chân dưới 2 triệu",
  "Mình cao 1m72 nặng 68kg mặc áo thể thao size gì?",
  "Gợi ý vợt và giày cầu lông cho người mới chơi",
  "Tìm giày đá bóng sân cỏ nhân tạo bán chạy",
];

function taoLoiChaoBanDau(hoTen?: string | null): TinNhanHienThiAi {
  const loiChaoTen = hoTen ? `Chào ${hoTen}! ` : "Chào bạn! ";
  return {
    id: "welcome-msg",
    role: "assistant",
    content: `${loiChaoTen}Mình là Trợ lý AI của SportZone. Bạn cần tìm giày, quần áo, dụng cụ cho môn Bóng đá, Bóng chuyền, Cầu lông hay Chạy bộ — hoặc muốn tư vấn chọn size theo chiều cao, cân nặng — cứ nhắn cho mình nhé!`,
    cauHoiGoiY: QUICK_PROMPTS,
    thoiGian: new Date().toISOString(),
  };
}

export function AiAdvisorWidget() {
  const user = useAuthStore((state) => state.user);
  const hoSo = user?.nguoiDung;

  const [isOpen, setIsOpen] = useState<boolean>(false);
  const [messages, setMessages] = useState<TinNhanHienThiAi[]>(() => [
    taoLoiChaoBanDau(),
  ]);
  const [inputValue, setInputValue] = useState<string>("");
  const [isSending, setIsSending] = useState<boolean>(false);
  const [hasLoadedSession, setHasLoadedSession] = useState<boolean>(false);

  const messagesEndRef = useRef<HTMLDivElement | null>(null);
  const inputRef = useRef<HTMLInputElement | null>(null);

  // Nạp lịch sử hội thoại tạm từ sessionStorage khi mount
  useEffect(() => {
    if (typeof window === "undefined") return;
    try {
      const saved = window.sessionStorage.getItem(SESSION_STORAGE_KEY);
      if (saved) {
        const parsed = JSON.parse(saved) as TinNhanHienThiAi[];
        if (Array.isArray(parsed) && parsed.length > 0) {
          setMessages(parsed);
          setHasLoadedSession(true);
          return;
        }
      }
    } catch {
      // Bỏ qua nếu dữ liệu lưu tạm bị lỗi định dạng
    }
    setMessages([taoLoiChaoBanDau(hoSo?.hoTen)]);
    setHasLoadedSession(true);
  }, []);

  // Lưu lịch sử hội thoại vào sessionStorage mỗi khi danh sách tin nhắn thay đổi
  useEffect(() => {
    if (!hasLoadedSession || typeof window === "undefined") return;
    try {
      window.sessionStorage.setItem(
        SESSION_STORAGE_KEY,
        JSON.stringify(messages.slice(-24))
      );
    } catch {
      // Bỏ qua nếu sessionStorage đầy
    }
  }, [messages, hasLoadedSession]);

  // Tự động cuộn xuống tin nhắn mới nhất khi mở khung chat hoặc có tin nhắn mới
  useEffect(() => {
    if (!isOpen) return;
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, isSending, isOpen]);

  // Focus vào ô nhập khi mở popup
  useEffect(() => {
    if (isOpen) {
      const timer = window.setTimeout(() => {
        inputRef.current?.focus();
      }, 150);
      return () => window.clearTimeout(timer);
    }
  }, [isOpen]);

  const thongTinTheChatTomTat = (() => {
    if (!hoSo) return null;
    const parts: string[] = [];
    if (hoSo.gioiTinh === "NAM") parts.push("Nam");
    if (hoSo.gioiTinh === "NU") parts.push("Nữ");
    if (hoSo.chieuCao) parts.push(`${hoSo.chieuCao}cm`);
    if (hoSo.canNang) parts.push(`${hoSo.canNang}kg`);
    return parts.length > 0 ? parts.join(" • ") : null;
  })();

  function lamMoiHoiThoai() {
    if (isSending) return;
    const initial = [taoLoiChaoBanDau(hoSo?.hoTen)];
    setMessages(initial);
    if (typeof window !== "undefined") {
      window.sessionStorage.removeItem(SESSION_STORAGE_KEY);
    }
  }

  async function guiTinNhan(noiDungRaw: string) {
    const noiDung = noiDungRaw.trim();
    if (!noiDung || isSending) return;

    const userMsg: TinNhanHienThiAi = {
      id: `user-${Date.now()}`,
      role: "user",
      content: noiDung,
      thoiGian: new Date().toISOString(),
    };

    // Chuẩn bị tối đa 8 tin nhắn gần nhất (trừ lời chào hệ thống mặc định)
    const lichSuGuiLen: TinNhanLichSuGuiLen[] = messages
      .filter((m) => m.id !== "welcome-msg")
      .slice(-8)
      .map((m) => ({
        role: m.role,
        content: m.content,
      }));

    setMessages((prev) => [...prev, userMsg]);
    setInputValue("");
    setIsSending(true);

    try {
      const ketQua = await guiTinNhanTuVanAiApi(noiDung, lichSuGuiLen);

      const aiMsg: TinNhanHienThiAi = {
        id: `ai-${Date.now()}`,
        role: "assistant",
        content: ketQua.cauTraLoi,
        sizeDeXuat: ketQua.sizeDeXuat,
        sanPhamGoiY: ketQua.sanPhamGoiY,
        cauHoiGoiY: ketQua.cauHoiGoiY,
        nguonPhanHoi: ketQua.nguonPhanHoi,
        moHinhSuDung: ketQua.moHinhSuDung,
        thoiGian: new Date().toISOString(),
      };

      setMessages((prev) => [...prev, aiMsg]);
    } catch (error) {
      const thongBao = layThongBaoLoiTuBackend(error);
      const errMsg: TinNhanHienThiAi = {
        id: `err-${Date.now()}`,
        role: "assistant",
        content: `Xin lỗi, hiện mình chưa kết nối được tới máy chủ tư vấn (${thongBao}). Bạn vui lòng thử lại sau giây lát nhé!`,
        thoiGian: new Date().toISOString(),
      };
      setMessages((prev) => [...prev, errMsg]);
    } finally {
      setIsSending(false);
    }
  }

  function handleFormSubmit(e: React.FormEvent) {
    e.preventDefault();
    void guiTinNhan(inputValue);
  }

  return (
    <div className="fixed bottom-5 right-5 z-50 flex flex-col items-end">
      {/* Khung Chatbot nổi */}
      {isOpen && (
        <section
          aria-label="Trợ lý AI tư vấn thể thao SportZone"
          className="mb-3 flex h-[min(600px,calc(100vh-6.5rem))] w-[calc(100vw-2rem)] sm:w-[410px] flex-col overflow-hidden rounded-2xl border border-slate-200/90 bg-white shadow-2xl shadow-slate-900/15"
        >
          {/* Header */}
          <div className="flex items-center justify-between gap-2 bg-gradient-to-r from-slate-900 via-teal-900 to-primary px-4 py-3.5 text-white">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-white/15 backdrop-blur-xs">
                <Sparkles size={18} className="text-teal-200" />
              </div>
              <div className="min-w-0">
                <h2 className="truncate text-sm font-bold leading-tight">
                  Trợ lý AI SportZone
                </h2>
                <p className="truncate text-[11px] text-teal-100/90">
                  {thongTinTheChatTomTat
                    ? `Đã đồng bộ hồ sơ: ${thongTinTheChatTomTat}`
                    : "Tư vấn sản phẩm thật & chọn size chuẩn"}
                </p>
              </div>
            </div>

            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={lamMoiHoiThoai}
                disabled={isSending}
                title="Làm mới cuộc trò chuyện"
                aria-label="Làm mới cuộc trò chuyện"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white transition-colors disabled:opacity-50"
              >
                <RotateCcw size={15} />
              </button>
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                title="Đóng hộp chat"
                aria-label="Đóng hộp chat"
                className="inline-flex h-8 w-8 items-center justify-center rounded-lg text-white/80 hover:bg-white/15 hover:text-white transition-colors"
              >
                <X size={17} />
              </button>
            </div>
          </div>

          {/* Gợi ý cập nhật chỉ số nếu đã đăng nhập nhưng chưa có chiều cao/cân nặng */}
          {user && !thongTinTheChatTomTat && (
            <div className="flex items-center justify-between gap-2 border-b border-teal-100 bg-teal-50/70 px-3.5 py-2 text-[11px] text-teal-900">
              <span className="flex items-center gap-1.5">
                <Ruler size={13} className="shrink-0 text-primary" />
                Cập nhật chiều cao/cân nặng để AI tự gợi ý size chuẩn hơn.
              </span>
              <Link
                href="/profile"
                onClick={() => setIsOpen(false)}
                className="shrink-0 font-semibold text-primary hover:underline"
              >
                Cập nhật
              </Link>
            </div>
          )}

          {/* Danh sách tin nhắn */}
          <div className="flex-1 space-y-4 overflow-y-auto bg-slate-50/80 px-3.5 py-4">
            {messages.map((msg, idx) => {
              const isUser = msg.role === "user";
              const isLastMessage = idx === messages.length - 1;

              return (
                <div
                  key={msg.id}
                  className={cn(
                    "flex flex-col gap-2",
                    isUser ? "items-end" : "items-start"
                  )}
                >
                  <div
                    className={cn(
                      "flex max-w-[92%] items-end gap-2",
                      isUser ? "flex-row-reverse" : "flex-row"
                    )}
                  >
                    {/* Avatar mini */}
                    <div
                      className={cn(
                        "flex h-7 w-7 shrink-0 items-center justify-center rounded-full text-xs font-semibold",
                        isUser
                          ? "bg-primary/15 text-primary"
                          : "bg-slate-900 text-teal-300"
                      )}
                    >
                      {isUser ? <UserRound size={14} /> : <Bot size={14} />}
                    </div>

                    {/* Bong bóng nội dung */}
                    <div
                      className={cn(
                        "rounded-2xl px-3.5 py-2.5 text-[13px] leading-relaxed shadow-2xs",
                        isUser
                          ? "rounded-br-md bg-primary text-white"
                          : "rounded-bl-md border border-slate-200/80 bg-white text-slate-800"
                      )}
                    >
                      <p className="whitespace-pre-line">{msg.content}</p>

                      {/* Badge Size đề xuất */}
                      {!isUser && msg.sizeDeXuat && (
                        <div className="mt-2 inline-flex items-center gap-1.5 rounded-lg border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800">
                          <Ruler size={13} className="shrink-0" />
                          <span>Gợi ý kích cỡ: {msg.sizeDeXuat}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Danh sách thẻ sản phẩm thật do AI đề xuất */}
                  {!isUser &&
                    msg.sanPhamGoiY &&
                    msg.sanPhamGoiY.length > 0 && (
                      <div className="w-full space-y-2 pl-9">
                        {msg.sanPhamGoiY.map((sp) => (
                          <Link
                            key={sp.id}
                            href={`/products/${sp.duongDanNgan}`}
                            onClick={() => setIsOpen(false)}
                            className="group flex gap-3 rounded-xl border border-slate-200/90 bg-white p-2.5 shadow-2xs transition hover:border-primary/50 hover:shadow-md"
                          >
                            {/* Ảnh sản phẩm */}
                            <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-lg bg-slate-100">
                              {sp.anhDaiDien ? (
                                <img
                                  src={sp.anhDaiDien}
                                  alt={sp.ten}
                                  className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                                />
                              ) : (
                                <div className="flex h-full w-full items-center justify-center text-[10px] text-slate-400">
                                  SportZone
                                </div>
                              )}
                              {sp.phanTramGiam > 0 && (
                                <span className="absolute left-1 top-1 rounded bg-rose-600 px-1 py-0.5 text-[9px] font-bold text-white">
                                  -{sp.phanTramGiam}%
                                </span>
                              )}
                            </div>

                            {/* Thông tin sản phẩm */}
                            <div className="min-w-0 flex-1">
                              <div className="flex items-start justify-between gap-1">
                                <p className="line-clamp-1 text-xs font-bold text-slate-900 group-hover:text-primary">
                                  {sp.ten}
                                </p>
                                <ArrowUpRight
                                  size={14}
                                  className="shrink-0 text-slate-400 transition group-hover:text-primary"
                                />
                              </div>

                              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-[11px] text-slate-500">
                                <span>{sp.thuongHieu}</span>
                                <span>•</span>
                                <span>{sp.monTheThao}</span>
                                <span className="inline-flex items-center gap-0.5 text-amber-500">
                                  <Star size={10} className="fill-amber-400" />
                                  {sp.soSaoTrungBinh}
                                </span>
                              </div>

                              <div className="mt-1 flex flex-wrap items-baseline gap-1.5">
                                <span className="text-xs font-bold text-primary">
                                  {formatVND(sp.giaHienThi)}
                                </span>
                                {sp.phanTramGiam > 0 && (
                                  <span className="text-[10px] text-slate-400 line-through">
                                    {formatVND(sp.giaGoc)}
                                  </span>
                                )}
                                {sp.sizePhuHop && (
                                  <span className="ml-auto rounded bg-teal-50 px-1.5 py-0.5 text-[10px] font-semibold text-teal-700">
                                    Hợp size {sp.sizePhuHop}
                                  </span>
                                )}
                              </div>

                              <p className="mt-1 line-clamp-2 text-[11px] text-slate-600">
                                {sp.lyDo}
                              </p>
                            </div>
                          </Link>
                        ))}
                      </div>
                    )}

                  {/* Các nút câu hỏi gợi ý nhanh (chỉ hiển thị ở tin nhắn cuối cùng) */}
                  {!isUser &&
                    isLastMessage &&
                    !isSending &&
                    msg.cauHoiGoiY &&
                    msg.cauHoiGoiY.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 pl-9 pt-0.5">
                        {msg.cauHoiGoiY.map((prompt) => (
                          <button
                            key={prompt}
                            type="button"
                            onClick={() => void guiTinNhan(prompt)}
                            className="rounded-full border border-slate-200 bg-white px-2.5 py-1 text-left text-[11px] font-medium text-slate-700 shadow-2xs transition hover:border-primary hover:bg-teal-50 hover:text-primary"
                          >
                            {prompt}
                          </button>
                        ))}
                      </div>
                    )}
                </div>
              );
            })}

            {/* Hiệu ứng AI đang suy nghĩ */}
            {isSending && (
              <div className="flex items-end gap-2">
                <div className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-slate-900 text-teal-300">
                  <Bot size={14} />
                </div>
                <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-slate-200/80 bg-white px-3.5 py-2.5 text-xs text-slate-500 shadow-2xs">
                  <span className="flex gap-1">
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.2s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary [animation-delay:-0.1s]" />
                    <span className="h-1.5 w-1.5 animate-bounce rounded-full bg-primary" />
                  </span>
                  <span>Đang phân tích nhu cầu &amp; tìm sản phẩm...</span>
                </div>
              </div>
            )}

            <div ref={messagesEndRef} />
          </div>

          {/* Ô nhập tin nhắn */}
          <form
            onSubmit={handleFormSubmit}
            className="flex items-center gap-2 border-t border-slate-200 bg-white p-3"
          >
            <input
              ref={inputRef}
              type="text"
              value={inputValue}
              onChange={(e) => setInputValue(e.target.value)}
              placeholder="Hỏi về giày, quần áo, vợt hoặc chọn size..."
              maxLength={1000}
              disabled={isSending}
              className="h-10 flex-1 rounded-xl border border-slate-200 bg-slate-50 px-3.5 text-sm text-slate-900 placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none focus:ring-2 focus:ring-primary/20 disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={isSending || inputValue.trim() === ""}
              aria-label="Gửi tin nhắn tư vấn"
              className="inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-primary text-white shadow-xs transition hover:bg-primary-dark disabled:cursor-not-allowed disabled:opacity-50"
            >
              <SendHorizontal size={17} />
            </button>
          </form>
        </section>
      )}

      {/* Nút bong bóng nổi bật/tắt Chatbot */}
      <button
        type="button"
        onClick={() => setIsOpen((prev) => !prev)}
        aria-expanded={isOpen}
        aria-label={isOpen ? "Đóng trợ lý AI SportZone" : "Mở trợ lý AI SportZone"}
        className={cn(
          "group inline-flex h-13 items-center gap-2.5 rounded-full px-4 text-sm font-semibold text-white shadow-xl transition-all duration-200",
          isOpen
            ? "bg-slate-900 hover:bg-slate-800 shadow-slate-900/25"
            : "bg-gradient-to-r from-teal-600 via-primary to-emerald-500 hover:scale-[1.03] shadow-primary/35"
        )}
      >
        <span className="flex h-8 w-8 items-center justify-center rounded-full bg-white/15">
          {isOpen ? <X size={18} /> : <Sparkles size={18} />}
        </span>
        <span className="pr-1">
          {isOpen ? "Thu gọn" : "AI Tư vấn"}
        </span>
      </button>
    </div>
  );
}

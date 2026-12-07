"use client";

import { useEffect, useRef, useState } from "react";
import { Camera, FileText } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Modal } from "@/components/ui/modal";
import { Textarea } from "@/components/ui/textarea";
import {
    capNhatBaiVietApi,
    taoBaiVietMoiApi,
} from "@/features/news/services/news.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { slugifyVi } from "@/lib/utils";
import type { TinTuc } from "@/types";

interface AdminNewsModalProps {
    open: boolean;
    editingArticle: TinTuc | null;
    authorId?: string;
    onClose: () => void;
    onSaved: (article: TinTuc, isEdit: boolean) => void;
}

export function AdminNewsModal({
    open,
    editingArticle,
    authorId,
    onClose,
    onSaved,
}: AdminNewsModalProps) {
    const [dangLuuDuLieu, setDangLuuDuLieu] = useState<boolean>(false);
    const [form, setForm] = useState({
        tieuDe: "",
        duongDanNgan: "",
        anhBia: "",
        noiDung: "",
    });
    const [fileAnhBia, setFileAnhBia] = useState<File | null>(null);
    const [anhBiaXemTruoc, setAnhBiaXemTruoc] = useState<string | null>(null);

    const oChonFileAnhBiaRef = useRef<HTMLInputElement | null>(null);

    useEffect(() => {
        if (!open) return;

        if (editingArticle) {
            setForm({
                tieuDe: editingArticle.tieuDe,
                duongDanNgan: editingArticle.duongDanNgan,
                anhBia: editingArticle.anhBia ?? "",
                noiDung: editingArticle.noiDung,
            });
            setFileAnhBia(null);
            setAnhBiaXemTruoc(editingArticle.anhBia ?? null);
        } else {
            setForm({
                tieuDe: "",
                duongDanNgan: "",
                anhBia: "",
                noiDung: "",
            });
            setFileAnhBia(null);
            setAnhBiaXemTruoc(null);
        }
    }, [open, editingArticle]);

    function xuLyChonFileAnhBia(event: React.ChangeEvent<HTMLInputElement>) {
        const fileChon = event.target.files?.[0];
        if (!fileChon) return;
        setFileAnhBia(fileChon);
        setAnhBiaXemTruoc(URL.createObjectURL(fileChon));
    }

    async function handleSave(event: React.FormEvent) {
        event.preventDefault();
        const cleanTitle = form.tieuDe.trim();
        const nguonSlug = form.duongDanNgan.trim() || cleanTitle;
        const cleanSlug = slugifyVi(nguonSlug);
        const cleanContent = form.noiDung.trim();

        if (!cleanTitle) {
            toast.error("Vui lòng nhập tiêu đề bài viết.");
            return;
        }
        if (!cleanSlug) {
            toast.error("Đường dẫn ngắn bài viết không hợp lệ.");
            return;
        }
        if (!cleanContent) {
            toast.error("Vui lòng nhập nội dung bài viết.");
            return;
        }

        setDangLuuDuLieu(true);
        try {
            if (editingArticle) {
                const ketQua = await capNhatBaiVietApi(editingArticle.id, {
                    tieuDe: cleanTitle,
                    duongDanNgan: cleanSlug,
                    noiDung: cleanContent,
                    anhBia: form.anhBia.trim(),
                    fileAnhBia,
                });
                toast.success(ketQua.thongBao);
                onSaved(ketQua.duLieu, true);
            } else {
                const ketQua = await taoBaiVietMoiApi({
                    tieuDe: cleanTitle,
                    duongDanNgan: cleanSlug,
                    noiDung: cleanContent,
                    tacGiaId: authorId,
                    anhBia: form.anhBia.trim(),
                    fileAnhBia,
                });
                toast.success(ketQua.thongBao);
                onSaved(ketQua.duLieu, false);
            }
            onClose();
        } catch (error) {
            toast.error(layThongBaoLoiTuBackend(error));
        } finally {
            setDangLuuDuLieu(false);
        }
    }

    return (
        <Modal
            open={open}
            onClose={onClose}
            size="xl"
            title={
                editingArticle ? "Chỉnh sửa tin tức" : "Đăng tin tức cửa hàng mới"
            }
            description="Đăng thông báo về cửa hàng, sản phẩm sắp ra mắt hoặc lịch khuyến mãi sắp tới (hỗ trợ văn bản thuần hoặc thẻ <h2>, <p>)."
        >
            <form onSubmit={handleSave} className="space-y-4">
                <Input
                    label="Tiêu đề bài viết"
                    required
                    value={form.tieuDe}
                    onChange={(e) => {
                        const val = e.target.value;
                        setForm((prev) => ({
                            ...prev,
                            tieuDe: val,
                            duongDanNgan: editingArticle ? prev.duongDanNgan : slugifyVi(val),
                        }));
                    }}
                    placeholder="Ví dụ: SportZone chuẩn bị mở bán bộ sưu tập giày chạy bộ mới & Siêu Sale cuối tháng"
                />

                <Input
                    label="Đường dẫn ngắn (slug)"
                    required
                    value={form.duongDanNgan}
                    onChange={(e) => setForm({ ...form, duongDanNgan: e.target.value })}
                    placeholder="huong-dan-khoi-dong-co-chan"
                />

                <div className="space-y-2">
                    <p className="text-sm font-medium text-slate-800">Ảnh bìa bài viết</p>
                    <div className="flex items-center gap-4 rounded-2xl border border-slate-200 bg-slate-50 p-3.5">
                        <div className="relative flex h-16 w-24 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-200 bg-white">
                            {anhBiaXemTruoc ? (
                                // eslint-disable-next-line @next/next/no-img-element
                                <img
                                    src={anhBiaXemTruoc}
                                    alt="Xem trước ảnh bìa"
                                    className="h-full w-full object-cover"
                                />
                            ) : (
                                <FileText size={20} className="text-slate-400" />
                            )}
                        </div>
                        <div className="space-y-1.5">
                            <input
                                ref={oChonFileAnhBiaRef}
                                type="file"
                                accept="image/jpeg,image/png,image/webp"
                                onChange={xuLyChonFileAnhBia}
                                className="hidden"
                            />
                            <div className="flex flex-wrap items-center gap-2">
                                <Button
                                    type="button"
                                    size="xs"
                                    variant="outline"
                                    leftIcon={<Camera size={14} />}
                                    onClick={() => oChonFileAnhBiaRef.current?.click()}
                                >
                                    Chọn ảnh bìa từ máy
                                </Button>
                                {anhBiaXemTruoc && (
                                    <Button
                                        type="button"
                                        size="xs"
                                        variant="ghost"
                                        className="text-danger"
                                        onClick={() => {
                                            setFileAnhBia(null);
                                            setForm({ ...form, anhBia: "" });
                                            setAnhBiaXemTruoc(null);
                                            if (oChonFileAnhBiaRef.current) {
                                                oChonFileAnhBiaRef.current.value = "";
                                            }
                                        }}
                                    >
                                        Gỡ ảnh
                                    </Button>
                                )}
                            </div>
                            <p className="text-xs text-slate-500">
                                Tự động tải lên thư mục sportzone/news trên Cloudinary.
                            </p>
                        </div>
                    </div>
                </div>

                <Textarea
                    label="Nội dung bài viết"
                    required
                    rows={8}
                    value={form.noiDung}
                    onChange={(e) => setForm({ ...form, noiDung: e.target.value })}
                    placeholder="Nhập nội dung chi tiết bài viết tại đây (cách 1 dòng trống để tách đoạn)..."
                />

                <div className="flex flex-wrap justify-end gap-2 pt-2">
                    <Button type="button" variant="secondary" onClick={onClose}>
                        Hủy
                    </Button>
                    <Button type="submit" loading={dangLuuDuLieu}>
                        {editingArticle ? "Lưu cập nhật" : "Đăng bài viết"}
                    </Button>
                </div>
            </form>
        </Modal>
    );
}
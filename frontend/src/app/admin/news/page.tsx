"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import {
  ExternalLink,
  FileText,
  Pencil,
  Plus,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { toast } from "react-toastify";
import { Avatar } from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Select } from "@/components/ui/select";
import {
  AdminDataTable,
  type AdminTableRow,
} from "@/components/admin/data-table";
import { useAuthStore } from "@/features/auth/store/auth-store";
import { AdminNewsModal } from "@/features/news/components/admin-news-modal";
import {
  layDanhSachTinTucApi,
  xoaBaiVietApi,
} from "@/features/news/services/news.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { formatDate, isConfiguredImageHost } from "@/lib/utils";
import type { TinTuc } from "@/types";

export default function AdminNewsPage() {
  const currentUser = useAuthStore((s) => s.user);

  const [articles, setArticles] = useState<TinTuc[]>([]);
  const [dangTaiDuLieu, setDangTaiDuLieu] = useState<boolean>(true);
  const [dangXoaDuLieu, setDangXoaDuLieu] = useState<boolean>(false);

  const [authorFilter, setAuthorFilter] = useState<string>("ALL");

  const [modalOpen, setModalOpen] = useState<boolean>(false);
  const [editingArticle, setEditingArticle] = useState<TinTuc | null>(null);
  const [deletingArticle, setDeletingArticle] = useState<TinTuc | null>(null);

  async function taiDanhSachBaiViet() {
    setDangTaiDuLieu(true);
    try {
      const duLieu = await layDanhSachTinTucApi();
      setArticles(duLieu);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangTaiDuLieu(false);
    }
  }

  useEffect(() => {
    taiDanhSachBaiViet();
  }, []);

  function openCreate() {
    setEditingArticle(null);
    setModalOpen(true);
  }

  function openEdit(article: TinTuc) {
    setEditingArticle(article);
    setModalOpen(true);
  }

  function handleSavedArticle(savedArticle: TinTuc, isEdit: boolean) {
    setArticles((prev) =>
      isEdit
        ? prev.map((item) =>
          item.id === savedArticle.id ? savedArticle : item
        )
        : [savedArticle, ...prev]
    );
  }

  async function handleDelete() {
    if (!deletingArticle) return;

    setDangXoaDuLieu(true);
    try {
      const ketQua = await xoaBaiVietApi(deletingArticle.id);
      setArticles((prev) =>
        prev.filter((item) => item.id !== deletingArticle.id)
      );
      toast.info(ketQua.thongBao);
      setDeletingArticle(null);
    } catch (error) {
      toast.error(layThongBaoLoiTuBackend(error));
    } finally {
      setDangXoaDuLieu(false);
    }
  }

  const authorFilterOptions = useMemo(() => {
    const luaChon = [{ value: "ALL", label: "Tất cả tác giả" }];
    const daCo = new Set<string>();
    articles.forEach((article) => {
      const tg = article.tacGia;
      if (tg && !daCo.has(tg.id)) {
        daCo.add(tg.id);
        luaChon.push({ value: tg.id, label: tg.hoTen });
      }
    });
    return luaChon;
  }, [articles]);

  const filteredArticles = useMemo(() => {
    if (authorFilter === "ALL") return articles;
    return articles.filter((a) => a.tacGiaId === authorFilter);
  }, [articles, authorFilter]);

  const rows = useMemo<AdminTableRow[]>(() => {
    return filteredArticles.map((article) => {
      const authorName = article.tacGia?.hoTen ?? "Ban biên tập SportZone";

      return {
        id: article.id,
        searchable: `${article.tieuDe} ${authorName} ${article.duongDanNgan}`,
        cells: [
          <div key="article" className="flex min-w-0 items-center gap-3">
            <span className="relative flex h-12 w-18 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-slate-100 bg-slate-50">
              {article.anhBia ? (
                <Image
                  src={article.anhBia}
                  alt={article.tieuDe}
                  fill
                  sizes="72px"
                  unoptimized={!isConfiguredImageHost(article.anhBia)}
                  className="object-cover"
                />
              ) : (
                <FileText
                  size={18}
                  className="text-slate-400"
                  aria-hidden="true"
                />
              )}
            </span>
            <div className="min-w-0">
              <p className="max-w-80 truncate font-semibold text-slate-900">
                {article.tieuDe}
              </p>
              <p className="mt-0.5 max-w-80 truncate text-xs text-slate-600">
                /{article.duongDanNgan}
              </p>
            </div>
          </div>,
          <div key="author" className="flex items-center gap-2.5">
            <Avatar
              src={article.tacGia?.anhDaiDien}
              name={authorName}
              size="sm"
            />
            <span className="font-medium text-slate-800">{authorName}</span>
          </div>,
          <span key="date" className="text-slate-700">
            {formatDate(article.ngayDang)}
          </span>,
          <Badge key="state" variant="success" dot>
            Đã xuất bản
          </Badge>,
          <div key="actions" className="flex flex-wrap items-center gap-2">
            <Link
              href={`/news/${article.duongDanNgan}`}
              className="inline-flex min-h-8 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-xs font-medium text-primary transition-colors hover:bg-teal-50"
            >
              <ExternalLink size={13} aria-hidden="true" />
              Xem bài
            </Link>
            <Button
              size="xs"
              variant="secondary"
              leftIcon={<Pencil size={13} />}
              onClick={() => openEdit(article)}
            >
              Sửa
            </Button>
            <Button
              size="xs"
              variant="ghost"
              className="text-danger hover:bg-red-50 hover:text-danger"
              leftIcon={<Trash2 size={13} />}
              onClick={() => setDeletingArticle(article)}
            >
              Xóa
            </Button>
          </div>,
        ],
      };
    });
  }, [filteredArticles]);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-xl font-bold text-slate-900">
              Tin tức cửa hàng &amp; Thông báo ưu đãi
            </h2>
            <Badge variant="primary" size="sm">
              Tổng số: {articles.length} bài viết
            </Badge>
          </div>
          <p className="mt-1 text-sm text-slate-600">
            Chỉ Quản trị viên và Nhân viên được đăng bài về thông tin cửa hàng, sản phẩm sắp ra mắt và chương trình khuyến mãi. Khách hàng chỉ xem thông tin.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <Button
            variant="outline"
            loading={dangTaiDuLieu}
            leftIcon={<RefreshCw size={15} />}
            onClick={taiDanhSachBaiViet}
          >
            Làm mới
          </Button>
          <Button leftIcon={<Plus size={17} />} onClick={openCreate}>
            Soạn bài viết mới
          </Button>
        </div>
      </div>

      <AdminDataTable
        columns={["Bài viết", "Tác giả", "Ngày đăng", "Trạng thái", "Thao tác"]}
        rows={rows}
        searchPlaceholder="Tìm theo tiêu đề, đường dẫn hoặc tên tác giả..."
        toolbar={
          <Select
            aria-label="Lọc theo tác giả"
            value={authorFilter}
            onChange={(e) => setAuthorFilter(e.target.value)}
            options={authorFilterOptions}
          />
        }
      />

      <AdminNewsModal
        open={modalOpen}
        editingArticle={editingArticle}
        authorId={currentUser?.nguoiDung?.id ?? currentUser?.id}
        onClose={() => setModalOpen(false)}
        onSaved={handleSavedArticle}
      />

      <ConfirmDialog
        open={Boolean(deletingArticle)}
        onClose={() => setDeletingArticle(null)}
        onConfirm={handleDelete}
        loading={dangXoaDuLieu}
        title={`Xóa bài viết "${deletingArticle?.tieuDe ?? ""}"?`}
        description="Bài viết và hình ảnh bìa trên Cloudinary sẽ bị xóa vĩnh viễn."
      />
    </div>
  );
}
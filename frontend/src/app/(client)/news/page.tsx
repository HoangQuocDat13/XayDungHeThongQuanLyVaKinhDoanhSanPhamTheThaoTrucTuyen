"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { ArrowRight, Newspaper } from "lucide-react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import { layDanhSachTinTucApi } from "@/features/news/services/news.service";
import { formatDate, isConfiguredImageHost } from "@/lib/utils";
import type { TinTuc } from "@/types";

export default function NewsPage() {
  const [articles, setArticles] = useState<TinTuc[]>([]);
  const [dangTai, setDangTai] = useState<boolean>(true);

  useEffect(() => {
    async function taiTinTuc() {
      setDangTai(true);
      try {
        const duLieu = await layDanhSachTinTucApi();
        setArticles(duLieu);
      } catch (error) {
        console.error("Không thể tải danh sách bài viết:", error);
      } finally {
        setDangTai(false);
      }
    }
    taiTinTuc();
  }, []);

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb items={[{ label: "Tin tức" }]} className="mb-4" />
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Thông báo từ SportZone
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        Tin tức cửa hàng, khuyến mãi &amp; sản phẩm sắp ra mắt
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Cập nhật nhanh các chương trình ưu đãi sắp diễn ra, bộ sưu tập thể thao chuẩn bị mở bán và thông báo chính thức từ hệ thống cửa hàng SportZone.
      </p>

      {dangTai ? (
        <div className="mt-8 rounded-2xl border border-slate-200/80 bg-white p-12 text-center text-sm text-slate-600">
          Đang tải danh sách bài viết...
        </div>
      ) : articles.length > 0 ? (
        <div className="mt-8 grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {articles.map((article) => (
            <article
              key={article.id}
              className="group flex flex-col overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-xs transition hover:-translate-y-0.5 hover:border-primary/30 hover:shadow-md"
            >
              <Link
                href={`/news/${article.duongDanNgan}`}
                className="relative block aspect-[16/10] bg-slate-100 overflow-hidden"
              >
                {article.anhBia && (
                  <Image
                    src={article.anhBia}
                    alt={article.tieuDe}
                    fill
                    sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 33vw"
                    unoptimized={!isConfiguredImageHost(article.anhBia)}
                    className="object-cover transition duration-300 group-hover:scale-105"
                  />
                )}
              </Link>
              <div className="flex flex-1 flex-col p-6">
                <p className="text-xs text-slate-600">
                  {formatDate(article.ngayDang)} ·{" "}
                  {article.tacGia?.hoTen ?? "SportZone"}
                </p>
                <Link href={`/news/${article.duongDanNgan}`}>
                  <h2 className="mt-2 line-clamp-2 text-lg font-semibold leading-snug text-slate-900 transition-colors group-hover:text-primary">
                    {article.tieuDe}
                  </h2>
                </Link>
                <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-600">
                  {article.noiDung
                    .replace(/<[^>]*>/g, " ")
                    .replace(/\s+/g, " ")
                    .trim()}
                </p>
                <Link
                  href={`/news/${article.duongDanNgan}`}
                  className="mt-auto pt-4 inline-flex items-center gap-2 text-sm font-semibold text-primary"
                >
                  <span>Đọc bài viết</span>
                  <ArrowRight size={15} className="shrink-0" aria-hidden="true" />
                </Link>
              </div>
            </article>
          ))}
        </div>
      ) : (
        <div className="mt-8">
          <EmptyState
            icon={Newspaper}
            title="Chưa có thông báo nào"
            description="Các tin tức cửa hàng, sản phẩm sắp ra mắt và chương trình khuyến mãi sẽ sớm được cập nhật tại đây."
          />
        </div>
      )}
    </section>
  );
}

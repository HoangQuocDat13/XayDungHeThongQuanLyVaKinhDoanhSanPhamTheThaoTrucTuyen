"use client";

import Image from "next/image";
import Link from "next/link";
import { use, useEffect, useState } from "react";
import { ArrowRight, Newspaper } from "lucide-react";
import { Avatar } from "@/components/ui/avatar";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { EmptyState } from "@/components/ui/empty-state";
import {
  layChiTietTinTucTheoSlugApi,
  layDanhSachTinTucApi,
} from "@/features/news/services/news.service";
import { formatDate, isConfiguredImageHost } from "@/lib/utils";
import type { TinTuc } from "@/types";

export default function NewsArticlePage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const [article, setArticle] = useState<TinTuc | null>(null);
  const [related, setRelated] = useState<TinTuc[]>([]);
  const [dangTai, setDangTai] = useState<boolean>(true);

  useEffect(
    function () {
      async function taiBaiViet() {
        setDangTai(true);
        try {
          const [chiTiet, tatCaBaiViet] = await Promise.all([
            layChiTietTinTucTheoSlugApi(slug),
            layDanhSachTinTucApi(),
          ]);

          setArticle(chiTiet);

          const dsLienQuan: TinTuc[] = [];
          for (let i = 0; i < tatCaBaiViet.length; i = i + 1) {
            if (
              tatCaBaiViet[i].id !== chiTiet.id &&
              dsLienQuan.length < 3
            ) {
              dsLienQuan.push(tatCaBaiViet[i]);
            }
          }
          setRelated(dsLienQuan);
        } catch (error) {
          console.error("Không tìm thấy bài viết:", error);
          setArticle(null);
        } finally {
          setDangTai(false);
        }
      }
      taiBaiViet();
    },
    [slug]
  );

  if (dangTai === true) {
    return (
      <section className="mx-auto max-w-4xl px-4 py-16 text-center text-sm text-slate-600">
        Đang tải nội dung bài viết...
      </section>
    );
  }

  if (article === null) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={Newspaper}
          title="Không tìm thấy bài viết"
          description="Bài viết không tồn tại hoặc đã bị gỡ."
          action={
            <Link
              href="/news"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Xem tất cả bài viết
            </Link>
          }
        />
      </section>
    );
  }

  return (
    <article className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Tin tức", href: "/news" },
          { label: article.tieuDe },
        ]}
        className="mb-6"
      />

      <div className="rounded-3xl border border-slate-200/80 bg-white p-6 sm:p-10 shadow-xs">
        <header className="border-b border-slate-100 pb-6">
          <p className="text-xs font-semibold uppercase tracking-wider text-primary">
            Tin tức &amp; Ưu đãi SportZone
          </p>
          <h1 className="mt-2 text-2xl font-bold leading-tight tracking-tight text-slate-900 sm:text-4xl">
            {article.tieuDe}
          </h1>
          <div className="mt-4 flex items-center gap-3">
            <Avatar
              src={article.tacGia?.anhDaiDien}
              name={article.tacGia?.hoTen ?? "SportZone"}
              size="sm"
            />
            <div className="text-xs text-slate-600">
              <span className="font-semibold text-slate-900">
                {article.tacGia?.hoTen ?? "Ban biên tập SportZone"}
              </span>{" "}
              · Đăng ngày {formatDate(article.ngayDang)}
            </div>
          </div>
        </header>

        {article.anhBia && (
          <div className="relative my-8 aspect-[16/9] overflow-hidden rounded-2xl bg-slate-100">
            <Image
              src={article.anhBia}
              alt={article.tieuDe}
              fill
              priority
              sizes="(max-width: 900px) 100vw, 800px"
              unoptimized={!isConfiguredImageHost(article.anhBia)}
              className="object-cover"
            />
          </div>
        )}

        <div
          className="prose mx-auto"
          dangerouslySetInnerHTML={{ __html: article.noiDung }}
        />
      </div>

      {related.length > 0 && (
        <section className="mt-12">
          <h2 className="text-xl font-bold text-slate-900">
            Bài viết cùng chuyên mục
          </h2>
          <ul className="mt-4 grid gap-4 sm:grid-cols-3">
            {related.map(function (item) {
              return (
                <li key={item.id}>
                  <Link
                    href={"/news/" + item.duongDanNgan}
                    className="flex h-full flex-col justify-between rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs transition hover:border-primary/30 hover:shadow-sm"
                  >
                    <div>
                      <p className="text-xs text-slate-500">
                        {formatDate(item.ngayDang)}
                      </p>
                      <p className="mt-2 line-clamp-2 text-sm font-semibold leading-snug text-slate-900">
                        {item.tieuDe}
                      </p>
                    </div>
                    <span className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                      <span>Đọc tiếp</span>
                      <ArrowRight size={14} aria-hidden="true" />
                    </span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </article>
  );
}
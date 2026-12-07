"use client";

import { use, useEffect, useState } from "react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ProductListing } from "@/features/product/components/product-listing";
import { layChiTietMonTheThaoTheoSlugApi } from "@/features/sport/services/sports.service";
import { layDanhSachSanPhamCongKhaiApi } from "@/features/product/services/products.service";
import type { MonTheThao, SanPham } from "@/types";

export default function SportPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const [sport, setSport] = useState<MonTheThao | null>(null);
  const [products, setProducts] = useState<SanPham[]>([]);

  useEffect(
    function () {
      async function taiDuLieuMonTheThao() {
        try {
          const [thongTinMon, tatCaSanPham] = await Promise.all([
            layChiTietMonTheThaoTheoSlugApi(slug),
            layDanhSachSanPhamCongKhaiApi(),
          ]);

          setSport(thongTinMon);

          const dsSanPhamThuocMon: SanPham[] = [];
          for (let i = 0; i < tatCaSanPham.length; i = i + 1) {
            if (tatCaSanPham[i].monTheThaoId === thongTinMon.id) {
              dsSanPhamThuocMon.push(tatCaSanPham[i]);
            }
          }
          setProducts(dsSanPhamThuocMon);
        } catch (error) {
          console.error("Không tìm thấy môn thể thao:", error);
        }
      }

      taiDuLieuMonTheThao();
    },
    [slug]
  );

  const tenMonHienThi: string = sport !== null ? sport.ten : "Bộ môn thể thao";

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Môn thể thao", href: "/sports" },
          { label: tenMonHienThi },
        ]}
        className="mb-4"
      />
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Bộ môn thể thao
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        {tenMonHienThi}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Trang phục, giày và dụng cụ được tuyển chọn cho buổi tập thoải mái, hiệu quả.
      </p>

      <div className="mt-8">
        <ProductListing products={products} showSportFilter={false} />
      </div>
    </section>
  );
}
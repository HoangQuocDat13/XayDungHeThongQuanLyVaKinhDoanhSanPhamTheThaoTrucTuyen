"use client";

import { use, useEffect, useState } from "react";
import { Breadcrumb } from "@/components/ui/breadcrumb";
import { ProductListing } from "@/features/product/components/product-listing";
import { layDanhSachSanPhamCongKhaiApi } from "@/features/product/services/products.service";
import { layDanhSachThuongHieuApi } from "@/features/brand/services/brands.service";
import type { SanPham, ThuongHieu } from "@/types";

function toSlug(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/gi, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-|-$/g, "");
}

export default function BrandPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const [brand, setBrand] = useState<ThuongHieu | null>(null);
  const [products, setProducts] = useState<SanPham[]>([]);

  useEffect(
    function () {
      async function taiDuLieuThuongHieu() {
        try {
          const [dsThuongHieu, tatCaSanPham] = await Promise.all([
            layDanhSachThuongHieuApi(),
            layDanhSachSanPhamCongKhaiApi(),
          ]);

          let thuongHieuTimThay: ThuongHieu | null = null;
          for (let i = 0; i < dsThuongHieu.length; i = i + 1) {
            if (toSlug(dsThuongHieu[i].ten) === slug) {
              thuongHieuTimThay = dsThuongHieu[i];
              break;
            }
          }

          setBrand(thuongHieuTimThay);

          if (thuongHieuTimThay !== null) {
            const dsSanPhamThuocHang: SanPham[] = [];
            for (let i = 0; i < tatCaSanPham.length; i = i + 1) {
              if (tatCaSanPham[i].thuongHieuId === thuongHieuTimThay.id) {
                dsSanPhamThuocHang.push(tatCaSanPham[i]);
              }
            }
            setProducts(dsSanPhamThuocHang);
          }
        } catch (error) {
          console.error("Không thể tải sản phẩm theo thương hiệu:", error);
        }
      }

      taiDuLieuThuongHieu();
    },
    [slug]
  );

  const tenHangHienThi: string =
    brand !== null ? brand.ten : "Thương hiệu thể thao";

  return (
    <section className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8 lg:py-12">
      <Breadcrumb
        items={[
          { label: "Thương hiệu", href: "/brands" },
          { label: tenHangHienThi },
        ]}
        className="mb-4"
      />
      <p className="text-xs font-semibold uppercase tracking-wider text-primary">
        Thương hiệu chính hãng
      </p>
      <h1 className="mt-1 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
        {tenHangHienThi}
      </h1>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
        Tuyển tập sản phẩm {tenHangHienThi} chính hãng phù hợp cho luyện tập hằng ngày và thi đấu phong trào.
      </p>

      <div className="mt-8">
        <ProductListing products={products} showBrandFilter={false} />
      </div>
    </section>
  );
}
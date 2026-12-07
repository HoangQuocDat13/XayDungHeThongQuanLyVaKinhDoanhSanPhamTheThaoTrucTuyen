"use client";

import { use, useEffect, useState } from "react";
import Link from "next/link";
import { PackageSearch } from "lucide-react";
import { EmptyState } from "@/components/ui/empty-state";
import { ProductDetail } from "@/features/product/components/product-detail";
import {
  layChiTietSanPhamTheoSlugApi,
  layDanhSachSanPhamCongKhaiApi,
} from "@/features/product/services/products.service";
import type { DanhGia, SanPham } from "@/types";

export default function ProductPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = use(params);

  const [product, setProduct] = useState<SanPham | null>(null);
  const [relatedProducts, setRelatedProducts] = useState<SanPham[]>([]);
  const [dangTai, setDangTai] = useState<boolean>(true);

  useEffect(
    function () {
      async function taiChiTietSanPham() {
        setDangTai(true);
        try {
          const [chiTiet, tatCaSanPham] = await Promise.all([
            layChiTietSanPhamTheoSlugApi(slug),
            layDanhSachSanPhamCongKhaiApi(),
          ]);

          setProduct(chiTiet);

          const sanPhamCungMon: SanPham[] = [];
          for (let i = 0; i < tatCaSanPham.length; i = i + 1) {
            const sp = tatCaSanPham[i];
            if (
              sp.id !== chiTiet.id &&
              sp.monTheThaoId === chiTiet.monTheThaoId &&
              sanPhamCungMon.length < 4
            ) {
              sanPhamCungMon.push(sp);
            }
          }
          setRelatedProducts(sanPhamCungMon);
        } catch (error) {
          console.error("Không tìm thấy sản phẩm:", error);
          setProduct(null);
        } finally {
          setDangTai(false);
        }
      }

      taiChiTietSanPham();
    },
    [slug]
  );

  if (dangTai === true) {
    return (
      <section className="mx-auto max-w-7xl px-4 py-16 text-center text-sm text-slate-600">
        Đang tải thông tin sản phẩm...
      </section>
    );
  }

  if (product === null) {
    return (
      <section className="mx-auto max-w-3xl px-4 py-16">
        <EmptyState
          icon={PackageSearch}
          title="Không tìm thấy sản phẩm"
          description="Sản phẩm này không tồn tại hoặc đã ngừng kinh doanh."
          action={
            <Link
              href="/products"
              className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white hover:bg-primary-dark"
            >
              Xem tất cả sản phẩm
            </Link>
          }
        />
      </section>
    );
  }

  let danhSachDanhGia: DanhGia[] = [];
  if (product.danhGia !== undefined) {
    danhSachDanhGia = product.danhGia;
  }

  return (
    <ProductDetail
      product={product}
      relatedProducts={relatedProducts}
      reviews={danhSachDanhGia}
    />
  );
}
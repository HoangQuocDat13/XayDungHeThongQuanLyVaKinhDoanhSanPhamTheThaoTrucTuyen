"use client";

import Image from "next/image";
import Link from "next/link";
import { useEffect, useState } from "react";
import { CheckCircle2, Landmark, Minus, Plus, Upload } from "lucide-react";
import { toast } from "react-toastify";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { layDanhSachSanPhamCongKhaiApi } from "@/features/product/services/products.service";
import { taoYeuCauDoiTraApi } from "@/features/return/services/returns.service";
import { layThongBaoLoiTuBackend } from "@/lib/axios-client";
import { cn, formatVND, isConfiguredImageHost } from "@/lib/utils";
import type { DonHang, LoaiDoiTra, SanPham, YeuCauDoiTra } from "@/types";

interface SelectedReturnItem {
  checked: boolean;
  soLuong: number;
  loai: LoaiDoiTra;
  bienTheMoiId: string;
}

export function ReturnRequestForm({ order }: { order: DonHang }) {
  const lines = order.chiTiet ?? [];

  const [allProducts, setAllProducts] = useState<SanPham[]>([]);
  const [itemStates, setItemStates] = useState<
    Record<string, SelectedReturnItem>
  >({});

  const [lyDo, setLyDo] = useState<string>("");
  const [tenNganHang, setTenNganHang] = useState<string>("");
  const [soTaiKhoan, setSoTaiKhoan] = useState<string>("");
  const [chuTaiKhoan, setChuTaiKhoan] = useState<string>("");
  const [fileMinhChung, setFileMinhChung] = useState<File | null>(null);
  const [anhXemTruoc, setAnhXemTruoc] = useState<string | null>(null);
  const [dangGui, setDangGui] = useState<boolean>(false);
  const [createdReturn, setCreatedReturn] = useState<YeuCauDoiTra | null>(null);

  const coTraHang = lines.some(
    (l) => itemStates[l.id]?.checked && itemStates[l.id]?.loai === "TRA_HANG"
  );

  useEffect(
    function () {
      async function khoiTaoDuLieu() {
        try {
          const dsSp = await layDanhSachSanPhamCongKhaiApi();
          setAllProducts(dsSp);

          const initial: Record<string, SelectedReturnItem> = {};
          for (let i = 0; i < lines.length; i = i + 1) {
            const line = lines[i];
            let bienTheKhacDauTien: string = "";

            for (let j = 0; j < dsSp.length; j = j + 1) {
              if (dsSp[j].id === line.bienThe?.sanPhamId) {
                const dsBt = dsSp[j].bienThe ?? [];
                for (let k = 0; k < dsBt.length; k = k + 1) {
                  if (
                    dsBt[k].id !== line.bienTheId &&
                    dsBt[k].soLuongTon > 0
                  ) {
                    bienTheKhacDauTien = dsBt[k].id;
                    break;
                  }
                }
                break;
              }
            }

            initial[line.id] = {
              checked: i === 0,
              soLuong: 1,
              loai: bienTheKhacDauTien !== "" ? "DOI_HANG" : "TRA_HANG",
              bienTheMoiId: bienTheKhacDauTien,
            };
          }
          setItemStates(initial);
        } catch (error) {
          console.error("Không thể tải danh sách biến thể:", error);
        }
      }
      khoiTaoDuLieu();
    },
    [order.id]
  );

  function updateLine(lineId: string, patch: Partial<SelectedReturnItem>) {
    setItemStates(function (prev) {
      return {
        ...prev,
        [lineId]: {
          ...prev[lineId],
          ...patch,
        },
      };
    });
  }

  function handleFileChange(e: React.ChangeEvent<HTMLInputElement>) {
    const danhSachFile = e.target.files;
    if (danhSachFile === null || danhSachFile.length === 0) {
      return;
    }
    const fileChon: File = danhSachFile[0];
    setFileMinhChung(fileChon);
    setAnhXemTruoc(URL.createObjectURL(fileChon));
  }

  async function handleSubmit(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const chosenLines = [];
    for (let i = 0; i < lines.length; i = i + 1) {
      const l = lines[i];
      if (itemStates[l.id] !== undefined && itemStates[l.id].checked === true) {
        chosenLines.push(l);
      }
    }

    if (chosenLines.length === 0) {
      toast.error("Vui lòng chọn ít nhất 1 sản phẩm cần đổi hoặc trả.");
      return;
    }
    if (lyDo.trim().length < 10) {
      toast.error("Vui lòng mô tả lý do đổi/trả tối thiểu 10 ký tự.");
      return;
    }
    if (fileMinhChung === null) {
      toast.error("Vui lòng chọn 1 hình ảnh minh chứng tình trạng sản phẩm.");
      return;
    }
    if (
      coTraHang &&
      (tenNganHang.trim() === "" ||
        soTaiKhoan.trim() === "" ||
        chuTaiKhoan.trim() === "")
    ) {
      toast.error(
        "Vui lòng nhập đầy đủ thông tin tài khoản ngân hàng để nhận tiền hoàn."
      );
      return;
    }

    const chiTietGuiLen = [];
    for (let i = 0; i < chosenLines.length; i = i + 1) {
      const line = chosenLines[i];
      const st = itemStates[line.id];
      if (st.loai === "DOI_HANG" && st.bienTheMoiId === "") {
        toast.error(
          "Vui lòng chọn biến thể mới muốn đổi cho \"" +
          (line.bienThe?.sanPham?.ten ?? "sản phẩm") +
          "\"."
        );
        return;
      }

      chiTietGuiLen.push({
        bienTheId: line.bienTheId,
        soLuong: st.soLuong,
        loai: st.loai,
        bienTheMoiId: st.loai === "DOI_HANG" ? st.bienTheMoiId : null,
      });
    }

    setDangGui(true);
    try {
      const ketQua = await taoYeuCauDoiTraApi({
        donHangId: order.id,
        lyDo: lyDo.trim(),
        fileMinhChung: fileMinhChung,
        chiTiet: chiTietGuiLen,
        tenNganHang: coTraHang ? tenNganHang.trim() : undefined,
        soTaiKhoan: coTraHang ? soTaiKhoan.trim() : undefined,
        chuTaiKhoan: coTraHang ? chuTaiKhoan.trim() : undefined,
      });

      setCreatedReturn(ketQua.duLieu);
      toast.success(ketQua.thongBao);
    } catch (error) {
      const thongBaoLoi: string = layThongBaoLoiTuBackend(error);
      toast.error(thongBaoLoi);
    } finally {
      setDangGui(false);
    }
  }

  if (createdReturn !== null) {
    return (
      <div className="mt-8 rounded-3xl border border-slate-200/80 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-2xl bg-success-light text-success">
          <CheckCircle2 size={32} aria-hidden="true" />
        </div>
        <h2 className="text-xl font-bold text-slate-900">
          Đã gửi yêu cầu đổi / trả thành công!
        </h2>
        <p className="mt-2 max-w-md mx-auto text-sm leading-relaxed text-slate-600">
          Yêu cầu của bạn đối với đơn <strong>{order.maDonHang}</strong> đang ở trạng thái <strong>Chờ duyệt</strong>. Nhân viên SportZone sẽ kiểm tra và phản hồi sớm nhất.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-4">
          <Link
            href={"/returns/" + createdReturn.id}
            className="inline-flex min-h-11 items-center justify-center rounded-xl bg-primary px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-primary-dark"
          >
            Xem tiến trình yêu cầu
          </Link>
          <Link
            href={"/orders/" + order.id}
            className="inline-flex min-h-11 items-center justify-center rounded-xl border border-slate-200 bg-white px-6 py-2.5 text-sm font-semibold text-slate-700 transition hover:border-primary hover:text-primary"
          >
            Quay lại đơn hàng
          </Link>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="mt-8 space-y-6">
      {/* Step 1: Select items & quantities */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">
          1. Chọn sản phẩm và hình thức xử lý
        </h2>
        <p className="mt-1 text-xs text-slate-600">
          Đánh dấu các sản phẩm trong đơn cần đổi sang kích cỡ/màu khác hoặc trả hàng
        </p>

        <div className="mt-6 space-y-4">
          {lines.map(function (line) {
            const state = itemStates[line.id];
            if (state === undefined) {
              return null;
            }

            let productFull: SanPham | null = null;
            for (let i = 0; i < allProducts.length; i = i + 1) {
              if (allProducts[i].id === line.bienThe?.sanPhamId) {
                productFull = allProducts[i];
                break;
              }
            }

            const availableVariants = [];
            if (productFull !== null && productFull.bienThe !== undefined) {
              for (let i = 0; i < productFull.bienThe.length; i = i + 1) {
                const v = productFull.bienThe[i];
                if (v.id !== line.bienTheId && v.soLuongTon > 0) {
                  availableVariants.push(v);
                }
              }
            }

            const anhSp =
              line.bienThe?.anhBienThe ?? line.bienThe?.sanPham?.anhDaiDien;

            return (
              <div
                key={line.id}
                className={cn(
                  "rounded-2xl border p-4 sm:p-6 transition",
                  state.checked
                    ? "border-primary bg-primary-50/30"
                    : "border-slate-200 bg-white"
                )}
              >
                <div className="flex items-start gap-4">
                  <Checkbox
                    checked={state.checked}
                    onChange={function (e) {
                      updateLine(line.id, { checked: e.target.checked });
                    }}
                    aria-label={"Chọn " + (line.bienThe?.sanPham?.ten ?? "")}
                  />
                  <div className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-slate-100 bg-slate-100">
                    {anhSp && (
                      <Image
                        src={anhSp}
                        alt={line.bienThe?.sanPham?.ten ?? "Sản phẩm"}
                        fill
                        sizes="64px"
                        unoptimized={!isConfiguredImageHost(anhSp)}
                        className="object-cover"
                      />
                    )}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-semibold text-slate-900">
                      {line.bienThe?.sanPham?.ten ?? "Sản phẩm"}
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Đã mua: Màu {line.bienThe?.mauSac} · Cỡ{" "}
                      {line.bienThe?.kichCo} · Tối đa {line.soLuong} sản phẩm (
                      {formatVND(line.gia)})
                    </p>
                  </div>
                </div>

                {state.checked && (
                  <div className="mt-6 grid gap-4 border-t border-slate-200/70 pt-4 sm:grid-cols-2">
                    {/* Quantity */}
                    <div>
                      <span className="block text-sm font-medium text-slate-800 mb-2">
                        Số lượng cần đổi / trả
                      </span>
                      <div className="inline-flex min-h-11 items-center rounded-xl border border-slate-200 bg-white">
                        <button
                          type="button"
                          disabled={state.soLuong <= 1}
                          onClick={function () {
                            updateLine(line.id, {
                              soLuong: Math.max(1, state.soLuong - 1),
                            });
                          }}
                          className="inline-flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          aria-label="Giảm số lượng đổi trả"
                        >
                          <Minus size={15} />
                        </button>
                        <span className="min-w-10 px-2 text-center text-sm font-semibold">
                          {state.soLuong}
                        </span>
                        <button
                          type="button"
                          disabled={state.soLuong >= line.soLuong}
                          onClick={function () {
                            updateLine(line.id, {
                              soLuong: Math.min(line.soLuong, state.soLuong + 1),
                            });
                          }}
                          className="inline-flex h-11 w-11 items-center justify-center text-slate-700 hover:bg-slate-50 disabled:opacity-40"
                          aria-label="Tăng số lượng đổi trả"
                        >
                          <Plus size={15} />
                        </button>
                      </div>
                    </div>

                    {/* Type */}
                    <Select
                      label="Hình thức yêu cầu"
                      value={state.loai}
                      onChange={function (e) {
                        updateLine(line.id, {
                          loai: e.target.value as LoaiDoiTra,
                        });
                      }}
                      options={[
                        { value: "DOI_HANG", label: "Đổi sang biến thể khác" },
                        { value: "TRA_HANG", label: "Trả hàng & hoàn tiền" },
                      ]}
                    />

                    {/* Target Variant when exchanging */}
                    {state.loai === "DOI_HANG" && (
                      <div className="sm:col-span-2">
                        {availableVariants.length > 0 ? (
                          <Select
                            label="Chọn biến thể mới muốn đổi (còn hàng)"
                            required
                            value={state.bienTheMoiId}
                            onChange={function (e) {
                              updateLine(line.id, {
                                bienTheMoiId: e.target.value,
                              });
                            }}
                            options={availableVariants.map(function (v) {
                              return {
                                value: v.id,
                                label:
                                  "Màu " +
                                  v.mauSac +
                                  " – Cỡ " +
                                  v.kichCo +
                                  " (SKU: " +
                                  v.sku +
                                  " · Còn " +
                                  v.soLuongTon +
                                  ")",
                              };
                            })}
                          />
                        ) : (
                          <p className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-amber-900">
                            Sản phẩm này hiện không có biến thể khác còn tồn kho để đổi. Vui lòng chuyển sang hình thức &ldquo;Trả hàng &amp; hoàn tiền&rdquo;.
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Bank info section when refund is requested */}
      {coTraHang && (
        <section className="rounded-2xl border border-teal-200 bg-primary-50/30 p-6 shadow-xs space-y-4">
          <div className="flex items-center gap-2">
            <Landmark size={18} className="text-primary" aria-hidden="true" />
            <h2 className="text-base font-bold text-slate-900">
              Thông tin tài khoản ngân hàng nhận tiền hoàn
            </h2>
          </div>
          <p className="text-xs text-slate-600">
            Tiền hoàn sẽ được chuyển khoản về tài khoản này sau khi kho kiểm tra xong hàng hoàn.
          </p>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <Input
              label="Tên ngân hàng"
              required
              value={tenNganHang}
              onChange={function (e) {
                setTenNganHang(e.target.value);
              }}
              placeholder="VD: Vietcombank, MB Bank..."
            />
            <Input
              label="Số tài khoản"
              required
              value={soTaiKhoan}
              onChange={function (e) {
                setSoTaiKhoan(e.target.value);
              }}
              placeholder="Nhập số tài khoản"
            />
            <Input
              label="Tên chủ tài khoản"
              required
              value={chuTaiKhoan}
              onChange={function (e) {
                setChuTaiKhoan(e.target.value);
              }}
              placeholder="VD: NGUYEN VAN A"
            />
          </div>
        </section>
      )}

      {/* Step 2: Reason & Evidence */}
      <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-4">
        <h2 className="text-base font-bold text-slate-900">
          2. Lý do và hình ảnh minh chứng
        </h2>

        <Textarea
          label="Lý do đổi / trả chi tiết"
          required
          value={lyDo}
          onChange={function (e) {
            setLyDo(e.target.value);
          }}
          placeholder="Ví dụ: Giày cỡ 41 hơi chật ở mũi chân, mong muốn đổi sang cỡ 42 cùng màu..."
          hint="Tối thiểu 10 ký tự để nhân viên nắm rõ tình trạng sản phẩm."
        />

        <div>
          <label
            htmlFor="return-proof"
            className="block text-sm font-medium text-slate-800 mb-2"
          >
            Tải ảnh minh chứng tình trạng sản phẩm *
          </label>
          <label
            htmlFor="return-proof"
            className="flex cursor-pointer flex-col items-center justify-center gap-2 rounded-2xl border-2 border-dashed border-slate-300 bg-slate-50/70 p-6 text-center transition hover:border-primary hover:bg-primary-50/40"
          >
            <Upload size={22} className="text-primary" aria-hidden="true" />
            <span className="text-sm font-medium text-slate-800">
              Nhấn để chọn hình ảnh từ thiết bị
            </span>
            <span className="text-xs text-slate-500">
              Hỗ trợ định dạng JPG, PNG, WEBP
            </span>
            <input
              id="return-proof"
              type="file"
              accept="image/jpeg,image/png,image/webp"
              onChange={handleFileChange}
              className="sr-only"
            />
          </label>
          {anhXemTruoc !== null && (
            <div className="mt-3 flex items-center gap-3">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src={anhXemTruoc}
                alt="Xem trước minh chứng"
                className="h-20 w-20 rounded-xl border border-slate-200 object-cover"
              />
              <span className="text-xs font-medium text-primary">
                Đã chọn tệp: {fileMinhChung?.name}
              </span>
            </div>
          )}
        </div>

        <div className="pt-2 flex flex-wrap items-center gap-4">
          <Button type="submit" size="lg" loading={dangGui}>
            Gửi yêu cầu đổi / trả
          </Button>
          <Link
            href={"/orders/" + order.id}
            className="inline-flex min-h-11 items-center justify-center rounded-xl px-4 py-2 text-sm font-medium text-slate-600 hover:bg-slate-100"
          >
            Hủy bỏ
          </Link>
        </div>
      </section>
    </form>
  );
}
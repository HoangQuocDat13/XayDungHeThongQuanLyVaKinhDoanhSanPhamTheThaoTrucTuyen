"use client";

import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { CartItem } from "@/types";
import {
  capNhatSoLuongGioHangServerApi,
  dongBoGioHangLenServerApi,
  layGioHangServerApi,
  themVaoGioHangServerApi,
  xoaKhoiGioHangServerApi,
  xoaToanBoGioHangServerApi,
} from "../services/cart.service";

function computeTotals(items: CartItem[]) {
  return {
    totalItems: items.reduce((sum, item) => sum + item.soLuong, 0),
    totalPrice: items.reduce((sum, item) => sum + item.gia * item.soLuong, 0),
  };
}

function coTokenDangNhap(): boolean {
  if (typeof window === "undefined") {
    return false;
  }
  const token = localStorage.getItem("sportzone_access_token");
  return token !== null && token.trim() !== "";
}

export const PENDING_CART_ACTION_KEY = "sportzone_pending_cart_action";

export interface PendingCartAction {
  item: CartItem;
  returnUrl: string;
}

export function luuSanPhamChoDangNhap(action: PendingCartAction): void {
  if (typeof window === "undefined") return;
  sessionStorage.setItem(PENDING_CART_ACTION_KEY, JSON.stringify(action));
}

export function docVaXoaSanPhamChoDangNhap(): PendingCartAction | null {
  if (typeof window === "undefined") return null;
  const raw = sessionStorage.getItem(PENDING_CART_ACTION_KEY);
  if (!raw) return null;
  sessionStorage.removeItem(PENDING_CART_ACTION_KEY);
  try {
    return JSON.parse(raw) as PendingCartAction;
  } catch {
    return null;
  }
}

interface CartStore {
  items: CartItem[];
  couponCode: string | null;
  totalItems: number;
  totalPrice: number;
  addItem: (item: CartItem) => void;
  removeItem: (bienTheId: string) => void;
  updateQuantity: (bienTheId: string, quantity: number) => void;
  setCouponCode: (code: string | null) => void;
  clearCart: () => void;
  clearLocalOnly: () => void;
  fetchServerCart: () => Promise<void>;
  syncWithServer: () => Promise<void>;
}

export const useCartStore = create<CartStore>()(
  persist(
    (set, get) => ({
      items: [],
      couponCode: null,
      totalItems: 0,
      totalPrice: 0,

      addItem: (item) => {
        set((state) => {
          const existing = state.items.find(
            (i) => i.bienTheId === item.bienTheId
          );
          const nextItems = existing
            ? state.items.map((i) =>
                i.bienTheId === item.bienTheId
                  ? {
                      ...i,
                      soLuong: Math.min(
                        i.soLuong + item.soLuong,
                        i.soLuongTon
                      ),
                    }
                  : i
              )
            : [...state.items, item];
          return {
            items: nextItems,
            ...computeTotals(nextItems),
          };
        });

        if (coTokenDangNhap()) {
          themVaoGioHangServerApi({
            bienTheId: item.bienTheId,
            soLuong: item.soLuong,
          })
            .then((ketQua) => {
              set({
                items: ketQua.danhSachGioHang,
                ...computeTotals(ketQua.danhSachGioHang),
              });
            })
            .catch(() => {});
        }
      },

      removeItem: (bienTheId) => {
        set((state) => {
          const nextItems = state.items.filter(
            (i) => i.bienTheId !== bienTheId
          );
          return {
            items: nextItems,
            ...computeTotals(nextItems),
          };
        });

        if (coTokenDangNhap()) {
          xoaKhoiGioHangServerApi(bienTheId)
            .then((ketQua) => {
              set({
                items: ketQua.danhSachGioHang,
                ...computeTotals(ketQua.danhSachGioHang),
              });
            })
            .catch(() => {});
        }
      },

      updateQuantity: (bienTheId, quantity) => {
        set((state) => {
          const nextItems = state.items
            .map((i) =>
              i.bienTheId === bienTheId
                ? { ...i, soLuong: Math.min(quantity, i.soLuongTon) }
                : i
            )
            .filter((i) => i.soLuong > 0);
          return {
            items: nextItems,
            ...computeTotals(nextItems),
          };
        });

        if (coTokenDangNhap()) {
          capNhatSoLuongGioHangServerApi(bienTheId, quantity)
            .then((ketQua) => {
              set({
                items: ketQua.danhSachGioHang,
                ...computeTotals(ketQua.danhSachGioHang),
              });
            })
            .catch(() => {});
        }
      },

      setCouponCode: (code) => set({ couponCode: code }),

      clearCart: () => {
        set({
          items: [],
          couponCode: null,
          totalItems: 0,
          totalPrice: 0,
        });

        if (coTokenDangNhap()) {
          xoaToanBoGioHangServerApi().catch(() => {});
        }
      },

      clearLocalOnly: () =>
        set({
          items: [],
          couponCode: null,
          totalItems: 0,
          totalPrice: 0,
        }),

      fetchServerCart: async () => {
        if (!coTokenDangNhap()) {
          return;
        }
        try {
          const dsServer = await layGioHangServerApi();
          set({
            items: dsServer,
            ...computeTotals(dsServer),
          });
        } catch {
          // Giữ giỏ hàng hiện tại nếu gián đoạn mạng
        }
      },

      syncWithServer: async () => {
        if (!coTokenDangNhap()) {
          return;
        }
        try {
          const currentLocalItems = get().items;
          const ketQua = await dongBoGioHangLenServerApi(
            currentLocalItems.map((i) => ({
              bienTheId: i.bienTheId,
              soLuong: i.soLuong,
            }))
          );
          set({
            items: ketQua.danhSachGioHang,
            ...computeTotals(ketQua.danhSachGioHang),
          });
        } catch {
          // Nếu lỗi đồng bộ thì thử tải giỏ hàng từ server
          await get().fetchServerCart();
        }
      },
    }),
    {
      name: "sportzone-cart",
      partialize: (state) => ({
        items: state.items,
        couponCode: state.couponCode,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          const totals = computeTotals(state.items);
          state.totalItems = totals.totalItems;
          state.totalPrice = totals.totalPrice;
        }
      },
    }
  )
);

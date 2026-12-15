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

export function isCartItemPurchasable(item: CartItem): boolean {
  return item.soLuongTon > 0 && item.soLuong <= item.soLuongTon;
}

function sanitizeSelectedIds(
  items: CartItem[],
  prevSelected: string[],
  forceIncludeIds: string[] = []
): string[] {
  const purchasableIds = new Set(
    items.filter(isCartItemPurchasable).map((i) => i.bienTheId)
  );
  const next = new Set<string>();
  for (const id of prevSelected) {
    if (purchasableIds.has(id)) next.add(id);
  }
  for (const id of forceIncludeIds) {
    if (purchasableIds.has(id)) next.add(id);
  }
  return Array.from(next);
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
  selectedIds: string[];
  couponCode: string | null;
  totalItems: number;
  totalPrice: number;
  addItem: (item: CartItem) => void;
  removeItem: (bienTheId: string) => void;
  updateQuantity: (bienTheId: string, quantity: number) => void;
  toggleSelectItem: (bienTheId: string) => void;
  toggleSelectAll: () => void;
  removePurchasedItems: (bienTheIds: string[]) => void;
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
      selectedIds: [],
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
            selectedIds: sanitizeSelectedIds(nextItems, state.selectedIds, [
              item.bienTheId,
            ]),
            ...computeTotals(nextItems),
          };
        });

        if (coTokenDangNhap()) {
          themVaoGioHangServerApi({
            bienTheId: item.bienTheId,
            soLuong: item.soLuong,
          })
            .then((ketQua) => {
              set((state) => ({
                items: ketQua.danhSachGioHang,
                selectedIds: sanitizeSelectedIds(
                  ketQua.danhSachGioHang,
                  state.selectedIds,
                  [item.bienTheId]
                ),
                ...computeTotals(ketQua.danhSachGioHang),
              }));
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
            selectedIds: state.selectedIds.filter((id) => id !== bienTheId),
            ...computeTotals(nextItems),
          };
        });

        if (coTokenDangNhap()) {
          xoaKhoiGioHangServerApi(bienTheId)
            .then((ketQua) => {
              set((state) => ({
                items: ketQua.danhSachGioHang,
                selectedIds: sanitizeSelectedIds(
                  ketQua.danhSachGioHang,
                  state.selectedIds
                ),
                ...computeTotals(ketQua.danhSachGioHang),
              }));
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
            selectedIds: sanitizeSelectedIds(nextItems, state.selectedIds),
            ...computeTotals(nextItems),
          };
        });

        if (coTokenDangNhap()) {
          capNhatSoLuongGioHangServerApi(bienTheId, quantity)
            .then((ketQua) => {
              set((state) => ({
                items: ketQua.danhSachGioHang,
                selectedIds: sanitizeSelectedIds(
                  ketQua.danhSachGioHang,
                  state.selectedIds
                ),
                ...computeTotals(ketQua.danhSachGioHang),
              }));
            })
            .catch(() => {});
        }
      },

      toggleSelectItem: (bienTheId) => {
        set((state) => {
          const target = state.items.find((i) => i.bienTheId === bienTheId);
          if (!target || !isCartItemPurchasable(target)) {
            return state;
          }
          const exists = state.selectedIds.includes(bienTheId);
          const nextSelected = exists
            ? state.selectedIds.filter((id) => id !== bienTheId)
            : [...state.selectedIds, bienTheId];
          return { selectedIds: nextSelected };
        });
      },

      toggleSelectAll: () => {
        set((state) => {
          const purchasableIds = state.items
            .filter(isCartItemPurchasable)
            .map((i) => i.bienTheId);
          const allSelected =
            purchasableIds.length > 0 &&
            purchasableIds.every((id) => state.selectedIds.includes(id));
          return {
            selectedIds: allSelected ? [] : purchasableIds,
          };
        });
      },

      removePurchasedItems: (bienTheIds) => {
        const boughtSet = new Set(bienTheIds);
        set((state) => {
          const nextItems = state.items.filter(
            (i) => !boughtSet.has(i.bienTheId)
          );
          return {
            items: nextItems,
            selectedIds: state.selectedIds.filter((id) => !boughtSet.has(id)),
            couponCode: null,
            ...computeTotals(nextItems),
          };
        });
      },

      setCouponCode: (code) => set({ couponCode: code }),

      clearCart: () => {
        set({
          items: [],
          selectedIds: [],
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
          selectedIds: [],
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
          set((state) => {
            const laLanTaiDau =
              state.items.length === 0 && state.selectedIds.length === 0;
            const nextSelected = laLanTaiDau
              ? dsServer.filter(isCartItemPurchasable).map((i) => i.bienTheId)
              : sanitizeSelectedIds(dsServer, state.selectedIds);
            return {
              items: dsServer,
              selectedIds: nextSelected,
              ...computeTotals(dsServer),
            };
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
          set((state) => {
            const nextSelected =
              state.selectedIds.length > 0
                ? sanitizeSelectedIds(ketQua.danhSachGioHang, state.selectedIds)
                : ketQua.danhSachGioHang
                    .filter(isCartItemPurchasable)
                    .map((i) => i.bienTheId);
            return {
              items: ketQua.danhSachGioHang,
              selectedIds: nextSelected,
              ...computeTotals(ketQua.danhSachGioHang),
            };
          });
        } catch {
          await get().fetchServerCart();
        }
      },
    }),
    {
      name: "sportzone-cart",
      partialize: (state) => ({
        items: state.items,
        selectedIds: state.selectedIds,
        couponCode: state.couponCode,
      }),
      onRehydrateStorage: () => (state) => {
        if (state) {
          const totals = computeTotals(state.items);
          state.totalItems = totals.totalItems;
          state.totalPrice = totals.totalPrice;
          if (!Array.isArray(state.selectedIds)) {
            state.selectedIds = state.items
              .filter(isCartItemPurchasable)
              .map((i) => i.bienTheId);
          } else {
            state.selectedIds = sanitizeSelectedIds(
              state.items,
              state.selectedIds
            );
          }
        }
      },
    }
  )
);

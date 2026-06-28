import { create } from "zustand";
import { persist } from "zustand/middleware";

export type CartItem = {
  id: string; // unique cart line id
  menuItemId: string;
  slug: string;
  name: string;
  unitPrice: number;
  qty: number;
  size?: string;
  crust?: string;
  toppings?: { name: string; price: number }[];
  image?: string;
};

type CartState = {
  items: CartItem[];
  add: (item: Omit<CartItem, "id">) => void;
  updateQty: (id: string, qty: number) => void;
  remove: (id: string) => void;
  clear: () => void;
  count: () => number;
  subtotal: () => number;
};

function lineTotal(it: CartItem) {
  const toppings = (it.toppings ?? []).reduce((s, t) => s + t.price, 0);
  return (it.unitPrice + toppings) * it.qty;
}

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      add: (item) => {
        const id = `${item.menuItemId}-${item.size ?? ""}-${item.crust ?? ""}-${(item.toppings ?? []).map((t) => t.name).join(",")}`;
        set((s) => {
          const existing = s.items.find((i) => i.id === id);
          if (existing) {
            return {
              items: s.items.map((i) =>
                i.id === id ? { ...i, qty: i.qty + item.qty } : i,
              ),
            };
          }
          return { items: [...s.items, { ...item, id }] };
        });
      },
      updateQty: (id, qty) =>
        set((s) => ({
          items: qty <= 0
            ? s.items.filter((i) => i.id !== id)
            : s.items.map((i) => (i.id === id ? { ...i, qty } : i)),
        })),
      remove: (id) => set((s) => ({ items: s.items.filter((i) => i.id !== id) })),
      clear: () => set({ items: [] }),
      count: () => get().items.reduce((s, i) => s + i.qty, 0),
      subtotal: () => get().items.reduce((s, i) => s + lineTotal(i), 0),
    }),
    { name: "pizza-run-cart" },
  ),
);

export function lineItemTotal(it: CartItem) {
  return lineTotal(it);
}

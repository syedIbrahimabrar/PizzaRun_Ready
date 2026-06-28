import { createFileRoute, Link } from "@tanstack/react-router";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { useCart, lineItemTotal } from "@/store/cart";
import { formatPrice } from "@/lib/format";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/cart")({
  head: () => ({
    meta: [
      { title: "Cart — Pizza Run" },
      { name: "description", content: "Review your Pizza Run order and check out fast." },
    ],
  }),
  component: CartPage,
});

function CartPage() {
  const items = useCart((s) => s.items);
  const updateQty = useCart((s) => s.updateQty);
  const remove = useCart((s) => s.remove);
  const subtotal = useCart((s) => s.subtotal());

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
        <div className="mx-auto grid h-20 w-20 place-items-center rounded-3xl gradient-fire text-white shadow-fire">
          <ShoppingBag className="h-9 w-9" />
        </div>
        <h1 className="mt-6 font-display text-3xl font-extrabold">Your cart is empty</h1>
        <p className="mt-2 text-muted-foreground">Pick a pizza to get started.</p>
        <Link to="/menu" className="mt-6 inline-block rounded-full gradient-fire px-6 py-3 text-sm font-bold text-white shadow-fire">Browse Menu</Link>
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Your cart</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_360px]">
        <ul className="space-y-3">
          {items.map((it) => (
            <li key={it.id} className="flex items-center gap-4 rounded-2xl border border-border bg-card p-3 sm:p-4">
              <div className="h-20 w-20 shrink-0 overflow-hidden rounded-xl bg-muted">
                {it.image && <img src={it.image} alt={it.name} className="h-full w-full object-cover" />}
              </div>
              <div className="min-w-0 flex-1">
                <p className="truncate font-display text-base font-bold">{it.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {[it.size, it.crust].filter(Boolean).join(" · ")}
                  {it.toppings && it.toppings.length > 0 && ` · +${it.toppings.length} toppings`}
                </p>
                <div className="mt-2 flex items-center gap-3">
                  <div className="flex items-center gap-1 rounded-full border border-border p-1">
                    <button aria-label="Decrease" onClick={() => updateQty(it.id, it.qty - 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-muted"><Minus className="h-3.5 w-3.5" /></button>
                    <span className="w-6 text-center text-sm font-bold">{it.qty}</span>
                    <button aria-label="Increase" onClick={() => updateQty(it.id, it.qty + 1)} className="grid h-7 w-7 place-items-center rounded-full hover:bg-muted"><Plus className="h-3.5 w-3.5" /></button>
                  </div>
                  <button onClick={() => remove(it.id)} className="text-xs text-muted-foreground hover:text-destructive" aria-label="Remove"><Trash2 className="h-4 w-4" /></button>
                </div>
              </div>
              <div className="shrink-0 text-right">
                <p className="font-display text-base font-extrabold">{formatPrice(lineItemTotal(it))}</p>
              </div>
            </li>
          ))}
        </ul>

        <aside className="h-fit rounded-3xl border border-border bg-card p-6">
          <h2 className="font-display text-lg font-bold">Order summary</h2>
          <dl className="mt-4 space-y-2 text-sm">
            <Row label="Subtotal">{formatPrice(subtotal)}</Row>
            <Row label="Delivery (estimated)">{formatPrice(BRAND.deliveryFee)}</Row>
            <div className="my-3 h-px bg-border" />
            <Row strong label="Total">{formatPrice(subtotal + BRAND.deliveryFee)}</Row>
          </dl>
          <Link to="/checkout" className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full gradient-fire px-6 py-3 text-sm font-bold text-white shadow-fire">
            Proceed to checkout
          </Link>
          <Link to="/menu" className="mt-2 block text-center text-xs font-semibold text-muted-foreground hover:text-foreground">+ Add more items</Link>
        </aside>
      </div>
    </div>
  );
}

function Row({ label, children, strong }: { label: string; children: React.ReactNode; strong?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${strong ? "text-base font-extrabold" : ""}`}>
      <dt className={strong ? "" : "text-muted-foreground"}>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

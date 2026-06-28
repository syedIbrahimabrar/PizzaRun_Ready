import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { toast } from "sonner";
import { z } from "zod";
import { Truck, Store, Banknote } from "lucide-react";
import { useCart, lineItemTotal } from "@/store/cart";
import { formatPrice } from "@/lib/format";
import { BRAND } from "@/lib/brand";
import { placeOrder } from "@/lib/api/orders.functions";
import { getBranches } from "@/lib/api/menu.functions";

const branchesQO = queryOptions({ queryKey: ["branches"], queryFn: () => getBranches() });

export const Route = createFileRoute("/checkout")({
  head: () => ({
    meta: [
      { title: "Checkout — Pizza Run" },
      { name: "description", content: "Complete your Pizza Run order. Cash on Delivery available across Karachi." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(branchesQO),
  component: CheckoutPage,
});

const Schema = z.object({
  customerName: z.string().trim().min(2, "Please enter your full name").max(120),
  phone: z
    .string()
    .trim()
    .regex(/^[0-9+\-\s()]{7,20}$/, "Enter a valid phone number")
    .max(30),
  address: z.string().trim().max(400).optional(),
  area: z.string().trim().max(120).optional(),
  landmark: z.string().trim().max(200).optional(),
  notes: z.string().trim().max(500).optional(),
});

function CheckoutPage() {
  const navigate = useNavigate();
  const items = useCart((s) => s.items);
  const subtotal = useCart((s) => s.subtotal());
  const clear = useCart((s) => s.clear);
  const { data: branches } = useSuspenseQuery(branchesQO);
  const placeOrderFn = useServerFn(placeOrder);

  const [type, setType] = useState<"delivery" | "pickup">("delivery");
  const [branchId, setBranchId] = useState<string | null>(branches[0]?.id ?? null);
  const [form, setForm] = useState({ customerName: "", phone: "", address: "", area: "", landmark: "", notes: "" });
  const [submitting, setSubmitting] = useState(false);

  const deliveryFee = type === "delivery" ? BRAND.deliveryFee : 0;
  const total = subtotal + deliveryFee;

  if (items.length === 0) {
    return (
      <div className="mx-auto max-w-xl px-4 py-24 text-center">
        <h1 className="font-display text-2xl font-bold">Your cart is empty</h1>
        <button onClick={() => navigate({ to: "/menu" })} className="mt-4 rounded-full bg-primary px-5 py-2.5 text-sm font-semibold text-primary-foreground">Browse menu</button>
      </div>
    );
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (submitting) return;
    const parsed = Schema.safeParse(form);
    if (!parsed.success) {
      toast.error(parsed.error.issues[0]?.message ?? "Please check the form");
      return;
    }
    if (type === "delivery" && (!parsed.data.address || parsed.data.address.length < 8)) {
      toast.error("Please enter a complete delivery address");
      return;
    }
    if (type === "pickup" && !branchId) {
      toast.error("Please pick a branch");
      return;
    }
    setSubmitting(true);
    try {
      const res = await placeOrderFn({
        data: {
          type,
          customerName: parsed.data.customerName,
          phone: parsed.data.phone,
          address: parsed.data.address || null,
          area: parsed.data.area || null,
          landmark: parsed.data.landmark || null,
          notes: parsed.data.notes || null,
          branchId,
          deliveryFee,
          items: items.map((it) => ({
            menuItemId: it.menuItemId,
            name: it.name + (it.size ? ` (${it.size})` : "") + (it.crust ? ` · ${it.crust}` : ""),
            size: it.size ?? null,
            crust: it.crust ?? null,
            toppings: it.toppings ?? [],
            qty: it.qty,
            unitPrice: it.unitPrice,
          })),
        },
      });
      clear();
      toast.success(`Order placed! #${res.orderNumber}`);
      navigate({ to: "/track", search: { order: res.orderNumber, phone: parsed.data.phone } });
    } catch (err) {
      console.error(err);
      toast.error("Couldn't place order. Please try again.");
      setSubmitting(false);
    }
  }

  return (
    <form onSubmit={submit} className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-14">
      <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Checkout</h1>
      <div className="mt-8 grid gap-8 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card title="Order type">
            <div className="grid gap-3 sm:grid-cols-2">
              <ChoiceCard active={type === "delivery"} onClick={() => setType("delivery")} icon={Truck} label="Delivery" sub={`+${formatPrice(BRAND.deliveryFee)}`} />
              <ChoiceCard active={type === "pickup"} onClick={() => setType("pickup")} icon={Store} label="Pickup" sub="No delivery fee" />
            </div>
          </Card>

          <Card title="Your details">
            <div className="grid gap-4 sm:grid-cols-2">
              <Field label="Full name"><input required value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className={inputCls} /></Field>
              <Field label="Phone"><input required type="tel" inputMode="tel" value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={inputCls} /></Field>
              {type === "delivery" && (
                <>
                  <Field full label="Address"><input required value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={inputCls} /></Field>
                  <Field label="Area"><input value={form.area} onChange={(e) => setForm({ ...form, area: e.target.value })} className={inputCls} /></Field>
                  <Field label="Landmark"><input value={form.landmark} onChange={(e) => setForm({ ...form, landmark: e.target.value })} className={inputCls} /></Field>
                </>
              )}
              {type === "pickup" && (
                <Field full label="Pickup branch">
                  <select value={branchId ?? ""} onChange={(e) => setBranchId(e.target.value)} className={inputCls}>
                    {branches.map((b) => <option key={b.id} value={b.id}>{b.name}</option>)}
                  </select>
                </Field>
              )}
              <Field full label="Order notes (optional)"><textarea rows={3} value={form.notes} onChange={(e) => setForm({ ...form, notes: e.target.value })} className={`${inputCls} resize-none`} /></Field>
            </div>
          </Card>

          <Card title="Payment method">
            <div className="flex items-center gap-3 rounded-2xl border border-primary bg-primary/5 p-4 ring-2 ring-primary/30">
              <div className="grid h-10 w-10 place-items-center rounded-xl gradient-fire text-white">
                <Banknote className="h-5 w-5" />
              </div>
              <div>
                <p className="font-bold">Cash on Delivery</p>
                <p className="text-xs text-muted-foreground">Pay in cash when your order arrives.</p>
              </div>
            </div>
          </Card>
        </div>

        <aside className="h-fit rounded-3xl border border-border bg-card p-6 lg:sticky lg:top-24">
          <h2 className="font-display text-lg font-bold">Order summary</h2>
          <ul className="mt-4 space-y-3 text-sm">
            {items.map((it) => (
              <li key={it.id} className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <p className="truncate font-semibold">{it.qty} × {it.name}</p>
                  <p className="truncate text-xs text-muted-foreground">{[it.size, it.crust].filter(Boolean).join(" · ")}</p>
                </div>
                <p className="shrink-0 font-semibold">{formatPrice(lineItemTotal(it))}</p>
              </li>
            ))}
          </ul>
          <div className="mt-5 space-y-2 border-t border-border pt-4 text-sm">
            <Row label="Subtotal">{formatPrice(subtotal)}</Row>
            <Row label="Delivery">{formatPrice(deliveryFee)}</Row>
            <Row strong label="Total">{formatPrice(total)}</Row>
          </div>
          <button type="submit" disabled={submitting} className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-full gradient-fire px-6 py-3 text-sm font-bold text-white shadow-fire disabled:opacity-60">
            {submitting ? "Placing order…" : `Place order · ${formatPrice(total)}`}
          </button>
          <p className="mt-3 text-center text-[11px] text-muted-foreground">By placing this order, you agree to be contacted on the phone above.</p>
        </aside>
      </div>
    </form>
  );
}

const inputCls = "w-full rounded-xl border border-border bg-background px-4 py-2.5 text-sm focus:border-primary focus:outline-none";

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-3xl border border-border bg-card p-6">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function Field({ label, full, children }: { label: string; full?: boolean; children: React.ReactNode }) {
  return (
    <label className={`block ${full ? "sm:col-span-2" : ""}`}>
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

function ChoiceCard({ active, onClick, icon: Icon, label, sub }: { active?: boolean; onClick?: () => void; icon: React.ComponentType<{ className?: string }>; label: string; sub?: string }) {
  return (
    <button type="button" onClick={onClick} className={`flex items-center gap-3 rounded-2xl border p-4 text-left transition-colors ${active ? "border-primary bg-primary/5 ring-2 ring-primary/30" : "border-border bg-background hover:bg-muted"}`}>
      <div className={`grid h-10 w-10 place-items-center rounded-xl ${active ? "gradient-fire text-white" : "bg-muted"}`}><Icon className="h-5 w-5" /></div>
      <div>
        <p className="font-bold">{label}</p>
        {sub && <p className="text-xs text-muted-foreground">{sub}</p>}
      </div>
    </button>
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

import { createFileRoute } from "@tanstack/react-router";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { useQuery } from "@tanstack/react-query";
import { CheckCircle2, Clock, ChefHat, Truck, PackageCheck, XCircle, Search } from "lucide-react";
import { z } from "zod";
import { trackOrder } from "@/lib/api/orders.functions";
import { formatPrice } from "@/lib/format";

const SearchSchema = z.object({ order: z.string().optional(), phone: z.string().optional() });

export const Route = createFileRoute("/track")({
  head: () => ({ meta: [{ title: "Track Order — Pizza Run" }, { name: "description", content: "Track your Pizza Run order in real time." }] }),
  validateSearch: SearchSchema,
  component: TrackPage,
});

const STEPS = [
  { key: "pending", label: "Order received", icon: Clock },
  { key: "confirmed", label: "Confirmed", icon: CheckCircle2 },
  { key: "preparing", label: "Preparing", icon: ChefHat },
  { key: "out_for_delivery", label: "Out for delivery", icon: Truck },
  { key: "delivered", label: "Delivered", icon: PackageCheck },
] as const;

function TrackPage() {
  const search = Route.useSearch();
  const trackFn = useServerFn(trackOrder);
  const [orderNumber, setOrderNumber] = useState(search.order ?? "");
  const [phone, setPhone] = useState(search.phone ?? "");
  const [submitted, setSubmitted] = useState(!!(search.order && search.phone));

  const enabled = submitted && orderNumber.length > 2 && phone.length > 3;
  const { data, isFetching } = useQuery({
    queryKey: ["track", orderNumber, phone],
    queryFn: () => trackFn({ data: { orderNumber, phone } }),
    enabled,
    refetchInterval: enabled ? 15000 : false,
  });

  const stepIndex = STEPS.findIndex((s) => s.key === data?.status);
  const cancelled = data?.status === "cancelled";

  return (
    <div className="mx-auto max-w-3xl px-4 py-10 sm:px-6 sm:py-16">
      <header className="space-y-2">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Tracking</p>
        <h1 className="font-display text-3xl font-extrabold sm:text-4xl">Where's my order?</h1>
        <p className="text-muted-foreground">Enter your order number and phone to see live status.</p>
      </header>

      <form onSubmit={(e) => { e.preventDefault(); setSubmitted(true); }} className="mt-8 grid gap-3 rounded-3xl border border-border bg-card p-4 sm:grid-cols-[1fr_1fr_auto]">
        <input required value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} placeholder="Order number e.g. PR-XXXX-YYYY" className="rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none" />
        <input required value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="Phone used at checkout" className="rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none" />
        <button type="submit" className="inline-flex items-center justify-center gap-2 rounded-xl gradient-fire px-5 py-3 text-sm font-bold text-white shadow-fire">
          <Search className="h-4 w-4" /> Track
        </button>
      </form>

      {submitted && (
        <div className="mt-8">
          {isFetching && !data && <p className="text-center text-sm text-muted-foreground">Checking…</p>}
          {data === null && !isFetching && (
            <div className="rounded-3xl border border-border bg-card p-8 text-center">
              <XCircle className="mx-auto h-10 w-10 text-muted-foreground" />
              <p className="mt-3 font-bold">No order found</p>
              <p className="text-sm text-muted-foreground">Double-check your order number and the phone number used at checkout.</p>
            </div>
          )}
          {data && (
            <div className="space-y-6">
              <div className="rounded-3xl border border-border bg-card p-6">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <p className="font-display text-xl font-bold">Order #{data.order_number}</p>
                  <p className="text-sm text-muted-foreground">{new Date(data.created_at).toLocaleString()}</p>
                </div>
                <p className="mt-2 text-sm text-muted-foreground capitalize">{data.type} · Cash on delivery</p>
              </div>

              {cancelled ? (
                <div className="rounded-3xl border border-destructive/30 bg-destructive/5 p-6 text-center">
                  <XCircle className="mx-auto h-10 w-10 text-destructive" />
                  <p className="mt-2 font-bold">Order cancelled</p>
                </div>
              ) : (
                <ol className="space-y-3">
                  {STEPS.map((step, i) => {
                    const done = i <= stepIndex;
                    const Icon = step.icon;
                    return (
                      <li key={step.key} className={`flex items-center gap-3 rounded-2xl border p-4 ${done ? "border-primary/30 bg-primary/5" : "border-border bg-card"}`}>
                        <div className={`grid h-10 w-10 place-items-center rounded-xl ${done ? "gradient-fire text-white" : "bg-muted text-muted-foreground"}`}>
                          <Icon className="h-5 w-5" />
                        </div>
                        <div className="flex-1">
                          <p className="font-bold">{step.label}</p>
                        </div>
                        {i === stepIndex && <span className="text-xs font-semibold text-primary">Current</span>}
                      </li>
                    );
                  })}
                </ol>
              )}

              <div className="rounded-3xl border border-border bg-card p-6">
                <h2 className="font-display text-lg font-bold">Items</h2>
                <ul className="mt-3 space-y-2 text-sm">
                  {data.items.map((it, i) => (
                    <li key={i} className="flex items-center justify-between">
                      <span>{it.qty} × {it.name_snapshot}</span>
                      <span className="font-semibold">{formatPrice(it.line_total)}</span>
                    </li>
                  ))}
                </ul>
                <div className="mt-4 flex items-center justify-between border-t border-border pt-3 text-base font-extrabold">
                  <span>Total</span>
                  <span>{formatPrice(data.total)}</span>
                </div>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
}

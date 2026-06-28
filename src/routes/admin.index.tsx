import { createFileRoute } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { ShoppingBag, Clock, DollarSign, Pizza, TrendingUp, Calendar } from "lucide-react";
import { getAdminStats, getTopSelling, getAllOrders } from "@/lib/api/admin.functions";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/admin/")({
  component: Dashboard,
});

function Dashboard() {
  const statsFn = useServerFn(getAdminStats);
  const topFn = useServerFn(getTopSelling);
  const ordersFn = useServerFn(getAllOrders);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "stats"], queryFn: () => statsFn() });
  const { data: top } = useQuery({ queryKey: ["admin", "top"], queryFn: () => topFn() });
  const { data: recent } = useQuery({ queryKey: ["admin", "recent"], queryFn: () => ordersFn() });

  const cards = [
    { label: "Revenue today", value: formatPrice(data?.revenueToday ?? 0), icon: DollarSign, tone: "from-emerald-500/30 to-emerald-700/10 text-emerald-300" },
    { label: "Orders today", value: data?.ordersToday ?? 0, icon: ShoppingBag, tone: "from-primary/30 to-primary/0 text-white" },
    { label: "Pending", value: data?.ordersPending ?? 0, icon: Clock, tone: "from-amber-500/30 to-amber-700/10 text-amber-300" },
    { label: "This week", value: data?.ordersWeek ?? 0, icon: Calendar, tone: "from-blue-500/30 to-blue-700/10 text-blue-300" },
    { label: "This month", value: data?.ordersMonth ?? 0, icon: TrendingUp, tone: "from-purple-500/30 to-purple-700/10 text-purple-300" },
    { label: "Active items", value: data?.itemsActive ?? 0, icon: Pizza, tone: "from-accent/30 to-accent/0 text-accent" },
  ];

  // Simple bar chart
  const max = Math.max(1, ...(data?.revenueChart ?? []).map((r) => r.total));

  return (
    <div className="space-y-8">
      <header>
        <h1 className="font-display text-3xl font-extrabold">Dashboard</h1>
        <p className="text-sm text-white/60">Today's snapshot at a glance.</p>
      </header>

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {cards.map((c) => {
          const Icon = c.icon;
          return (
            <div key={c.label} className={`relative overflow-hidden rounded-2xl border border-white/10 bg-gradient-to-br ${c.tone} p-5`}>
              <div className="grid h-10 w-10 place-items-center rounded-xl bg-white/10 backdrop-blur">
                <Icon className="h-5 w-5" />
              </div>
              <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-white/70">{c.label}</p>
              <p className="mt-1 font-display text-2xl font-extrabold text-white">{isLoading ? "…" : c.value}</p>
            </div>
          );
        })}
      </div>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="font-display text-lg font-bold">Revenue · last 7 days</h2>
          <div className="mt-6 flex h-44 items-end gap-2">
            {(data?.revenueChart ?? []).map((d) => (
              <div key={d.date} className="group flex flex-1 flex-col items-center gap-2">
                <div className="relative w-full flex-1">
                  <div
                    className="absolute bottom-0 w-full rounded-t-lg bg-gradient-to-t from-primary to-accent transition-all"
                    style={{ height: `${(d.total / max) * 100}%`, minHeight: 4 }}
                  />
                  <div className="pointer-events-none absolute -top-7 left-1/2 -translate-x-1/2 whitespace-nowrap rounded bg-black/80 px-2 py-0.5 text-[10px] opacity-0 group-hover:opacity-100">
                    {formatPrice(d.total)}
                  </div>
                </div>
                <span className="text-[10px] text-white/50">{d.date.slice(5)}</span>
              </div>
            ))}
            {(!data?.revenueChart || data.revenueChart.length === 0) && (
              <p className="m-auto text-sm text-white/50">No data yet</p>
            )}
          </div>
        </section>

        <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
          <h2 className="font-display text-lg font-bold">Top selling</h2>
          <ul className="mt-4 space-y-2">
            {(top ?? []).map((t, i) => (
              <li key={t.name} className="flex items-center justify-between rounded-xl bg-white/[0.04] px-3 py-2.5 text-sm">
                <span className="flex items-center gap-3">
                  <span className="grid h-7 w-7 place-items-center rounded-lg bg-primary/20 text-xs font-bold text-primary">{i + 1}</span>
                  <span className="font-semibold">{t.name}</span>
                </span>
                <span className="font-bold text-white/70">×{t.qty}</span>
              </li>
            ))}
            {(!top || top.length === 0) && <p className="py-8 text-center text-sm text-white/50">No sales yet</p>}
          </ul>
        </section>
      </div>

      <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
        <h2 className="font-display text-lg font-bold">Recent orders</h2>
        <div className="mt-4 overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs uppercase text-white/50">
              <tr><th className="py-2">Order</th><th>Customer</th><th>Status</th><th className="text-right">Total</th></tr>
            </thead>
            <tbody>
              {(recent ?? []).slice(0, 8).map((o) => (
                <tr key={o.id} className="border-t border-white/5">
                  <td className="py-3 font-semibold">#{o.order_number}</td>
                  <td className="text-white/70">{o.customer_name}</td>
                  <td><span className="rounded-full bg-white/10 px-2 py-0.5 text-[11px] font-semibold capitalize">{o.status.replace(/_/g, " ")}</span></td>
                  <td className="text-right font-bold">{formatPrice(Number(o.total))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          {(!recent || recent.length === 0) && <p className="py-8 text-center text-sm text-white/50">No orders yet</p>}
        </div>
      </section>
    </div>
  );
}

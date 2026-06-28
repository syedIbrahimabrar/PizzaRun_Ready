import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useMemo } from "react";
import { toast } from "sonner";
import { ChevronDown, Phone, MapPin, Search, Printer } from "lucide-react";
import { getAllOrders, getOrderDetails, updateOrderStatus } from "@/lib/api/admin.functions";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/admin/orders")({
  component: AdminOrdersPage,
});

const STATUSES = ["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"] as const;

const STATUS_COLORS: Record<string, string> = {
  pending: "bg-amber-500/20 text-amber-300",
  confirmed: "bg-blue-500/20 text-blue-300",
  preparing: "bg-orange-500/20 text-orange-300",
  out_for_delivery: "bg-purple-500/20 text-purple-300",
  delivered: "bg-emerald-500/20 text-emerald-300",
  cancelled: "bg-red-500/20 text-red-300",
};

function AdminOrdersPage() {
  const fn = useServerFn(getAllOrders);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "orders"], queryFn: () => fn(), refetchInterval: 30_000 });
  const updateFn = useServerFn(updateOrderStatus);
  const mutation = useMutation({
    mutationFn: (vars: { id: string; status: string }) => updateFn({ data: vars }),
    onSuccess: () => {
      toast.success("Order updated");
      qc.invalidateQueries({ queryKey: ["admin", "orders"] });
      qc.invalidateQueries({ queryKey: ["admin", "stats"] });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  const [filter, setFilter] = useState<string>("all");
  const [search, setSearch] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const orders = useMemo(() => {
    const s = search.trim().toLowerCase();
    return (data ?? []).filter((o) => {
      if (filter !== "all" && o.status !== filter) return false;
      if (!s) return true;
      return o.order_number.toLowerCase().includes(s) || o.customer_name.toLowerCase().includes(s) || o.phone.includes(s);
    });
  }, [data, filter, search]);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Orders</h1>
          <p className="text-sm text-white/60">Live order board · auto-refresh every 30s.</p>
        </div>
        <div className="relative w-full sm:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search by # / name / phone…"
            className="w-full rounded-full border border-white/10 bg-white/[0.04] pl-9 pr-4 py-2 text-sm placeholder-white/40 focus:border-primary focus:outline-none"
          />
        </div>
      </header>

      <div className="flex flex-wrap gap-1.5">
        <FilterBtn active={filter === "all"} onClick={() => setFilter("all")}>All</FilterBtn>
        {STATUSES.map((s) => (
          <FilterBtn key={s} active={filter === s} onClick={() => setFilter(s)}>{s.replace(/_/g, " ")}</FilterBtn>
        ))}
      </div>

      {isLoading && <p className="text-sm text-white/60">Loading…</p>}

      <div className="space-y-3">
        {orders.map((o) => (
          <div key={o.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <p className="font-display text-lg font-extrabold">#{o.order_number}</p>
                  <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold capitalize ${STATUS_COLORS[o.status] ?? ""}`}>{o.status.replace(/_/g, " ")}</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold capitalize">{o.type}</span>
                  <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-xs font-semibold uppercase">{o.payment_method}</span>
                </div>
                <p className="mt-1 text-sm font-semibold">{o.customer_name}</p>
                <p className="mt-0.5 flex flex-wrap items-center gap-3 text-xs text-white/60">
                  <span className="inline-flex items-center gap-1"><Phone className="h-3 w-3" />{o.phone}</span>
                  {o.address && <span className="inline-flex items-center gap-1"><MapPin className="h-3 w-3" />{o.address}{o.area ? `, ${o.area}` : ""}</span>}
                  <span>{new Date(o.created_at).toLocaleString()}</span>
                </p>
              </div>
              <div className="text-right">
                <p className="font-display text-xl font-extrabold">{formatPrice(o.total)}</p>
                <button onClick={() => setOpenId(openId === o.id ? null : o.id)} className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-primary">
                  {openId === o.id ? "Hide" : "Details"} <ChevronDown className={`h-3 w-3 transition-transform ${openId === o.id ? "rotate-180" : ""}`} />
                </button>
              </div>
            </div>

            <div className="mt-3 flex flex-wrap gap-1.5">
              {STATUSES.map((s) => (
                <button
                  key={s}
                  disabled={mutation.isPending || s === o.status}
                  onClick={() => mutation.mutate({ id: o.id, status: s })}
                  className={`rounded-full px-2.5 py-1 text-[11px] font-bold capitalize transition ${
                    s === o.status ? "bg-primary text-primary-foreground" : "border border-white/10 bg-white/[0.04] hover:bg-white/10"
                  } disabled:opacity-50`}
                >
                  {s.replace(/_/g, " ")}
                </button>
              ))}
              <button onClick={() => window.print()} className="ml-auto inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[11px] font-bold hover:bg-white/10">
                <Printer className="h-3 w-3" /> Print
              </button>
            </div>

            {openId === o.id && <OrderDetails id={o.id} />}
          </div>
        ))}
        {!isLoading && orders.length === 0 && (
          <p className="rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/50">No orders yet.</p>
        )}
      </div>
    </div>
  );
}

function FilterBtn({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full px-3 py-1.5 text-xs font-bold capitalize transition ${
        active ? "bg-primary text-primary-foreground" : "border border-white/10 bg-white/[0.04] text-white/70 hover:bg-white/10"
      }`}
    >
      {children}
    </button>
  );
}

function OrderDetails({ id }: { id: string }) {
  const fn = useServerFn(getOrderDetails);
  const { data, isLoading } = useQuery({ queryKey: ["admin", "order", id], queryFn: () => fn({ data: { id } }) });
  if (isLoading) return <p className="mt-3 text-sm text-white/60">Loading items…</p>;
  if (!data?.order) return <p className="mt-3 text-sm text-red-400">Not found.</p>;

  return (
    <div className="mt-4 space-y-3 rounded-xl border border-white/10 bg-black/30 p-4">
      <div className="space-y-1.5">
        {data.items.map((it) => (
          <div key={it.id} className="flex items-start justify-between gap-3 text-sm">
            <div className="min-w-0">
              <p className="font-semibold">{it.qty}× {it.name_snapshot}</p>
              {(it.size || it.crust) && (
                <p className="text-xs text-white/50">
                  {[it.size && `Size: ${it.size}`, it.crust && `Crust: ${it.crust}`].filter(Boolean).join(" • ")}
                </p>
              )}
            </div>
            <p className="shrink-0 font-semibold">{formatPrice(Number(it.line_total))}</p>
          </div>
        ))}
      </div>
      <div className="space-y-1 border-t border-white/10 pt-3 text-sm">
        <Row label="Subtotal" value={formatPrice(Number(data.order.subtotal))} />
        <Row label="Delivery" value={formatPrice(Number(data.order.delivery_fee ?? 0))} />
        <Row label="Total" value={formatPrice(Number(data.order.total))} bold />
      </div>
      {data.order.notes && <p className="rounded-lg bg-white/[0.04] p-2 text-xs"><strong>Notes:</strong> {data.order.notes}</p>}
    </div>
  );
}

function Row({ label, value, bold }: { label: string; value: string; bold?: boolean }) {
  return (
    <div className={`flex items-center justify-between ${bold ? "font-display text-lg font-extrabold" : ""}`}>
      <span className={bold ? "" : "text-white/60"}>{label}</span>
      <span>{value}</span>
    </div>
  );
}

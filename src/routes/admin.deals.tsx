import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Edit3, X, Plus, Trash2 } from "lucide-react";
import { getAllDeals, updateDeal, createDeal, deleteDeal } from "@/lib/api/admin.functions";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/admin/deals")({
  component: AdminDealsPage,
});

type Deal = {
  id: string; title: string; description: string | null; image_url: string | null;
  price: number; original_price: number | null; sort_order: number; active: boolean;
};

function AdminDealsPage() {
  const fn = useServerFn(getAllDeals);
  const update = useServerFn(updateDeal);
  const create = useServerFn(createDeal);
  const del = useServerFn(deleteDeal);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "deals"], queryFn: () => fn() });
  const refetch = () => qc.invalidateQueries({ queryKey: ["admin", "deals"] });

  const updateMut = useMutation({
    mutationFn: (v: { id: string; patch: Record<string, unknown> }) => update({ data: v }),
    onSuccess: () => { refetch(); toast.success("Saved"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const createMut = useMutation({
    mutationFn: (v: Record<string, unknown>) => create({ data: v as Parameters<typeof create>[0] extends { data: infer D } ? D : never }),
    onSuccess: () => { refetch(); toast.success("Deal created"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => { refetch(); toast.success("Deleted"); },
    onError: (e) => toast.error((e as Error).message),
  });

  const [editing, setEditing] = useState<Deal | null>(null);
  const [creating, setCreating] = useState(false);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Deals</h1>
          <p className="text-sm text-white/60">Schedule and manage promotional deals.</p>
        </div>
        <button onClick={() => setCreating(true)} className="inline-flex items-center gap-1 rounded-full gradient-fire px-4 py-2 text-xs font-bold text-white shadow-fire">
          <Plus className="h-3.5 w-3.5" /> Create deal
        </button>
      </header>

      {isLoading && <p className="text-sm text-white/60">Loading…</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        {(data ?? []).map((d) => (
          <div key={d.id} className="overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03]">
            {d.image_url && <img src={d.image_url} alt="" loading="lazy" className="h-36 w-full object-cover" />}
            <div className="space-y-2 p-4">
              <div className="flex items-start justify-between gap-2">
                <h3 className="font-display text-lg font-extrabold">{d.title}</h3>
                <button
                  onClick={() => updateMut.mutate({ id: d.id, patch: { active: !d.active } })}
                  className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${d.active ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-white/50"}`}
                >
                  {d.active ? "Active" : "Inactive"}
                </button>
              </div>
              {d.description && <p className="text-sm text-white/60 line-clamp-2">{d.description}</p>}
              <div className="flex items-center gap-2">
                <span className="font-display text-xl font-extrabold text-primary">{formatPrice(d.price)}</span>
                {d.original_price && <span className="text-sm text-white/40 line-through">{formatPrice(d.original_price)}</span>}
              </div>
              <div className="mt-2 flex gap-2">
                <button onClick={() => setEditing(d as Deal)} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:bg-white/10">
                  <Edit3 className="h-3 w-3" /> Edit
                </button>
                <button onClick={() => confirm(`Delete "${d.title}"?`) && deleteMut.mutate(d.id)} className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/20">
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {!isLoading && (!data || data.length === 0) && (
          <p className="col-span-full rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/50">No deals yet.</p>
        )}
      </div>

      {editing && (
        <DealModal
          title="Edit deal"
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => updateMut.mutate({ id: editing.id, patch }, { onSuccess: () => setEditing(null) })}
        />
      )}
      {creating && (
        <DealModal
          title="New deal"
          onClose={() => setCreating(false)}
          onSave={(payload) => createMut.mutate(payload, { onSuccess: () => setCreating(false) })}
        />
      )}
    </div>
  );
}

function DealModal({ title, initial, onClose, onSave }: {
  title: string;
  initial?: Partial<Deal>;
  onClose: () => void;
  onSave: (p: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState({
    title: initial?.title ?? "",
    description: initial?.description ?? "",
    price: initial?.price ?? 0,
    original_price: initial?.original_price ?? ("" as number | string),
    image_url: initial?.image_url ?? "",
    active: initial?.active ?? true,
  });
  const cls = "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm focus:border-primary focus:outline-none";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15151a] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold">{title}</h3>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 space-y-3">
          <L label="Title"><input value={form.title} onChange={(e) => setForm({ ...form, title: e.target.value })} className={cls} /></L>
          <L label="Description"><textarea rows={3} value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} className={cls} /></L>
          <div className="grid grid-cols-2 gap-3">
            <L label="Price"><input type="number" value={form.price} onChange={(e) => setForm({ ...form, price: Number(e.target.value) })} className={cls} /></L>
            <L label="Original price"><input type="number" value={form.original_price as number | string} onChange={(e) => setForm({ ...form, original_price: e.target.value })} className={cls} /></L>
          </div>
          <L label="Image URL"><input value={form.image_url ?? ""} onChange={(e) => setForm({ ...form, image_url: e.target.value })} className={cls} placeholder="https://…" /></L>
          <label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={form.active} onChange={(e) => setForm({ ...form, active: e.target.checked })} /> Active</label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold hover:bg-white/10">Cancel</button>
          <button onClick={() => onSave({
            title: form.title.trim(),
            description: form.description?.trim() || null,
            price: Number(form.price),
            original_price: form.original_price === "" ? null : Number(form.original_price),
            image_url: form.image_url?.trim() || null,
            active: form.active,
          })} className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground">Save</button>
        </div>
      </div>
    </div>
  );
}

function L({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">{label}</span>{children}</label>;
}

import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Edit3, X, MapPin, Phone as PhoneIcon } from "lucide-react";
import { getAllBranches, updateBranch } from "@/lib/api/admin.functions";

export const Route = createFileRoute("/admin/branches")({
  component: AdminBranches,
});

type Branch = {
  id: string; name: string; address: string; phone: string;
  map_embed_url: string | null; sort_order: number; active: boolean;
};

function AdminBranches() {
  const fn = useServerFn(getAllBranches);
  const update = useServerFn(updateBranch);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "branches"], queryFn: () => fn() });

  const mut = useMutation({
    mutationFn: (v: { id: string; patch: Record<string, unknown> }) => update({ data: v }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "branches"] }); qc.invalidateQueries({ queryKey: ["branches"] }); toast.success("Saved"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const [editing, setEditing] = useState<Branch | null>(null);

  return (
    <div className="space-y-5">
      <header>
        <h1 className="font-display text-3xl font-extrabold">Branches</h1>
        <p className="text-sm text-white/60">Edit address, phone, map links, and active status.</p>
      </header>

      {isLoading && <p className="text-sm text-white/60">Loading…</p>}

      <div className="grid gap-4 sm:grid-cols-2">
        {(data ?? []).map((b) => (
          <div key={b.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-5">
            <div className="flex items-start justify-between gap-2">
              <h3 className="font-display text-lg font-extrabold">{b.name}</h3>
              <button
                onClick={() => mut.mutate({ id: b.id, patch: { active: !b.active } })}
                className={`shrink-0 rounded-full px-3 py-1 text-xs font-bold ${b.active ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-white/50"}`}
              >
                {b.active ? "Active" : "Inactive"}
              </button>
            </div>
            <p className="mt-2 flex items-start gap-2 text-sm text-white/70"><MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />{b.address}</p>
            <p className="mt-2 flex items-center gap-2 text-sm text-white/70"><PhoneIcon className="h-4 w-4 text-primary" />{b.phone}</p>
            {b.map_embed_url && <a href={b.map_embed_url} target="_blank" rel="noreferrer" className="mt-2 inline-block text-xs font-semibold text-primary hover:underline">View map ↗</a>}
            <button onClick={() => setEditing(b as Branch)} className="mt-4 inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:bg-white/10">
              <Edit3 className="h-3 w-3" /> Edit
            </button>
          </div>
        ))}
        {!isLoading && (!data || data.length === 0) && (
          <p className="col-span-full rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/50">No branches yet.</p>
        )}
      </div>

      {editing && (
        <BranchModal
          branch={editing}
          onClose={() => setEditing(null)}
          onSave={(patch) => mut.mutate({ id: editing.id, patch }, { onSuccess: () => setEditing(null) })}
        />
      )}
    </div>
  );
}

function BranchModal({ branch, onClose, onSave }: { branch: Branch; onClose: () => void; onSave: (p: Record<string, unknown>) => void }) {
  const [form, setForm] = useState({
    name: branch.name, address: branch.address, phone: branch.phone,
    map_embed_url: branch.map_embed_url ?? "", sort_order: branch.sort_order,
  });
  const cls = "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm focus:border-primary focus:outline-none";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15151a] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold">Edit branch</h3>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 space-y-3">
          <F label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={cls} /></F>
          <F label="Address"><textarea rows={3} value={form.address} onChange={(e) => setForm({ ...form, address: e.target.value })} className={cls} /></F>
          <F label="Phone"><input value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className={cls} /></F>
          <F label="Map URL"><input value={form.map_embed_url} onChange={(e) => setForm({ ...form, map_embed_url: e.target.value })} className={cls} placeholder="https://maps.google.com/?q=…" /></F>
          <F label="Sort order"><input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} className={cls} /></F>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold hover:bg-white/10">Cancel</button>
          <button onClick={() => onSave({
            name: form.name.trim(), address: form.address.trim(), phone: form.phone.trim(),
            map_embed_url: form.map_embed_url.trim() || null, sort_order: Number(form.sort_order),
          })} className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground">Save</button>
        </div>
      </div>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">{label}</span>{children}</label>;
}

import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { Search, Edit3, X, Plus, Trash2, Upload, Camera } from "lucide-react";
import {
  getAllMenuItems,
  updateMenuItem,
  createMenuItem,
  deleteMenuItem,
} from "@/lib/api/admin.functions";
import { formatPrice } from "@/lib/format";

export const Route = createFileRoute("/admin/menu")({
  component: AdminMenuPage,
});

type Item = {
  id: string; category_id: string | null; slug: string; name: string;
  description: string | null; image_url: string | null;
  base_price: number; sale_price: number | null;
  featured: boolean; sort_order: number; available: boolean;
};

function AdminMenuPage() {
  const fn = useServerFn(getAllMenuItems);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "menu"], queryFn: () => fn() });
  const update = useServerFn(updateMenuItem);
  const create = useServerFn(createMenuItem);
  const del = useServerFn(deleteMenuItem);

  const refetch = () => qc.invalidateQueries({ queryKey: ["admin", "menu"] });

  const updateMut = useMutation({
    mutationFn: (v: { id: string; patch: Record<string, unknown> }) => update({ data: v }),
    onSuccess: () => { refetch(); toast.success("Saved"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const createMut = useMutation({
    mutationFn: (v: Record<string, unknown>) => create({ data: v as Parameters<typeof create>[0] extends { data: infer D } ? D : never }),
    onSuccess: () => { refetch(); toast.success("Item created"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const deleteMut = useMutation({
    mutationFn: (id: string) => del({ data: { id } }),
    onSuccess: () => { refetch(); toast.success("Deleted"); },
    onError: (e) => toast.error((e as Error).message),
  });

  const [q, setQ] = useState("");
  const [editing, setEditing] = useState<Item | null>(null);
  const [creating, setCreating] = useState(false);
  const items = (data?.items ?? []) as Item[];
  const cats = data?.categories ?? [];
  const catName = (id: string | null) => cats.find((c) => c.id === id)?.name ?? "—";
  const filtered = items.filter((i) => i.name.toLowerCase().includes(q.toLowerCase()));

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Menu</h1>
          <p className="text-sm text-white/60">Manage products, pricing, availability.</p>
        </div>
        <div className="flex items-center gap-2">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-white/40" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search…"
              className="w-56 rounded-full border border-white/10 bg-white/[0.04] pl-9 pr-4 py-2 text-sm placeholder-white/40 focus:border-primary focus:outline-none" />
          </div>
          <button onClick={() => setCreating(true)} className="inline-flex items-center gap-1 rounded-full gradient-fire px-4 py-2 text-xs font-bold text-white shadow-fire">
            <Plus className="h-3.5 w-3.5" /> Add product
          </button>
        </div>
      </header>

      {isLoading && <p className="text-sm text-white/60">Loading…</p>}

      {/* Desktop table */}
      <div className="hidden overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] sm:block">
        <table className="w-full text-sm">
          <thead className="bg-white/[0.04] text-left text-xs uppercase text-white/50">
            <tr><th className="px-4 py-3">Item</th><th>Category</th><th>Price</th><th>Featured</th><th>Available</th><th></th></tr>
          </thead>
          <tbody>
            {filtered.map((it) => (
              <tr key={it.id} className="border-t border-white/5">
                <td className="px-4 py-3">
                  <div className="flex items-center gap-3">
                    {it.image_url && <img src={it.image_url} alt="" loading="lazy" className="h-10 w-10 rounded-lg object-cover" />}
                    <div>
                      <p className="font-semibold">{it.name}</p>
                      <p className="text-xs text-white/40">{it.slug}</p>
                    </div>
                  </div>
                </td>
                <td className="text-white/60">{catName(it.category_id)}</td>
                <td>{it.sale_price ? <><b>{formatPrice(it.sale_price)}</b> <span className="text-xs text-white/40 line-through">{formatPrice(it.base_price)}</span></> : <b>{formatPrice(it.base_price)}</b>}</td>
                <td><Toggle on={it.featured} onChange={(v) => updateMut.mutate({ id: it.id, patch: { featured: v } })} /></td>
                <td><Toggle on={it.available} onChange={(v) => updateMut.mutate({ id: it.id, patch: { available: v } })} /></td>
                <td className="pr-4 text-right">
                  <div className="inline-flex gap-1">
                    <button onClick={() => setEditing(it)} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:bg-white/10">
                      <Edit3 className="h-3 w-3" /> Edit
                    </button>
                    <button onClick={() => confirm(`Delete "${it.name}"?`) && deleteMut.mutate(it.id)} className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/20">
                      <Trash2 className="h-3 w-3" />
                    </button>
                  </div>
                </td>
              </tr>
            ))}
            {!isLoading && filtered.length === 0 && <tr><td colSpan={6} className="p-8 text-center text-sm text-white/50">No items.</td></tr>}
          </tbody>
        </table>
      </div>

      {/* Mobile cards */}
      <div className="space-y-3 sm:hidden">
        {filtered.map((it) => (
          <div key={it.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex gap-3">
              {it.image_url && <img src={it.image_url} alt="" loading="lazy" className="h-14 w-14 shrink-0 rounded-lg object-cover" />}
              <div className="min-w-0 flex-1">
                <p className="truncate font-semibold">{it.name}</p>
                <p className="text-xs text-white/40">{catName(it.category_id)}</p>
                <p className="mt-1 text-sm font-bold">{formatPrice(it.sale_price ?? it.base_price)}</p>
              </div>
            </div>
            <div className="mt-3 flex items-center justify-between">
              <div className="flex gap-3 text-xs">
                <label className="flex items-center gap-1.5"><Toggle on={it.featured} onChange={(v) => updateMut.mutate({ id: it.id, patch: { featured: v } })} /> Featured</label>
                <label className="flex items-center gap-1.5"><Toggle on={it.available} onChange={(v) => updateMut.mutate({ id: it.id, patch: { available: v } })} /> Available</label>
              </div>
              <div className="flex gap-1">
                <button onClick={() => setEditing(it)} className="rounded-full bg-white/10 p-2"><Edit3 className="h-3 w-3" /></button>
                <button onClick={() => confirm(`Delete?`) && deleteMut.mutate(it.id)} className="rounded-full bg-red-500/20 p-2 text-red-300"><Trash2 className="h-3 w-3" /></button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {editing && (
        <ItemModal
          title="Edit item"
          initial={editing}
          categories={cats}
          onClose={() => setEditing(null)}
          onSave={(patch) => updateMut.mutate({ id: editing.id, patch }, { onSuccess: () => setEditing(null) })}
        />
      )}
      {creating && (
        <ItemModal
          title="New item"
          categories={cats}
          requireSlug
          onClose={() => setCreating(false)}
          onSave={(data) => createMut.mutate(data, { onSuccess: () => setCreating(false) })}
        />
      )}
    </div>
  );
}

function Toggle({ on, onChange }: { on: boolean; onChange: (v: boolean) => void }) {
  return (
    <button onClick={() => onChange(!on)} className={`relative h-5 w-9 rounded-full transition-colors ${on ? "bg-primary" : "bg-white/15"}`} aria-pressed={on}>
      <span className={`absolute top-0.5 h-4 w-4 rounded-full bg-white shadow transition-transform ${on ? "translate-x-4" : "translate-x-0.5"}`} />
    </button>
  );
}

function ItemModal({ title, initial, categories, requireSlug, onClose, onSave }: {
  title: string;
  initial?: Partial<Item>;
  categories: Array<{ id: string; name: string }>;
  requireSlug?: boolean;
  onClose: () => void;
  onSave: (data: Record<string, unknown>) => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    slug: initial?.slug ?? "",
    category_id: initial?.category_id ?? (categories[0]?.id ?? ""),
    description: initial?.description ?? "",
    base_price: initial?.base_price ?? 0,
    sale_price: initial?.sale_price ?? "" as number | string,
    image_url: initial?.image_url ?? "",
    available: initial?.available ?? true,
    featured: initial?.featured ?? false,
  });
  const [imagePreview, setImagePreview] = useState<string | null>(initial?.image_url ?? null);
  const [uploading, setUploading] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Convert file to base64 data URL for preview & storage
  async function handleFileSelected(file: File) {
    if (!file.type.startsWith("image/")) {
      toast.error("Please select an image file.");
      return;
    }
    setUploading(true);
    try {
      const dataUrl = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result as string);
        reader.onerror = reject;
        reader.readAsDataURL(file);
      });
      setImagePreview(dataUrl);
      setForm((f) => ({ ...f, image_url: dataUrl }));
    } catch {
      toast.error("Failed to read image file.");
    } finally {
      setUploading(false);
    }
  }

  const cls = "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2 text-sm focus:border-primary focus:outline-none";
  return (
    <div className="fixed inset-0 z-50 grid place-items-center bg-black/70 p-4" onClick={onClose}>
      <div className="w-full max-w-md rounded-2xl border border-white/10 bg-[#15151a] p-6" onClick={(e) => e.stopPropagation()}>
        <div className="flex items-center justify-between">
          <h3 className="font-display text-xl font-extrabold">{title}</h3>
          <button onClick={onClose} className="grid h-8 w-8 place-items-center rounded-full hover:bg-white/10"><X className="h-4 w-4" /></button>
        </div>
        <div className="mt-4 space-y-3">
          <F label="Name"><input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className={cls} /></F>
          {requireSlug && <F label="Slug (URL)"><input value={form.slug} onChange={(e) => setForm({ ...form, slug: e.target.value.toLowerCase().replace(/[^a-z0-9-]+/g, "-") })} className={cls} placeholder="e.g. veggie-supreme" /></F>}
          <F label="Category">
            <select value={form.category_id ?? ""} onChange={(e) => setForm({ ...form, category_id: e.target.value })} className={cls}>
              {categories.map((c) => <option key={c.id} value={c.id}>{c.name}</option>)}
            </select>
          </F>
          <F label="Description"><textarea rows={3} value={form.description ?? ""} onChange={(e) => setForm({ ...form, description: e.target.value })} className={cls} /></F>
          <div className="grid grid-cols-2 gap-3">
            <F label="Base price (Rs)"><input type="number" value={form.base_price} onChange={(e) => setForm({ ...form, base_price: Number(e.target.value) })} className={cls} /></F>
            <F label="Sale price (Rs)"><input type="number" value={form.sale_price as number | string} onChange={(e) => setForm({ ...form, sale_price: e.target.value })} className={cls} /></F>
          </div>

          {/* Image Upload Section */}
          <F label="Product Image">
            <div className="space-y-2">
              {/* Preview */}
              {imagePreview && (
                <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-white/10 bg-white/[0.04]">
                  <img src={imagePreview} alt="Preview" className="h-full w-full object-cover" />
                  <button
                    onClick={() => { setImagePreview(null); setForm((f) => ({ ...f, image_url: "" })); }}
                    className="absolute top-2 right-2 grid h-7 w-7 place-items-center rounded-full bg-black/60 text-white hover:bg-black/80"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                </div>
              )}
              {/* Upload buttons */}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  disabled={uploading}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold hover:bg-white/10 disabled:opacity-50"
                >
                  <Upload className="h-3.5 w-3.5" />
                  {uploading ? "Loading…" : "Upload File"}
                </button>
                <button
                  type="button"
                  onClick={() => cameraInputRef.current?.click()}
                  disabled={uploading}
                  className="flex-1 inline-flex items-center justify-center gap-2 rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-xs font-semibold hover:bg-white/10 disabled:opacity-50"
                >
                  <Camera className="h-3.5 w-3.5" />
                  Take Photo
                </button>
              </div>
              {/* Or paste URL */}
              <div className="flex items-center gap-2">
                <div className="h-px flex-1 bg-white/10" />
                <span className="text-xs text-white/40">or paste URL</span>
                <div className="h-px flex-1 bg-white/10" />
              </div>
              <input
                value={imagePreview?.startsWith("data:") ? "" : (form.image_url ?? "")}
                onChange={(e) => {
                  const url = e.target.value;
                  setForm((f) => ({ ...f, image_url: url }));
                  setImagePreview(url || null);
                }}
                className={cls}
                placeholder="https://…"
              />
              {/* Hidden file inputs */}
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelected(f); e.target.value = ""; }}
              />
              <input
                ref={cameraInputRef}
                type="file"
                accept="image/*"
                capture="environment"
                className="hidden"
                onChange={(e) => { const f = e.target.files?.[0]; if (f) handleFileSelected(f); e.target.value = ""; }}
              />
            </div>
          </F>

          <div className="flex gap-4 text-sm">
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.featured} onChange={(e) => setForm({ ...form, featured: e.target.checked })} /> Featured</label>
            <label className="flex items-center gap-2"><input type="checkbox" checked={form.available} onChange={(e) => setForm({ ...form, available: e.target.checked })} /> Available</label>
          </div>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold hover:bg-white/10">Cancel</button>
          <button
            onClick={() => {
              const payload: Record<string, unknown> = {
                name: form.name.trim(),
                category_id: form.category_id || null,
                description: form.description?.trim() || null,
                base_price: Number(form.base_price),
                sale_price: form.sale_price === "" ? null : Number(form.sale_price),
                image_url: form.image_url?.trim() || null,
                featured: form.featured,
                available: form.available,
              };
              if (requireSlug) payload.slug = form.slug.trim();
              onSave(payload);
            }}
            className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground"
          >Save</button>
        </div>
      </div>
    </div>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">{label}</span>{children}</label>;
}

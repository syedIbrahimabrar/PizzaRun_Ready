import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Plus, Edit3, Trash2, X } from "lucide-react";
import { getAllMenuItems, createCategory, updateCategory, deleteCategory } from "@/lib/api/admin.functions";

export const Route = createFileRoute("/admin/categories")({
  component: AdminCategoriesPage,
});

type Category = { id: string; name: string; slug: string; sort_order: number; active: boolean };

function AdminCategoriesPage() {
  const fn = useServerFn(getAllMenuItems);
  const createFn = useServerFn(createCategory);
  const updateFn = useServerFn(updateCategory);
  const deleteFn = useServerFn(deleteCategory);
  const qc = useQueryClient();

  const { data, isLoading } = useQuery({ queryKey: ["admin", "menu"], queryFn: () => fn() });
  const cats = (data?.categories ?? []) as Category[];
  const items = data?.items ?? [];
  const countFor = (id: string) => items.filter((i) => i.category_id === id).length;

  const refetch = () => {
    qc.invalidateQueries({ queryKey: ["admin", "menu"] });
    qc.invalidateQueries({ queryKey: ["categories"] });
  };
  const create = useMutation({
    mutationFn: (v: { name: string; slug: string; sort_order: number }) => createFn({ data: v }),
    onSuccess: () => { refetch(); toast.success("Category added"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const update = useMutation({
    mutationFn: (v: { id: string; patch: Record<string, unknown> }) => updateFn({ data: v }),
    onSuccess: () => { refetch(); toast.success("Saved"); },
    onError: (e) => toast.error((e as Error).message),
  });
  const del = useMutation({
    mutationFn: (id: string) => deleteFn({ data: { id } }),
    onSuccess: () => { refetch(); toast.success("Deleted"); },
    onError: (e) => toast.error((e as Error).message),
  });

  const [creating, setCreating] = useState(false);
  const [editing, setEditing] = useState<Category | null>(null);

  return (
    <div className="space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">Categories</h1>
          <p className="text-sm text-white/60">Add, rename, reorder or delete menu categories.</p>
        </div>
        <button onClick={() => setCreating(true)} className="inline-flex items-center gap-1 rounded-full gradient-fire px-4 py-2 text-xs font-bold text-white shadow-fire">
          <Plus className="h-3.5 w-3.5" /> New category
        </button>
      </header>

      {isLoading && <p className="text-sm text-white/60">Loading…</p>}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {cats.map((c) => (
          <div key={c.id} className="rounded-2xl border border-white/10 bg-white/[0.03] p-4">
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-display text-lg font-extrabold">{c.name}</p>
                <p className="mt-0.5 text-xs text-white/40">/{c.slug} · order {c.sort_order} · {countFor(c.id)} items</p>
              </div>
              <span className={`shrink-0 rounded-full px-2 py-0.5 text-[11px] font-bold ${c.active ? "bg-emerald-500/20 text-emerald-300" : "bg-white/10 text-white/50"}`}>
                {c.active ? "Active" : "Hidden"}
              </span>
            </div>
            <div className="mt-3 flex flex-wrap gap-2">
              <button onClick={() => setEditing(c)} className="inline-flex items-center gap-1 rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:bg-white/10">
                <Edit3 className="h-3 w-3" /> Edit
              </button>
              <button onClick={() => update.mutate({ id: c.id, patch: { active: !c.active } })} className="rounded-full border border-white/10 bg-white/[0.04] px-3 py-1.5 text-xs font-bold hover:bg-white/10">
                {c.active ? "Hide" : "Show"}
              </button>
              <button
                onClick={() => {
                  if (confirm(`Delete "${c.name}"? Items in this category will be uncategorized.`)) del.mutate(c.id);
                }}
                className="inline-flex items-center gap-1 rounded-full border border-red-500/30 bg-red-500/10 px-3 py-1.5 text-xs font-bold text-red-300 hover:bg-red-500/20"
              >
                <Trash2 className="h-3 w-3" /> Delete
              </button>
            </div>
          </div>
        ))}
        {!isLoading && cats.length === 0 && (
          <p className="col-span-full rounded-2xl border border-dashed border-white/10 bg-white/[0.02] p-8 text-center text-sm text-white/50">No categories yet.</p>
        )}
      </div>

      {creating && (
        <CategoryModal
          title="New category"
          onClose={() => setCreating(false)}
          onSave={(v) => create.mutate(v, { onSuccess: () => setCreating(false) })}
        />
      )}
      {editing && (
        <CategoryModal
          title={`Edit "${editing.name}"`}
          initial={editing}
          onClose={() => setEditing(null)}
          onSave={(v) => update.mutate({ id: editing.id, patch: v }, { onSuccess: () => setEditing(null) })}
        />
      )}
    </div>
  );
}

function slugify(s: string) {
  return s.toLowerCase().trim().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "");
}

function CategoryModal({ title, initial, onClose, onSave }: {
  title: string; initial?: Partial<Category>; onClose: () => void;
  onSave: (v: { name: string; slug: string; sort_order: number }) => void;
}) {
  const [form, setForm] = useState({
    name: initial?.name ?? "",
    slug: initial?.slug ?? "",
    sort_order: initial?.sort_order ?? 100,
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
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">Name</span>
            <input value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value, slug: initial?.slug ?? slugify(e.target.value) })} className={cls} />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">Slug</span>
            <input value={form.slug} onChange={(e) => setForm({ ...form, slug: slugify(e.target.value) })} className={cls} placeholder="e.g. pizzas" />
          </label>
          <label className="block">
            <span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">Sort order</span>
            <input type="number" value={form.sort_order} onChange={(e) => setForm({ ...form, sort_order: Number(e.target.value) })} className={cls} />
          </label>
        </div>
        <div className="mt-5 flex justify-end gap-2">
          <button onClick={onClose} className="rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-sm font-semibold hover:bg-white/10">Cancel</button>
          <button
            disabled={!form.name.trim() || !form.slug.trim()}
            onClick={() => onSave({ name: form.name.trim(), slug: form.slug.trim(), sort_order: Number(form.sort_order) })}
            className="rounded-full bg-primary px-5 py-2 text-sm font-bold text-primary-foreground disabled:opacity-50"
          >Save</button>
        </div>
      </div>
    </div>
  );
}

import { createFileRoute } from "@tanstack/react-router";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { Save } from "lucide-react";
import { getSiteSettings, updateSiteSettings } from "@/lib/api/admin.functions";

export const Route = createFileRoute("/admin/settings")({
  component: AdminSettings,
});

function AdminSettings() {
  const getFn = useServerFn(getSiteSettings);
  const saveFn = useServerFn(updateSiteSettings);
  const qc = useQueryClient();
  const { data, isLoading } = useQuery({ queryKey: ["admin", "settings"], queryFn: () => getFn() });

  const [form, setForm] = useState({
    delivery_fee: 100,
    business_hours: "",
    facebook_url: "",
    instagram_url: "",
    contact_email: "",
    contact_phone: "",
    hero_title: "",
    hero_subtitle: "",
  });

  useEffect(() => {
    if (data) {
      setForm({
        delivery_fee: Number(data.delivery_fee ?? 100),
        business_hours: data.business_hours ?? "",
        facebook_url: data.facebook_url ?? "",
        instagram_url: data.instagram_url ?? "",
        contact_email: data.contact_email ?? "",
        contact_phone: data.contact_phone ?? "",
        hero_title: data.hero_title ?? "",
        hero_subtitle: data.hero_subtitle ?? "",
      });
    }
  }, [data]);

  const mut = useMutation({
    mutationFn: (payload: Record<string, unknown>) => saveFn({ data: payload }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ["admin", "settings"] }); toast.success("Settings saved"); },
    onError: (e) => toast.error((e as Error).message),
  });

  function save() {
    mut.mutate({
      delivery_fee: Number(form.delivery_fee),
      business_hours: form.business_hours,
      facebook_url: form.facebook_url || null,
      instagram_url: form.instagram_url || null,
      contact_email: form.contact_email || null,
      contact_phone: form.contact_phone || null,
      hero_title: form.hero_title || null,
      hero_subtitle: form.hero_subtitle || null,
    });
  }

  const cls = "w-full rounded-xl border border-white/10 bg-white/[0.04] px-3 py-2.5 text-sm focus:border-primary focus:outline-none";

  return (
    <div className="space-y-6">
      <header>
        <h1 className="font-display text-3xl font-extrabold">Settings</h1>
        <p className="text-sm text-white/60">Site-wide configuration shown on the customer storefront.</p>
      </header>

      {isLoading && <p className="text-sm text-white/60">Loading…</p>}

      <div className="grid gap-6 lg:grid-cols-2">
        <Card title="Orders">
          <F label="Delivery fee (Rs)"><input type="number" value={form.delivery_fee} onChange={(e) => setForm({ ...form, delivery_fee: Number(e.target.value) })} className={cls} /></F>
          <F label="Business hours"><input value={form.business_hours} onChange={(e) => setForm({ ...form, business_hours: e.target.value })} className={cls} placeholder="11:00 AM – 2:00 AM, daily" /></F>
        </Card>

        <Card title="Contact">
          <F label="Contact email"><input type="email" value={form.contact_email} onChange={(e) => setForm({ ...form, contact_email: e.target.value })} className={cls} /></F>
          <F label="Contact phone"><input value={form.contact_phone} onChange={(e) => setForm({ ...form, contact_phone: e.target.value })} className={cls} /></F>
        </Card>

        <Card title="Social media">
          <F label="Facebook URL"><input value={form.facebook_url} onChange={(e) => setForm({ ...form, facebook_url: e.target.value })} className={cls} /></F>
          <F label="Instagram URL"><input value={form.instagram_url} onChange={(e) => setForm({ ...form, instagram_url: e.target.value })} className={cls} /></F>
        </Card>

        <Card title="Homepage hero">
          <F label="Headline"><input value={form.hero_title} onChange={(e) => setForm({ ...form, hero_title: e.target.value })} className={cls} placeholder="Hot. Fast. Pizza Run." /></F>
          <F label="Subtitle"><textarea rows={3} value={form.hero_subtitle} onChange={(e) => setForm({ ...form, hero_subtitle: e.target.value })} className={cls} /></F>
        </Card>
      </div>

      <div className="flex justify-end">
        <button onClick={save} disabled={mut.isPending} className="inline-flex items-center gap-2 rounded-full gradient-fire px-6 py-3 text-sm font-bold text-white shadow-fire disabled:opacity-60">
          <Save className="h-4 w-4" />
          {mut.isPending ? "Saving…" : "Save changes"}
        </button>
      </div>
    </div>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-2xl border border-white/10 bg-white/[0.03] p-6">
      <h2 className="font-display text-lg font-bold">{title}</h2>
      <div className="mt-4 space-y-3">{children}</div>
    </section>
  );
}

function F({ label, children }: { label: string; children: React.ReactNode }) {
  return <label className="block"><span className="mb-1 block text-xs font-semibold uppercase tracking-wide text-white/60">{label}</span>{children}</label>;
}

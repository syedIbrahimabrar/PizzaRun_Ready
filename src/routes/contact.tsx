import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Mail, MapPin, Phone, Send, Instagram, Facebook } from "lucide-react";
import { toast } from "sonner";
import { z } from "zod";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getBranches } from "@/lib/api/menu.functions";
import { BRAND } from "@/lib/brand";

export const Route = createFileRoute("/contact")({
  head: () => ({
    meta: [
      { title: "Contact — Pizza Run" },
      { name: "description", content: "Reach out to Pizza Run Karachi. Call us, message on WhatsApp, or send us a note." },
      { property: "og:title", content: "Contact Pizza Run" },
      { property: "og:description", content: "Get in touch with Pizza Run Karachi." },
    ],
  }),
  component: ContactPage,
});

const ContactSchema = z.object({
  name: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  message: z.string().trim().min(5).max(1000),
});

function ContactPage() {
  const fn = useServerFn(getBranches);
  const { data } = useQuery({ queryKey: ["branches"], queryFn: () => fn() });
  const branch = (data ?? [])[0];

  const phone = (branch?.phone ?? BRAND.primaryPhone).replace(/\s+/g, "");
  const wa = (branch?.whatsapp_number ?? branch?.phone ?? BRAND.whatsappNumber).replace(/\D/g, "");
  const insta = branch?.instagram_url ?? BRAND.instagramUrl;
  const fb = branch?.facebook_url ?? BRAND.facebookUrl;
  const email = branch?.email ?? BRAND.email;

  const [form, setForm] = useState({ name: "", phone: "", message: "" });
  const [sending, setSending] = useState(false);

  function submit(e: React.FormEvent) {
    e.preventDefault();
    const parsed = ContactSchema.safeParse(form);
    if (!parsed.success) { toast.error("Please fill in all fields correctly."); return; }
    if (!wa) { toast.error("WhatsApp unavailable."); return; }
    setSending(true);
    const text = `Hi Pizza Run!%0A%0AName: ${parsed.data.name}%0APhone: ${parsed.data.phone}%0A%0A${parsed.data.message}`;
    window.open(`https://wa.me/${wa}?text=${text}`, "_blank");
    toast.success("Opening WhatsApp…");
    setSending(false);
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Contact</p>
        <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Let's talk pizza</h1>
        <p className="max-w-2xl text-muted-foreground">Call, WhatsApp, or message us — we're at your service.</p>
      </header>

      <div className="mt-10 grid gap-8 md:grid-cols-2">
        <div className="space-y-4">
          <ActionTile icon={<Phone className="h-5 w-5" />} bg="gradient-fire" label="Call us" sub={phone} href={`tel:${phone}`} />
          <ActionTile icon={<Send className="h-5 w-5" />} bg="bg-[oklch(0.65_0.18_150)]" label="WhatsApp" sub="Chat with us" href={`https://wa.me/${wa}`} external />
          <ActionTile icon={<Instagram className="h-5 w-5" />} bg="bg-[oklch(0.55_0.2_330)]" label="Instagram" sub="Follow us" href={insta} external />
          <ActionTile icon={<Facebook className="h-5 w-5" />} bg="bg-[oklch(0.55_0.2_260)]" label="Facebook" sub="Like our page" href={fb} external />
          <ActionTile icon={<Mail className="h-5 w-5" />} bg="bg-foreground text-background" label="Email" sub={email} href={`mailto:${email}`} />

          {branch && (
            <div className="rounded-3xl border border-border bg-card p-5">
              <div className="flex items-center gap-3">
                <div className="grid h-10 w-10 place-items-center rounded-xl bg-muted"><MapPin className="h-4 w-4 text-primary" /></div>
                <p className="font-display text-base font-bold">Our Branch</p>
              </div>
              <div className="mt-3 text-sm">
                <p className="font-bold">{branch.name}</p>
                <p className="text-muted-foreground">{branch.address}</p>
                <p className="text-xs text-muted-foreground">{branch.phone}</p>
              </div>
            </div>
          )}
        </div>

        <form onSubmit={submit} className="rounded-3xl border border-border bg-card p-6 sm:p-8">
          <h2 className="font-display text-xl font-bold">Send us a message</h2>
          <p className="mt-1 text-sm text-muted-foreground">We'll respond on WhatsApp.</p>
          <div className="mt-6 space-y-4">
            <Field label="Your name">
              <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none" />
            </Field>
            <Field label="Phone">
              <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })} className="w-full rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none" />
            </Field>
            <Field label="Message">
              <textarea required rows={4} value={form.message} onChange={(e) => setForm({ ...form, message: e.target.value })} className="w-full resize-none rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none" />
            </Field>
            <button disabled={sending} type="submit" className="inline-flex items-center gap-2 rounded-full gradient-fire px-6 py-3 text-sm font-bold text-white shadow-fire disabled:opacity-50">
              <Send className="h-4 w-4" /> Send via WhatsApp
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ActionTile({ icon, bg, label, sub, href, external }: { icon: React.ReactNode; bg: string; label: string; sub: string; href: string; external?: boolean }) {
  return (
    <a
      href={href}
      {...(external ? { target: "_blank", rel: "noreferrer noopener" } : {})}
      className="flex w-full items-center gap-4 rounded-3xl border border-border bg-card p-5 text-left hover-lift"
    >
      <div className={`grid h-12 w-12 place-items-center rounded-2xl ${bg} text-white`}>{icon}</div>
      <div>
        <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">{sub}</p>
        <p className="font-display text-lg font-bold">{label}</p>
      </div>
    </a>
  );
}

function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

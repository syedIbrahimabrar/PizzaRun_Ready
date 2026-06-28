import { createFileRoute } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions, useMutation, useQueryClient } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { useState } from "react";
import { toast } from "sonner";
import { Star, Send } from "lucide-react";
import { getApprovedReviews, submitReview } from "@/lib/api/menu.functions";
import { StarRating } from "@/components/star-rating";

const reviewsQO = queryOptions({ queryKey: ["reviews"], queryFn: () => getApprovedReviews() });

export const Route = createFileRoute("/reviews")({
  head: () => ({
    meta: [
      { title: "Customer Reviews — Pizza Run" },
      { name: "description", content: "Real reviews from real Pizza Run customers. Read what Karachi is saying about our pizzas." },
      { property: "og:title", content: "Pizza Run — Customer Reviews" },
      { property: "og:description", content: "5-star reviews from loyal Pizza Run customers." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(reviewsQO),
  component: ReviewsPage,
});

function ReviewsPage() {
  const { data } = useSuspenseQuery(reviewsQO);
  const avg = data.length ? data.reduce((s, r) => s + r.rating, 0) / data.length : 0;
  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6 sm:py-16">
      <header className="text-center">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Reviews</p>
        <h1 className="mt-2 font-display text-4xl font-extrabold sm:text-5xl">What Karachi is saying</h1>
        <div className="mt-4 inline-flex items-center gap-3 rounded-full border border-border bg-card px-4 py-2">
          <StarRating rating={Math.round(avg)} />
          <span className="text-sm font-semibold">{avg.toFixed(1)} / 5 — {data.length} reviews</span>
        </div>
      </header>

      <ReviewForm />

      <div className="mt-12 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.map((r) => (
          <figure key={r.id} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6">
            <StarRating rating={r.rating} />
            <blockquote className="text-base leading-relaxed text-foreground/90">"{r.body}"</blockquote>
            <figcaption className="mt-auto pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">— {r.customer_name}</figcaption>
          </figure>
        ))}
        {data.length === 0 && (
          <p className="col-span-full rounded-3xl border border-dashed border-border bg-card p-10 text-center text-sm text-muted-foreground">
            Be the first to leave a review!
          </p>
        )}
      </div>
    </div>
  );
}

function ReviewForm() {
  const fn = useServerFn(submitReview);
  const qc = useQueryClient();
  const [form, setForm] = useState({ orderNumber: "", phone: "", customerName: "", rating: 5, body: "" });
  const [hoverStar, setHoverStar] = useState(0);

  const mut = useMutation({
    mutationFn: (v: typeof form) => fn({ data: v }),
    onSuccess: () => {
      toast.success("Thanks for your review! 🎉");
      qc.invalidateQueries({ queryKey: ["reviews"] });
      setForm({ orderNumber: "", phone: "", customerName: "", rating: 5, body: "" });
    },
    onError: (e) => toast.error((e as Error).message),
  });

  return (
    <section className="mx-auto mt-10 max-w-2xl rounded-3xl border border-border bg-card p-6 sm:p-8">
      <h2 className="font-display text-2xl font-extrabold">Leave a review</h2>
      <p className="mt-1 text-sm text-muted-foreground">Verified by your order number — only customers can review.</p>
      <form
        onSubmit={(e) => { e.preventDefault(); mut.mutate(form); }}
        className="mt-5 space-y-4"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Order number">
            <input required value={form.orderNumber} onChange={(e) => setForm({ ...form, orderNumber: e.target.value })}
              placeholder="PR-XXXXXX" className={inputCls} />
          </Field>
          <Field label="Phone on order">
            <input required value={form.phone} onChange={(e) => setForm({ ...form, phone: e.target.value })}
              placeholder="03XX-XXXXXXX" className={inputCls} />
          </Field>
        </div>
        <Field label="Your name (optional — uses order name if blank)">
          <input value={form.customerName} onChange={(e) => setForm({ ...form, customerName: e.target.value })} className={inputCls} />
        </Field>
        <Field label="Rating">
          <div className="flex gap-1">
            {[1, 2, 3, 4, 5].map((n) => (
              <button key={n} type="button" onMouseEnter={() => setHoverStar(n)} onMouseLeave={() => setHoverStar(0)} onClick={() => setForm({ ...form, rating: n })} aria-label={`${n} stars`}>
                <Star className={`h-7 w-7 transition-colors ${n <= (hoverStar || form.rating) ? "fill-accent text-accent" : "text-muted-foreground/40"}`} />
              </button>
            ))}
          </div>
        </Field>
        <Field label="Your review">
          <textarea required rows={4} value={form.body} onChange={(e) => setForm({ ...form, body: e.target.value })} placeholder="Tell us what you thought…" className={`${inputCls} resize-none`} />
        </Field>
        <button type="submit" disabled={mut.isPending} className="inline-flex items-center gap-2 rounded-full gradient-fire px-6 py-3 text-sm font-bold text-white shadow-fire disabled:opacity-50">
          <Send className="h-4 w-4" /> {mut.isPending ? "Submitting…" : "Submit review"}
        </button>
      </form>
    </section>
  );
}

const inputCls = "w-full rounded-xl border border-border bg-background px-4 py-3 text-sm focus:border-primary focus:outline-none";
function Field({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold uppercase tracking-wide text-muted-foreground">{label}</span>
      {children}
    </label>
  );
}

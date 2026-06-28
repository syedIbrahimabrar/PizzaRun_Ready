import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { getDeals } from "@/lib/api/menu.functions";
import { imageForDeal } from "@/lib/assets";
import { formatPrice } from "@/lib/format";

const dealsQO = queryOptions({ queryKey: ["deals"], queryFn: () => getDeals() });

export const Route = createFileRoute("/deals")({
  head: () => ({
    meta: [
      { title: "Deals & Offers — Pizza Run" },
      { name: "description", content: "Combo deals, family feasts and limited-time offers from Pizza Run Karachi." },
      { property: "og:title", content: "Pizza Run Deals — Family Feasts & Combos" },
      { property: "og:description", content: "Save big on family feasts, duo combos and fire-lovers boxes." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(dealsQO),
  component: DealsPage,
});

function DealsPage() {
  const { data } = useSuspenseQuery(dealsQO);
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Deals</p>
        <h1 className="font-display text-4xl font-extrabold sm:text-5xl">More pizza, less rupees</h1>
        <p className="max-w-2xl text-muted-foreground">Hand-built combos for solo cravings, duos, and full-on family feasts.</p>
      </header>

      <div className="mt-10 grid gap-6 md:grid-cols-2">
        {data.map((d) => {
          const savings = d.original_price ? Number(d.original_price) - Number(d.price) : 0;
          return (
            <article key={d.id} className="group relative overflow-hidden rounded-3xl border border-border bg-card hover-lift">
              <div className="aspect-[16/9] overflow-hidden">
                <img src={imageForDeal(d.title)} alt={d.title} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
              </div>
              <div className="p-6">
                <div className="flex items-start justify-between gap-3">
                  <h2 className="font-display text-2xl font-bold">{d.title}</h2>
                  {savings > 0 && (
                    <span className="shrink-0 rounded-full bg-accent/15 px-2.5 py-1 text-xs font-bold text-accent">
                      Save {formatPrice(savings)}
                    </span>
                  )}
                </div>
                {d.description && <p className="mt-2 text-sm text-muted-foreground">{d.description}</p>}
                <div className="mt-5 flex items-center justify-between">
                  <div className="flex items-baseline gap-2">
                    <span className="font-display text-3xl font-extrabold text-primary">{formatPrice(d.price)}</span>
                    {d.original_price && <span className="text-sm text-muted-foreground line-through">{formatPrice(d.original_price)}</span>}
                  </div>
                  <Link to="/menu" className="rounded-full gradient-fire px-5 py-2.5 text-sm font-bold text-white shadow-fire">Order now</Link>
                </div>
              </div>
            </article>
          );
        })}
      </div>
    </div>
  );
}

import { createFileRoute, Link, notFound, useNavigate } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { useState } from "react";
import { ChevronLeft, Minus, Plus, ShoppingBag } from "lucide-react";
import { getMenuItem, getPizzaOptions } from "@/lib/api/menu.functions";
import { imageForSlug } from "@/lib/assets";
import { formatPrice } from "@/lib/format";
import { addToCartWithToast } from "@/components/add-to-cart-toast";

const itemQO = (slug: string) =>
  queryOptions({ queryKey: ["menuItem", slug], queryFn: () => getMenuItem({ data: { slug } }) });
const optionsQO = queryOptions({ queryKey: ["pizzaOptions"], queryFn: () => getPizzaOptions() });

export const Route = createFileRoute("/menu/$slug")({
  head: ({ params }) => ({
    meta: [
      { title: `${params.slug.replace(/-/g, " ")} — Pizza Run` },
      { name: "description", content: `Order ${params.slug.replace(/-/g, " ")} from Pizza Run. Fast delivery in Karachi.` },
    ],
  }),
  loader: async ({ params, context }) => {
    const item = await context.queryClient.ensureQueryData(itemQO(params.slug));
    if (!item) throw notFound();
    context.queryClient.ensureQueryData(optionsQO);
  },
  component: ItemPage,
  notFoundComponent: () => (
    <div className="mx-auto max-w-xl px-4 py-24 text-center">
      <h1 className="font-display text-2xl font-bold">Item not found</h1>
      <Link to="/menu" className="mt-4 inline-block text-primary hover:underline">Back to menu</Link>
    </div>
  ),
});

function ItemPage() {
  const { slug } = Route.useParams();
  const { data } = useSuspenseQuery(itemQO(slug));
  const { data: opts } = useSuspenseQuery(optionsQO);
  const navigate = useNavigate();
  // Loader throws notFound() if item is missing, so data is non-null here.
  const item = data!;

  const isPizza = item.category?.slug === "pizzas";
  const base = Number(item.sale_price ?? item.base_price);

  const [sizeId, setSizeId] = useState<string | null>(isPizza ? opts.sizes[0]?.id ?? null : null);
  const [crustId, setCrustId] = useState<string | null>(isPizza ? opts.crusts[0]?.id ?? null : null);
  const [toppingIds, setToppingIds] = useState<string[]>([]);
  const [qty, setQty] = useState(1);

  const size = opts.sizes.find((s) => s.id === sizeId);
  const crust = opts.crusts.find((c) => c.id === crustId);
  const toppings = opts.toppings.filter((t) => toppingIds.includes(t.id));
  const unitPrice = base + Number(size?.price_delta ?? 0) + Number(crust?.price_delta ?? 0);
  const toppingTotal = toppings.reduce((s, t) => s + Number(t.price), 0);
  const total = (unitPrice + toppingTotal) * qty;

  function handleAdd() {
    addToCartWithToast({
      menuItemId: item.id,
      slug: item.slug,
      name: item.name,
      unitPrice,
      qty,
      size: size?.name,
      crust: crust?.name,
      toppings: toppings.map((t) => ({ name: t.name, price: Number(t.price) })),
      image: imageForSlug(item.slug),
    });
  }

  return (
    <div className="mx-auto max-w-6xl px-4 py-8 sm:px-6 sm:py-12">
      <Link to="/menu" className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-foreground">
        <ChevronLeft className="h-4 w-4" /> Back to menu
      </Link>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        <div className="overflow-hidden rounded-3xl border border-border bg-muted">
          <img src={imageForSlug(item.slug)} alt={item.name} className="aspect-square w-full object-cover" />
        </div>
        <div>
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">{item.category?.name}</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{item.name}</h1>
          {item.description && <p className="mt-3 text-muted-foreground">{item.description}</p>}

          {isPizza && (
            <div className="mt-8 space-y-6">
              <OptionGroup title="Size">
                {opts.sizes.map((s) => (
                  <OptionPill key={s.id} active={s.id === sizeId} onClick={() => setSizeId(s.id)}>
                    <span>{s.name}</span>
                    {Number(s.price_delta) > 0 && <span className="ml-2 text-xs opacity-70">+{formatPrice(s.price_delta)}</span>}
                  </OptionPill>
                ))}
              </OptionGroup>
              <OptionGroup title="Crust">
                {opts.crusts.map((c) => (
                  <OptionPill key={c.id} active={c.id === crustId} onClick={() => setCrustId(c.id)}>
                    <span>{c.name}</span>
                    {Number(c.price_delta) > 0 && <span className="ml-2 text-xs opacity-70">+{formatPrice(c.price_delta)}</span>}
                  </OptionPill>
                ))}
              </OptionGroup>
              <OptionGroup title="Extra toppings (optional)">
                {opts.toppings.map((t) => {
                  const active = toppingIds.includes(t.id);
                  return (
                    <OptionPill
                      key={t.id}
                      active={active}
                      onClick={() => setToppingIds((cur) => (active ? cur.filter((x) => x !== t.id) : [...cur, t.id]))}
                    >
                      <span>{t.name}</span>
                      <span className="ml-2 text-xs opacity-70">+{formatPrice(t.price)}</span>
                    </OptionPill>
                  );
                })}
              </OptionGroup>
            </div>
          )}

          <div className="mt-8 flex flex-wrap items-center gap-4">
            <div className="flex items-center gap-1 rounded-full border border-border bg-card p-1">
              <button type="button" aria-label="Decrease" onClick={() => setQty((q) => Math.max(1, q - 1))} className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted"><Minus className="h-4 w-4" /></button>
              <span className="w-8 text-center font-bold">{qty}</span>
              <button type="button" aria-label="Increase" onClick={() => setQty((q) => Math.min(50, q + 1))} className="grid h-10 w-10 place-items-center rounded-full hover:bg-muted"><Plus className="h-4 w-4" /></button>
            </div>
            <div className="font-display text-2xl font-extrabold">{formatPrice(total)}</div>
          </div>

          <div className="mt-6 flex flex-wrap gap-3">
            <button onClick={handleAdd} className="inline-flex items-center gap-2 rounded-full gradient-fire px-6 py-3.5 text-sm font-bold text-white shadow-fire transition-transform hover:scale-105">
              <ShoppingBag className="h-4 w-4" /> Add to cart
            </button>
            <button
              onClick={() => { handleAdd(); navigate({ to: "/checkout" }); }}
              className="rounded-full border border-border bg-card px-6 py-3.5 text-sm font-bold hover:bg-muted"
            >
              Buy now
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

function OptionGroup({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wide text-muted-foreground">{title}</p>
      <div className="flex flex-wrap gap-2">{children}</div>
    </div>
  );
}

function OptionPill({ active, onClick, children }: { active?: boolean; onClick?: () => void; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`inline-flex items-center rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
        active ? "border-primary bg-primary text-primary-foreground" : "border-border bg-card hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}

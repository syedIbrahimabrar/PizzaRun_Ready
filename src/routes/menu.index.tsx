import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMenu, getCategories } from "@/lib/api/menu.functions";
import { MenuCard } from "@/components/menu-card";
import { useMemo, useState } from "react";

export const Route = createFileRoute("/menu/")({
  head: () => ({
    meta: [
      { title: "Menu — Pizza Run" },
      { name: "description", content: "Pizzas, burgers, fries, sandwiches, pasta, drinks and desserts. Browse the full Pizza Run menu and order online." },
      { property: "og:title", content: "Pizza Run Menu — Pizzas, Burgers & More" },
      { property: "og:description", content: "Browse Pizza Run's full menu and order online." },
    ],
  }),
  component: MenuPage,
});

function MenuPage() {
  const menuFn = useServerFn(getMenu);
  const catsFn = useServerFn(getCategories);

  const { data: items = [], isLoading: itemsLoading } = useQuery({
    queryKey: ["menu", "bufferzone"],
    queryFn: () => menuFn({ data: { branch: "bufferzone" } }),
  });
  const { data: cats = [] } = useQuery({ queryKey: ["categories"], queryFn: () => catsFn() });

  const [active, setActive] = useState<string>("all");

  const grouped = useMemo(
    () => cats.map((c) => ({ ...c, items: items.filter((i) => i.category_id === c.id) })),
    [cats, items],
  );

  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-16">
      <header className="space-y-3">
        <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Menu</p>
        <h1 className="font-display text-4xl font-extrabold sm:text-5xl">Pick your perfect bite</h1>
        <p className="text-sm text-muted-foreground">Fresh from our Buffer Zone kitchen.</p>
      </header>

      <div className="mt-8 -mx-4 overflow-x-auto px-4 sm:mx-0 sm:px-0">
        <div className="flex min-w-max items-center gap-2">
          <CategoryChip active={active === "all"} onClick={() => setActive("all")}>All</CategoryChip>
          {cats.map((c) => (
            <CategoryChip key={c.id} active={active === c.slug} onClick={() => setActive(c.slug)}>
              {c.name}
            </CategoryChip>
          ))}
        </div>
      </div>

      {itemsLoading ? (
        <p className="mt-10 text-center text-sm text-muted-foreground">Loading menu…</p>
      ) : (
        <div className="mt-10 space-y-14">
          {grouped
            .filter((g) => active === "all" || g.slug === active)
            .map((g) => (
              <section key={g.id} id={g.slug} className="scroll-mt-24">
                <div className="mb-5 flex items-end justify-between">
                  <h2 className="font-display text-2xl font-bold sm:text-3xl">{g.name}</h2>
                  <span className="text-xs text-muted-foreground">{g.items.length} items</span>
                </div>
                {g.items.length === 0 ? (
                  <p className="rounded-2xl border border-dashed border-border bg-card p-8 text-center text-sm text-muted-foreground">
                    Coming soon.
                  </p>
                ) : (
                  <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
                    {g.items.map((it) => <MenuCard key={it.id} item={it} />)}
                  </div>
                )}
              </section>
            ))}
        </div>
      )}

      <div className="mt-16 rounded-3xl border border-border bg-card p-6 text-center sm:p-10">
        <p className="text-sm text-muted-foreground">Need to talk to a human?</p>
        <Link to="/contact" className="mt-2 inline-block font-display text-xl font-bold text-primary hover:underline">Get in touch →</Link>
      </div>
    </div>
  );
}

function CategoryChip({ children, active, onClick }: { children: React.ReactNode; active?: boolean; onClick?: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition-colors ${
        active ? "border-primary bg-primary text-primary-foreground shadow-fire" : "border-border bg-card text-foreground hover:bg-muted"
      }`}
    >
      {children}
    </button>
  );
}

import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Flame, Heart, Leaf, Award, MapPin, Phone, Mail, Clock } from "lucide-react";
import { ASSETS } from "@/lib/assets";
import { BRAND } from "@/lib/brand";
import { getBranches } from "@/lib/api/menu.functions";

const branchesQO = queryOptions({ queryKey: ["branches"], queryFn: () => getBranches() });

export const Route = createFileRoute("/about")({
  head: () => ({
    meta: [
      { title: "About Us — Pizza Run Buffer Zone, Karachi" },
      { name: "description", content: "Pizza Run is Karachi's premium yet economical pizza brand from Buffer Zone, North Nazimabad. Wood-fired pizzas made with real cheese, fresh dough, and bold flavors." },
      { property: "og:title", content: "About Pizza Run" },
      { property: "og:description", content: "Premium ingredients. Economical prices. Visit our Buffer Zone branch in Karachi." },
    ],
  }),
  loader: ({ context }) => context.queryClient.ensureQueryData(branchesQO),
  component: AboutPage,
});

function AboutPage() {
  const { data } = useSuspenseQuery(branchesQO);
  const branch = data[0];

  return (
    <div>
      <section className="relative overflow-hidden bg-brand-charcoal text-white">
        <img src={ASSETS.hero} alt="" className="absolute inset-0 h-full w-full object-cover opacity-40" />
        <div className="absolute inset-0 bg-gradient-to-br from-black/80 to-primary/30" />
        <div className="relative mx-auto max-w-4xl px-4 py-20 text-center sm:px-6 sm:py-28">
          <p className="text-xs font-bold uppercase tracking-[0.18em] text-accent">Our story</p>
          <h1 className="mt-3 font-display text-4xl font-extrabold sm:text-6xl">Made for Karachi.<br/><span className="text-gradient-fire">Built on flavor.</span></h1>
          <p className="mx-auto mt-5 max-w-2xl text-white/80">Pizza Run started with a simple idea: real, fresh, wood-fired pizza shouldn't cost a fortune. From our kitchen in Buffer Zone, North Nazimabad, we've stayed true to honest ingredients and bold flavor.</p>
        </div>
      </section>

      <section className="mx-auto max-w-5xl px-4 py-16 sm:px-6 sm:py-24">
        <div className="grid gap-10 md:grid-cols-2">
          <div>
            <h2 className="font-display text-3xl font-extrabold">Why we exist</h2>
            <p className="mt-4 text-muted-foreground">We believe a great meal should bring people together — not break the bank. So we built a kitchen, sourced the best ingredients we could find, and priced our food the way friends would price it for friends.</p>
            <p className="mt-3 text-muted-foreground">Every pizza is hand-stretched and fire-baked to order. Every burger is grilled fresh. Every order is treated like it's going to our own family.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            {[
              { icon: Flame, title: "Fire-baked", body: "Real heat, real flavor." },
              { icon: Heart, title: "Made fresh", body: "Never frozen, never reheated." },
              { icon: Leaf, title: "Premium cheese", body: "Real mozzarella, never substitutes." },
              { icon: Award, title: "Loved locally", body: "5-star rated across the neighborhood." },
            ].map((v) => (
              <div key={v.title} className="rounded-3xl border border-border bg-card p-5">
                <div className="grid h-11 w-11 place-items-center rounded-2xl gradient-fire text-white"><v.icon className="h-5 w-5" /></div>
                <h3 className="mt-3 font-display text-lg font-bold">{v.title}</h3>
                <p className="mt-1 text-sm text-muted-foreground">{v.body}</p>
              </div>
            ))}
          </div>
        </div>

        {branch && (
          <div className="mt-16">
            <div className="mb-6">
              <p className="text-xs font-bold uppercase tracking-[0.18em] text-primary">Visit us</p>
              <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">Our Buffer Zone branch</h2>
              <p className="mt-2 max-w-2xl text-muted-foreground">One kitchen, fully focused on getting fresh, hot pizza to your door.</p>
            </div>
            <div className="overflow-hidden rounded-3xl border border-border bg-card">
              <div className="grid md:grid-cols-2">
                <div className="aspect-[16/12] w-full bg-muted md:aspect-auto">
                  {branch.map_embed_url && (
                    <iframe
                      title={branch.name}
                      src={branch.map_embed_url}
                      className="h-full w-full border-0"
                      loading="lazy"
                      referrerPolicy="no-referrer-when-downgrade"
                    />
                  )}
                </div>
                <div className="p-6 sm:p-8">
                  <h3 className="font-display text-2xl font-bold">{branch.name}</h3>
                  <ul className="mt-4 space-y-3 text-sm">
                    <li className="flex items-start gap-2 text-muted-foreground">
                      <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>{branch.address}</span>
                    </li>
                    <li className="flex items-start gap-2 text-muted-foreground">
                      <Phone className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <a href={`tel:${branch.phone}`} className="hover:text-foreground">{branch.phone}</a>
                    </li>
                    <li className="flex items-start gap-2 text-muted-foreground">
                      <Mail className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <a href={`mailto:${branch.email ?? BRAND.email}`} className="hover:text-foreground break-all">{branch.email ?? BRAND.email}</a>
                    </li>
                    <li className="flex items-start gap-2 text-muted-foreground">
                      <Clock className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
                      <span>Open daily · Fast delivery in 30–45 min</span>
                    </li>
                  </ul>
                  <div className="mt-5 flex flex-wrap gap-3">
                    <a href={`tel:${branch.phone}`} className="inline-flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-primary-foreground">
                      <Phone className="h-4 w-4" /> Call us
                    </a>
                    <a
                      href={`https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(branch.address)}`}
                      target="_blank"
                      rel="noreferrer noopener"
                      className="inline-flex items-center gap-2 rounded-full border border-border bg-card px-5 py-2.5 text-sm font-bold hover:bg-muted"
                    >
                      Get directions
                    </a>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        <div className="mt-12 rounded-3xl gradient-fire p-8 text-white sm:p-12">
          <h3 className="font-display text-2xl font-bold sm:text-3xl">Ready to taste the difference?</h3>
          <p className="mt-2 max-w-2xl text-white/90">Pick your favorite pizza or build your own — we'll take it from there.</p>
          <Link to="/menu" className="mt-5 inline-block rounded-full bg-white px-6 py-3 text-sm font-bold text-primary hover:bg-white/90">View Menu</Link>
        </div>
      </section>
    </div>
  );
}

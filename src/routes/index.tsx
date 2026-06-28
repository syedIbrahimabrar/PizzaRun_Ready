import { createFileRoute, Link } from "@tanstack/react-router";
import { useSuspenseQuery, queryOptions } from "@tanstack/react-query";
import { Suspense } from "react";
import { Flame, Truck, ShieldCheck, Clock, ArrowRight, MapPin, Phone } from "lucide-react";
import { ASSETS } from "@/lib/assets";
import { BRAND } from "@/lib/brand";
import { getMenu, getDeals, getApprovedReviews, getBranches, getPublicSiteSettings } from "@/lib/api/menu.functions";
import { MenuCard } from "@/components/menu-card";
import { StarRating } from "@/components/star-rating";
import { formatPrice } from "@/lib/format";
import { imageForDeal } from "@/lib/assets";

const featuredQO = queryOptions({ queryKey: ["menu", "featured"], queryFn: () => getMenu() });
const dealsQO = queryOptions({ queryKey: ["deals"], queryFn: () => getDeals() });
const reviewsQO = queryOptions({ queryKey: ["reviews"], queryFn: () => getApprovedReviews() });
const branchesQO = queryOptions({ queryKey: ["branches"], queryFn: () => getBranches() });
const settingsQO = queryOptions({ queryKey: ["site_settings_public"], queryFn: () => getPublicSiteSettings() });

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pizza Run — Fresh, Delicious & Economical Pizza in Karachi" },
      { name: "description", content: "Order Sriracha Fire, Creamy Tikka and more. Wood-fired pizzas, burgers and fries delivered fast from Pizza Run Buffer Zone, Karachi." },
      { property: "og:title", content: "Pizza Run — Karachi's premium pizza, delivered fast" },
      { property: "og:description", content: "Fresh, delicious & economical pizza. Order online now." },
    ],
  }),
  loader: ({ context }) => {
    context.queryClient.ensureQueryData(featuredQO);
    context.queryClient.ensureQueryData(dealsQO);
    context.queryClient.ensureQueryData(reviewsQO);
    context.queryClient.ensureQueryData(branchesQO);
    context.queryClient.ensureQueryData(settingsQO);
  },
  component: HomePage,
});

function HomePage() {
  const { data: settings } = useSuspenseQuery(settingsQO);
  return (
    <div>
      <Hero settings={settings} />
      <Suspense fallback={<SectionFallback />}>
        <FeaturedPizzas />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <PopularDeals />
      </Suspense>
      <WhyChoose />
      <Suspense fallback={<SectionFallback />}>
        <Reviews />
      </Suspense>
      <Suspense fallback={<SectionFallback />}>
        <Branches />
      </Suspense>
      <ContactCta />
    </div>
  );
}

function SectionFallback() {
  return <div className="mx-auto h-72 max-w-7xl animate-pulse rounded-3xl bg-muted/50" />;
}

function Hero({ settings }: { settings: Record<string, unknown> }) {
  const heroTitle = (settings?.hero_title as string) || "Hot. Fast.\nPizza Run.";
  const heroSubtitle = (settings?.hero_subtitle as string) || `${BRAND.tagline}. Wood-fired in minutes, delivered to your door piping hot.`;
  const titleLines = heroTitle.split("\n");
  return (
    <section className="relative overflow-hidden bg-brand-charcoal text-white">
      <img
        src={ASSETS.hero}
        alt=""
        className="absolute inset-0 h-full w-full object-cover opacity-50"
        fetchPriority="high"
      />
      <div className="absolute inset-0 bg-gradient-to-br from-black/80 via-black/40 to-primary/40" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-16 sm:px-6 sm:py-24 md:grid-cols-2 md:py-32">
        <div className="space-y-6">
          <span className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1.5 text-xs font-semibold backdrop-blur">
            <Flame className="h-3.5 w-3.5 text-accent" />
            Karachi's #1 economical premium pizza
          </span>
          <h1 className="font-display text-4xl font-extrabold leading-[1.05] tracking-tight sm:text-6xl md:text-7xl">
            {titleLines.length > 1 ? (
              <>
                {titleLines[0]}
                <br />
                <span className="text-gradient-fire">{titleLines[1]}</span>
              </>
            ) : (
              <span className="text-gradient-fire">{heroTitle}</span>
            )}
          </h1>
          <p className="max-w-xl text-base text-white/80 sm:text-lg">
            {heroSubtitle}
          </p>
          <div className="flex flex-wrap items-center gap-3">
            <Link
              to="/menu"
              className="inline-flex items-center gap-2 rounded-full gradient-fire px-6 py-3.5 text-sm font-bold text-white shadow-fire transition-transform hover:scale-105"
            >
              Order Now <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/deals"
              className="inline-flex items-center gap-2 rounded-full border border-white/30 bg-white/10 px-6 py-3.5 text-sm font-bold text-white backdrop-blur hover:bg-white/15"
            >
              See Today's Deals
            </Link>
          </div>
          <div className="flex flex-wrap items-center gap-5 pt-4 text-xs text-white/70">
            <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4 text-accent" /> 30–45 min delivery</span>
            <span className="inline-flex items-center gap-1.5"><Truck className="h-4 w-4 text-accent" /> Buffer Zone, Karachi</span>
            <span className="inline-flex items-center gap-1.5"><ShieldCheck className="h-4 w-4 text-accent" /> Premium ingredients</span>
          </div>
        </div>
      </div>
    </section>
  );
}

function FeaturedPizzas() {
  const { data } = useSuspenseQuery(featuredQO);
  const featured = data.filter((d) => d.featured).slice(0, 6);
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeading
        eyebrow="From the oven"
        title="Featured pizzas"
        subtitle="Bestsellers loved across Karachi."
        cta={<Link to="/menu" className="text-sm font-semibold text-primary hover:underline">View full menu →</Link>}
      />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {featured.map((p) => (
          <MenuCard key={p.id} item={p} />
        ))}
      </div>
    </section>
  );
}

function PopularDeals() {
  const { data } = useSuspenseQuery(dealsQO);
  return (
    <section className="bg-brand-charcoal text-white">
      <div className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
        <SectionHeading
          dark
          eyebrow="Save more"
          title="Popular deals"
          subtitle="Hand-picked combos that feed everyone."
          cta={<Link to="/deals" className="text-sm font-semibold text-accent hover:underline">All deals →</Link>}
        />
        <div className="mt-10 grid gap-5 md:grid-cols-2">
          {data.slice(0, 4).map((d) => (
            <div key={d.id} className="group relative overflow-hidden rounded-3xl border border-white/10 bg-white/5">
              <div className="grid sm:grid-cols-2">
                <div className="aspect-[5/4] overflow-hidden sm:aspect-auto">
                  <img src={imageForDeal(d.title)} alt={d.title} loading="lazy" className="h-full w-full object-cover transition-transform group-hover:scale-105" />
                </div>
                <div className="flex flex-col justify-between gap-3 p-5">
                  <div>
                    <h3 className="font-display text-xl font-bold">{d.title}</h3>
                    <p className="mt-1 text-sm text-white/70">{d.description}</p>
                  </div>
                  <div className="flex items-center justify-between">
                    <div className="flex items-baseline gap-2">
                      <span className="font-display text-2xl font-extrabold text-accent">{formatPrice(d.price)}</span>
                      {d.original_price && <span className="text-sm text-white/50 line-through">{formatPrice(d.original_price)}</span>}
                    </div>
                    <Link to="/deals" className="rounded-full bg-white px-4 py-2 text-xs font-bold text-brand-charcoal hover:bg-white/90">Grab it</Link>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function WhyChoose() {
  const items = [
    { icon: Flame, title: "Wood-fired flavor", body: "Charred crust and bubbling cheese, the way pizza was meant to be." },
    { icon: Truck, title: "Fast delivery", body: "30–45 minutes from our Buffer Zone kitchen." },
    { icon: ShieldCheck, title: "Quality you can taste", body: "Real mozzarella, fresh dough, premium meats — never frozen." },
    { icon: Clock, title: "Open late", body: "Hot pizza when you want it most. Order until late at night." },
  ];
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeading
        eyebrow="Why Pizza Run"
        title="Premium quality. Economical prices."
      />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {items.map((it) => (
          <div key={it.title} className="rounded-3xl border border-border bg-card p-6 hover-lift">
            <div className="grid h-12 w-12 place-items-center rounded-2xl gradient-fire text-white">
              <it.icon className="h-5 w-5" />
            </div>
            <h3 className="mt-4 font-display text-lg font-bold">{it.title}</h3>
            <p className="mt-2 text-sm text-muted-foreground">{it.body}</p>
          </div>
        ))}
      </div>
    </section>
  );
}

function Reviews() {
  const { data } = useSuspenseQuery(reviewsQO);
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeading
        eyebrow="Reviews"
        title="Loved by Karachi"
        cta={<Link to="/reviews" className="text-sm font-semibold text-primary hover:underline">Read all →</Link>}
      />
      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {data.slice(0, 6).map((r) => (
          <figure key={r.id} className="flex flex-col gap-3 rounded-3xl border border-border bg-card p-6">
            <StarRating rating={r.rating} />
            <blockquote className="text-sm leading-relaxed text-foreground/90">"{r.body}"</blockquote>
            <figcaption className="mt-auto pt-3 text-xs font-semibold uppercase tracking-wide text-muted-foreground">— {r.customer_name}</figcaption>
          </figure>
        ))}
      </div>
    </section>
  );
}

function Branches() {
  const { data } = useSuspenseQuery(branchesQO);
  const b = data[0];
  if (!b) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 sm:py-24">
      <SectionHeading
        eyebrow="Find us"
        title="Visit our Buffer Zone branch"
        cta={<Link to="/about" className="text-sm font-semibold text-primary hover:underline">About us →</Link>}
      />
      <div className="mt-10">
        <div className="rounded-3xl border border-border bg-card p-6">
          <h3 className="font-display text-xl font-bold">{b.name}</h3>
          <p className="mt-2 flex items-start gap-2 text-sm text-muted-foreground">
            <MapPin className="mt-0.5 h-4 w-4 shrink-0 text-primary" />
            {b.address}
          </p>
          <a href={`tel:${b.phone}`} className="mt-3 inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline">
            <Phone className="h-4 w-4" />
            {b.phone}
          </a>
        </div>
      </div>
    </section>
  );
}

function ContactCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-24 sm:px-6">
      <div className="relative overflow-hidden rounded-3xl gradient-fire p-8 text-white sm:p-14">
        <div className="relative z-10 grid items-center gap-6 md:grid-cols-[1fr_auto]">
          <div>
            <h2 className="font-display text-3xl font-extrabold sm:text-4xl">Hungry? We're one call away.</h2>
            <p className="mt-2 max-w-xl text-white/90">Call our hotline or order online — your pizza is ready before the cravings settle.</p>
          </div>
          <div className="flex flex-wrap items-center gap-3">
            <a href={`tel:${BRAND.primaryPhone}`} className="rounded-full bg-white px-5 py-3 text-sm font-bold text-primary hover:bg-white/90">Call {BRAND.primaryPhone}</a>
            <Link to="/menu" className="rounded-full border border-white/40 bg-white/10 px-5 py-3 text-sm font-bold backdrop-blur hover:bg-white/20">Order online</Link>
          </div>
        </div>
      </div>
    </section>
  );
}

function SectionHeading({ eyebrow, title, subtitle, cta, dark }: { eyebrow: string; title: string; subtitle?: string; cta?: React.ReactNode; dark?: boolean }) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <p className={`text-xs font-bold uppercase tracking-[0.18em] ${dark ? "text-accent" : "text-primary"}`}>{eyebrow}</p>
        <h2 className="mt-2 font-display text-3xl font-extrabold sm:text-4xl">{title}</h2>
        {subtitle && <p className={`mt-1 text-sm ${dark ? "text-white/70" : "text-muted-foreground"}`}>{subtitle}</p>}
      </div>
      {cta}
    </div>
  );
}

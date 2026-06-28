import { Link } from "@tanstack/react-router";
import { Plus, Star } from "lucide-react";
import { formatPrice } from "@/lib/format";
import { imageForSlug } from "@/lib/assets";
import { addToCartWithToast } from "@/components/add-to-cart-toast";

export type MenuCardItem = {
  id: string;
  slug: string;
  name: string;
  description: string | null;
  base_price: number | string;
  sale_price: number | string | null;
  featured?: boolean;
};

export function MenuCard({ item }: { item: MenuCardItem }) {
  const base = Number(item.base_price);
  const sale = item.sale_price != null ? Number(item.sale_price) : null;
  const price = sale ?? base;
  const onSale = sale != null && sale < base;
  const isPizza = ["sriracha-fire","creamy-tikka","classic-pepperoni","bbq-chicken","four-cheese","veggie-supreme","beef-fajita","margherita"].includes(item.slug);

  function quickAdd(e: React.MouseEvent) {
    e.preventDefault();
    e.stopPropagation();
    addToCartWithToast({
      menuItemId: item.id,
      slug: item.slug,
      name: item.name,
      unitPrice: price,
      qty: 1,
      image: imageForSlug(item.slug),
    });
  }

  return (
    <Link
      to="/menu/$slug"
      params={{ slug: item.slug }}
      className="group relative flex flex-col overflow-hidden rounded-3xl border border-border bg-card hover-lift"
    >
      <div className="relative aspect-[5/4] overflow-hidden bg-muted">
        <img
          src={imageForSlug(item.slug)}
          alt={item.name}
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-500 group-hover:scale-105"
        />
        {item.featured && (
          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full bg-accent px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-accent-foreground shadow">
            <Star className="h-3 w-3 fill-current" /> Bestseller
          </span>
        )}
        {onSale && (
          <span className="absolute right-3 top-3 rounded-full bg-primary px-2.5 py-1 text-[10px] font-extrabold uppercase tracking-wide text-primary-foreground shadow">
            Sale
          </span>
        )}
      </div>
      <div className="flex flex-1 flex-col gap-2 p-4">
        <h3 className="font-display text-lg font-bold leading-tight">{item.name}</h3>
        {item.description && (
          <p className="line-clamp-2 text-sm text-muted-foreground">{item.description}</p>
        )}
        <div className="mt-auto flex items-center justify-between pt-3">
          <div className="flex items-baseline gap-2">
            <span className="font-display text-lg font-extrabold text-primary">{formatPrice(price)}</span>
            {onSale && <span className="text-xs text-muted-foreground line-through">{formatPrice(base)}</span>}
          </div>
          <button
            type="button"
            onClick={quickAdd}
            aria-label={`Add ${item.name} to cart`}
            className="grid h-10 w-10 shrink-0 place-items-center rounded-full gradient-fire text-white shadow-fire transition-transform hover:scale-110"
          >
            <Plus className="h-5 w-5" />
          </button>
        </div>
        {isPizza && (
          <p className="text-[10px] uppercase tracking-wide text-muted-foreground">Tap card to customize size & crust</p>
        )}
      </div>
    </Link>
  );
}

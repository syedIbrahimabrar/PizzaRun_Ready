import { Link } from "@tanstack/react-router";
import { Facebook, Instagram, Mail, MapPin, Phone } from "lucide-react";
import { ASSETS } from "@/lib/assets";
import { BRAND } from "@/lib/brand";

export function SiteFooter() {
  return (
    <footer className="mt-24 border-t border-border bg-brand-charcoal text-white">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 sm:px-6 md:grid-cols-4">
        <div className="space-y-4">
          <div className="flex items-center gap-2">
            <img src={ASSETS.logo} alt="Pizza Run" className="h-12 w-12 object-contain" />
            <span className="font-display text-2xl font-extrabold">
              <span className="text-primary">PIZZA</span>
              <span className="text-accent"> RUN</span>
            </span>
          </div>
          <p className="text-sm text-white/70">{BRAND.tagline}</p>
          <div className="flex gap-3">
            <a aria-label="Facebook" href={BRAND.facebookUrl} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Facebook className="h-4 w-4" /></a>
            <a aria-label="Instagram" href={BRAND.instagramUrl} target="_blank" rel="noreferrer" className="grid h-9 w-9 place-items-center rounded-full bg-white/10 hover:bg-white/20"><Instagram className="h-4 w-4" /></a>
          </div>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold">Explore</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/70">
            <li><Link to="/menu" className="hover:text-white">Menu</Link></li>
            <li><Link to="/deals" className="hover:text-white">Deals</Link></li>
            
            <li><Link to="/about" className="hover:text-white">About</Link></li>
            <li><Link to="/reviews" className="hover:text-white">Reviews</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold">Order</h3>
          <ul className="mt-4 space-y-2 text-sm text-white/70">
            <li><Link to="/cart" className="hover:text-white">Cart</Link></li>
            <li><Link to="/checkout" className="hover:text-white">Checkout</Link></li>
            <li><Link to="/track" className="hover:text-white">Track Order</Link></li>
            <li><Link to="/contact" className="hover:text-white">Contact</Link></li>
          </ul>
        </div>

        <div>
          <h3 className="font-display text-lg font-bold">Contact</h3>
          <ul className="mt-4 space-y-3 text-sm text-white/70">
            <li className="flex items-start gap-2">
              <Phone className="mt-0.5 h-4 w-4 text-accent" />
              <a href={`tel:${BRAND.primaryPhone}`} className="hover:text-white">{BRAND.primaryPhone}</a>
            </li>
            <li className="flex items-start gap-2">
              <Mail className="mt-0.5 h-4 w-4 text-accent" />
              <a href={`mailto:${BRAND.email}`} className="hover:text-white break-all">{BRAND.email}</a>
            </li>
            <li className="flex items-start gap-2">
              <MapPin className="mt-0.5 h-4 w-4 text-accent" />
              <span>Buffer Zone, North Nazimabad, Karachi</span>
            </li>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-3 px-4 py-6 text-xs text-white/60 sm:flex-row sm:px-6">
          <p>© {new Date().getFullYear()} Pizza Run. All rights reserved.</p>
          <p>Crafted with 🔥 in Karachi.</p>
        </div>
      </div>
    </footer>
  );
}

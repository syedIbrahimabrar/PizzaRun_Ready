import { Link } from "@tanstack/react-router";
import { toast } from "sonner";
import { CheckCircle2, ShoppingBag } from "lucide-react";
import { useCart, type CartItem } from "@/store/cart";

export function addToCartWithToast(item: Omit<CartItem, "id">) {
  useCart.getState().add(item);
  toast.custom(
    (id) => (
      <div className="pointer-events-auto flex w-[92vw] max-w-md items-center gap-3 rounded-2xl border border-white/15 bg-brand-charcoal/90 p-3 pr-2 text-white shadow-2xl backdrop-blur-xl">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl gradient-fire">
          <CheckCircle2 className="h-5 w-5 text-white" />
        </div>
        <div className="min-w-0 flex-1">
          <p className="truncate text-sm font-semibold">Item added to cart</p>
          <p className="truncate text-xs text-white/70">{item.name}</p>
        </div>
        <Link
          to="/cart"
          onClick={() => toast.dismiss(id)}
          className="flex shrink-0 items-center gap-1.5 rounded-xl bg-white px-3 py-2 text-xs font-bold text-brand-charcoal hover:bg-white/90"
        >
          <ShoppingBag className="h-3.5 w-3.5" />
          View Cart
        </Link>
      </div>
    ),
    { duration: 3000, position: "bottom-center" },
  );
}

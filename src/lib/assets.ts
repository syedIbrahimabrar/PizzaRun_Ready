import heroPizza from "@/assets/hero-pizza.jpg";
import logo from "@/assets/logo.png";
import pizzaSriracha from "@/assets/pizza-sriracha-fire.jpg";
import pizzaCreamyTikka from "@/assets/pizza-creamy-tikka.jpg";
import pizzaPepperoni from "@/assets/pizza-pepperoni.jpg";
import pizzaBbq from "@/assets/pizza-bbq-chicken.jpg";
import pizzaFourCheese from "@/assets/pizza-four-cheese.jpg";
import pizzaVeggie from "@/assets/pizza-veggie.jpg";
import burgerZinger from "@/assets/burger-zinger.jpg";
import burgerBeef from "@/assets/burger-beef.jpg";
import friesLoaded from "@/assets/fries-loaded.jpg";
import pastaAlfredo from "@/assets/pasta-alfredo.jpg";
import dessertLava from "@/assets/dessert-lava.jpg";
import dealFamilyFeast from "@/assets/deal-family-feast.jpg";

export const ASSETS = {
  hero: heroPizza,
  logo,
};

// Map menu_item.slug → image
const SLUG_IMAGE: Record<string, string> = {
  "sriracha-fire": pizzaSriracha,
  "creamy-tikka": pizzaCreamyTikka,
  "classic-pepperoni": pizzaPepperoni,
  "bbq-chicken": pizzaBbq,
  "four-cheese": pizzaFourCheese,
  "veggie-supreme": pizzaVeggie,
  "beef-fajita": pizzaBbq,
  "margherita": pizzaFourCheese,
  "zinger-burger": burgerZinger,
  "beef-cheese-burger": burgerBeef,
  "spicy-chicken-burger": burgerZinger,
  "classic-fries": friesLoaded,
  "loaded-cheese-fries": friesLoaded,
  "masala-fries": friesLoaded,
  "chicken-club": burgerZinger,
  "beef-melt": burgerBeef,
  "alfredo-chicken": pastaAlfredo,
  "arrabbiata": pastaAlfredo,
  "chocolate-lava": dessertLava,
  "cheesecake-slice": dessertLava,
};

export function imageForSlug(slug: string, fallback?: string): string {
  return SLUG_IMAGE[slug] ?? fallback ?? heroPizza;
}

const DEAL_IMAGES: Record<string, string> = {
  "Family Feast Deal": dealFamilyFeast,
  "Pizza Run Duo": pizzaPepperoni,
  "Solo Hunger Killer": burgerZinger,
  "Fire Lovers Box": pizzaSriracha,
};

export function imageForDeal(title: string): string {
  return DEAL_IMAGES[title] ?? dealFamilyFeast;
}

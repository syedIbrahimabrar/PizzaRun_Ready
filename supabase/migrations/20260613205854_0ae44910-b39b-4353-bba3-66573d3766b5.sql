
-- ============ ENUMS ============
CREATE TYPE public.app_role AS ENUM ('admin','customer');
CREATE TYPE public.order_status AS ENUM ('pending','confirmed','preparing','out_for_delivery','delivered','cancelled');
CREATE TYPE public.order_type AS ENUM ('delivery','pickup');
CREATE TYPE public.payment_method AS ENUM ('cod','bank_transfer');

-- ============ updated_at helper ============
CREATE OR REPLACE FUNCTION public.set_updated_at() RETURNS trigger LANGUAGE plpgsql SET search_path=public AS $$
BEGIN NEW.updated_at = now(); RETURN NEW; END $$;

-- ============ user_roles + has_role ============
CREATE TABLE public.user_roles (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE(user_id, role)
);
GRANT SELECT ON public.user_roles TO authenticated;
GRANT ALL ON public.user_roles TO service_role;
ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own roles" ON public.user_roles FOR SELECT TO authenticated USING (auth.uid()=user_id);

CREATE OR REPLACE FUNCTION public.has_role(_user_id uuid, _role public.app_role)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path=public AS $$
  SELECT EXISTS(SELECT 1 FROM public.user_roles WHERE user_id=_user_id AND role=_role)
$$;

-- ============ profiles ============
CREATE TABLE public.profiles (
  id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text,
  phone text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.profiles TO authenticated;
GRANT ALL ON public.profiles TO service_role;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own profile" ON public.profiles FOR ALL TO authenticated USING (auth.uid()=id) WITH CHECK (auth.uid()=id);
CREATE TRIGGER profiles_updated_at BEFORE UPDATE ON public.profiles FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

CREATE OR REPLACE FUNCTION public.handle_new_user() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=public AS $$
BEGIN
  INSERT INTO public.profiles(id, full_name, phone)
  VALUES (NEW.id, NEW.raw_user_meta_data->>'full_name', NEW.raw_user_meta_data->>'phone')
  ON CONFLICT (id) DO NOTHING;
  INSERT INTO public.user_roles(user_id, role) VALUES (NEW.id, 'customer') ON CONFLICT DO NOTHING;
  RETURN NEW;
END $$;
CREATE TRIGGER on_auth_user_created AFTER INSERT ON auth.users FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============ categories ============
CREATE TABLE public.categories (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.categories TO anon, authenticated;
GRANT ALL ON public.categories TO service_role;
ALTER TABLE public.categories ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read categories" ON public.categories FOR SELECT USING (active = true);
CREATE POLICY "Admins manage categories" ON public.categories FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ menu_items ============
CREATE TABLE public.menu_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  category_id uuid REFERENCES public.categories(id) ON DELETE SET NULL,
  slug text UNIQUE NOT NULL,
  name text NOT NULL,
  description text,
  image_url text,
  base_price numeric(10,2) NOT NULL,
  sale_price numeric(10,2),
  available boolean NOT NULL DEFAULT true,
  featured boolean NOT NULL DEFAULT false,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.menu_items TO anon, authenticated;
GRANT ALL ON public.menu_items TO service_role;
ALTER TABLE public.menu_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read available items" ON public.menu_items FOR SELECT USING (available = true);
CREATE POLICY "Admins manage menu" ON public.menu_items FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER menu_items_updated_at BEFORE UPDATE ON public.menu_items FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ pizza_sizes / crust_types / toppings ============
CREATE TABLE public.pizza_sizes (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price_delta numeric(10,2) NOT NULL DEFAULT 0,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.pizza_sizes TO anon, authenticated;
GRANT ALL ON public.pizza_sizes TO service_role;
ALTER TABLE public.pizza_sizes ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read sizes" ON public.pizza_sizes FOR SELECT USING (active=true);
CREATE POLICY "Admins manage sizes" ON public.pizza_sizes FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.crust_types (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price_delta numeric(10,2) NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.crust_types TO anon, authenticated;
GRANT ALL ON public.crust_types TO service_role;
ALTER TABLE public.crust_types ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read crusts" ON public.crust_types FOR SELECT USING (active=true);
CREATE POLICY "Admins manage crusts" ON public.crust_types FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

CREATE TABLE public.toppings (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  price numeric(10,2) NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true
);
GRANT SELECT ON public.toppings TO anon, authenticated;
GRANT ALL ON public.toppings TO service_role;
ALTER TABLE public.toppings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read toppings" ON public.toppings FOR SELECT USING (active=true);
CREATE POLICY "Admins manage toppings" ON public.toppings FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ deals ============
CREATE TABLE public.deals (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  description text,
  image_url text,
  price numeric(10,2) NOT NULL,
  original_price numeric(10,2),
  starts_at timestamptz,
  ends_at timestamptz,
  active boolean NOT NULL DEFAULT true,
  sort_order int NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.deals TO anon, authenticated;
GRANT ALL ON public.deals TO service_role;
ALTER TABLE public.deals ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read active deals" ON public.deals FOR SELECT USING (active=true);
CREATE POLICY "Admins manage deals" ON public.deals FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ branches ============
CREATE TABLE public.branches (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  name text NOT NULL,
  address text NOT NULL,
  phone text NOT NULL,
  map_embed_url text,
  sort_order int NOT NULL DEFAULT 0,
  active boolean NOT NULL DEFAULT true,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.branches TO anon, authenticated;
GRANT ALL ON public.branches TO service_role;
ALTER TABLE public.branches ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read branches" ON public.branches FOR SELECT USING (active=true);
CREATE POLICY "Admins manage branches" ON public.branches FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ reviews ============
CREATE TABLE public.reviews (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  customer_name text NOT NULL,
  rating int NOT NULL CHECK (rating BETWEEN 1 AND 5),
  body text NOT NULL,
  approved boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT ON public.reviews TO anon, authenticated;
GRANT INSERT ON public.reviews TO authenticated;
GRANT ALL ON public.reviews TO service_role;
ALTER TABLE public.reviews ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Public read approved reviews" ON public.reviews FOR SELECT USING (approved=true);
CREATE POLICY "Users submit reviews" ON public.reviews FOR INSERT TO authenticated WITH CHECK (auth.uid()=user_id);
CREATE POLICY "Admins manage reviews" ON public.reviews FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ addresses ============
CREATE TABLE public.addresses (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  label text,
  address text NOT NULL,
  area text,
  landmark text,
  is_default boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.addresses TO authenticated;
GRANT ALL ON public.addresses TO service_role;
ALTER TABLE public.addresses ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users manage own addresses" ON public.addresses FOR ALL TO authenticated USING (auth.uid()=user_id) WITH CHECK (auth.uid()=user_id);

-- ============ orders ============
CREATE TABLE public.orders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_number text UNIQUE NOT NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  status public.order_status NOT NULL DEFAULT 'pending',
  type public.order_type NOT NULL DEFAULT 'delivery',
  payment_method public.payment_method NOT NULL DEFAULT 'cod',
  subtotal numeric(10,2) NOT NULL,
  delivery_fee numeric(10,2) NOT NULL DEFAULT 0,
  total numeric(10,2) NOT NULL,
  customer_name text NOT NULL,
  phone text NOT NULL,
  address text,
  area text,
  landmark text,
  notes text,
  branch_id uuid REFERENCES public.branches(id),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);
GRANT SELECT, INSERT, UPDATE ON public.orders TO authenticated;
GRANT ALL ON public.orders TO service_role;
ALTER TABLE public.orders ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own orders" ON public.orders FOR SELECT TO authenticated USING (auth.uid()=user_id);
CREATE POLICY "Admins manage orders" ON public.orders FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));
CREATE TRIGGER orders_updated_at BEFORE UPDATE ON public.orders FOR EACH ROW EXECUTE FUNCTION public.set_updated_at();

-- ============ order_items ============
CREATE TABLE public.order_items (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  order_id uuid NOT NULL REFERENCES public.orders(id) ON DELETE CASCADE,
  menu_item_id uuid REFERENCES public.menu_items(id) ON DELETE SET NULL,
  name_snapshot text NOT NULL,
  size text,
  crust text,
  toppings jsonb DEFAULT '[]'::jsonb,
  qty int NOT NULL,
  unit_price numeric(10,2) NOT NULL,
  line_total numeric(10,2) NOT NULL
);
GRANT SELECT ON public.order_items TO authenticated;
GRANT ALL ON public.order_items TO service_role;
ALTER TABLE public.order_items ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Users see own order items" ON public.order_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM public.orders o WHERE o.id = order_items.order_id AND o.user_id = auth.uid())
);
CREATE POLICY "Admins manage order items" ON public.order_items FOR ALL TO authenticated USING (public.has_role(auth.uid(),'admin')) WITH CHECK (public.has_role(auth.uid(),'admin'));

-- ============ SEED DATA ============

-- branches
INSERT INTO public.branches (name, address, phone, map_embed_url, sort_order) VALUES
('Main Branch — Buffer Zone','Office Of The Deputy Commissioner Central R 33 15A/1 Buffer Zone, Sector 15 A-1 North Nazimabad Town, Karachi, Pakistan','0319-1490599','https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d14469.58590665139!2d67.0534232392671!3d24.95262190079836!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3eb3413f96fe8aab%3A0xfa82434223d3ea33!2sPizza%20Run%20Fast-food!5e0!3m2!1sen!2s!4v1781382139130!5m2!1sen!2s',1),
('Surjaani Branch','223R+WF5, Surjaani Rd, E Saima Arabian Villas Gadap Town, Karachi, Pakistan','0312-0249060','https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d948.5416393433125!2d67.04009720990494!3d25.004902094644315!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x3eb34100135101a3%3A0x48fb692c8bd2afc8!2sPizza%20Run!5e0!3m2!1sen!2s!4v1781382061099!5m2!1sen!2s',2);

-- reviews (provided)
INSERT INTO public.reviews (customer_name, rating, body, approved) VALUES
('Muhammad Haseeb',5,'It''s pretty delicious, fresh and economical.',true),
('Waqas Siddiqui',5,'Very well quality of food in economical rates, the ingredients were of good quality.',true),
('Yasir R',4,'Perfectly cooked, tasted delicious.',true),
('Sameer Usmani',5,'Pizza Run is one of the best pizza brands in Buffer Zone and nearby areas. Good quality cheese, economical pricing, and excellent taste. Siracha and Creamy Tikka are highly recommended.',true),
('Nabeel Abbas',5,'Good place to eat pizza and fast food. Very good quality pizza at reasonable rates. Sirarcha Fire flavor is a must try.',true);

-- categories
INSERT INTO public.categories (slug, name, sort_order) VALUES
('pizzas','Pizzas',1),
('burgers','Burgers',2),
('fries','Fries',3),
('sandwiches','Sandwiches',4),
('pasta','Pasta',5),
('drinks','Drinks',6),
('desserts','Desserts',7);

-- pizza sizes
INSERT INTO public.pizza_sizes (name, price_delta, sort_order) VALUES
('Small (7")',0,1),
('Medium (10")',400,2),
('Large (13")',800,3),
('Party (16")',1400,4);

-- crusts
INSERT INTO public.crust_types (name, price_delta) VALUES
('Classic Hand-Tossed',0),
('Thin Crust',0),
('Stuffed Crust',250),
('Cheese Burst',300);

-- toppings
INSERT INTO public.toppings (name, price) VALUES
('Extra Cheese',150),('Pepperoni',180),('Chicken Tikka',180),('Beef',200),
('Olives',100),('Jalapeños',100),('Mushrooms',120),('Onions',80),('Capsicum',80),('Sriracha Drizzle',100);

-- menu items
INSERT INTO public.menu_items (category_id, slug, name, description, base_price, sale_price, featured, sort_order) VALUES
((SELECT id FROM public.categories WHERE slug='pizzas'),'sriracha-fire','Sriracha Fire Pizza','Spicy sriracha-glazed chicken, jalapeños, mozzarella, and roasted peppers on a fire-baked crust.',850,750,true,1),
((SELECT id FROM public.categories WHERE slug='pizzas'),'creamy-tikka','Creamy Tikka Pizza','Tandoori-spiced chicken tikka in a creamy white sauce with mozzarella and fresh coriander.',900,799,true,2),
((SELECT id FROM public.categories WHERE slug='pizzas'),'classic-pepperoni','Classic Pepperoni','American-style pepperoni layered over rich tomato sauce and stretchy mozzarella.',850,null,true,3),
((SELECT id FROM public.categories WHERE slug='pizzas'),'bbq-chicken','BBQ Chicken Pizza','Smoky BBQ chicken, red onions, capsicum and double mozzarella.',900,null,true,4),
((SELECT id FROM public.categories WHERE slug='pizzas'),'veggie-supreme','Veggie Supreme','Mushrooms, olives, onions, capsicum, jalapeños and sweet corn.',750,650,false,5),
((SELECT id FROM public.categories WHERE slug='pizzas'),'four-cheese','Four Cheese','Mozzarella, cheddar, parmesan and feta on a buttery crust.',950,null,true,6),
((SELECT id FROM public.categories WHERE slug='pizzas'),'beef-fajita','Beef Fajita','Marinated beef strips, peppers, onions and fajita seasoning.',950,850,false,7),
((SELECT id FROM public.categories WHERE slug='pizzas'),'margherita','Margherita','Tomato, fresh mozzarella, basil. Simple, perfect.',650,null,false,8),
((SELECT id FROM public.categories WHERE slug='burgers'),'zinger-burger','Zinger Burger','Crispy fried chicken fillet, lettuce, mayo and pickles in a brioche bun.',450,399,true,1),
((SELECT id FROM public.categories WHERE slug='burgers'),'beef-cheese-burger','Beef Cheese Burger','Flame-grilled beef patty, melted cheddar, caramelized onion and special sauce.',550,null,true,2),
((SELECT id FROM public.categories WHERE slug='burgers'),'spicy-chicken-burger','Spicy Chicken Burger','Hand-breaded spicy chicken, jalapeños and chipotle mayo.',500,null,false,3),
((SELECT id FROM public.categories WHERE slug='fries'),'classic-fries','Classic Fries','Golden, salted, crispy outside, fluffy inside.',200,null,false,1),
((SELECT id FROM public.categories WHERE slug='fries'),'loaded-cheese-fries','Loaded Cheese Fries','Crispy fries smothered in cheese sauce, jalapeños and crispy chicken.',450,399,true,2),
((SELECT id FROM public.categories WHERE slug='fries'),'masala-fries','Masala Fries','Tossed in our house chaat masala blend.',250,null,false,3),
((SELECT id FROM public.categories WHERE slug='sandwiches'),'chicken-club','Chicken Club Sandwich','Triple-decker grilled chicken, lettuce, tomato, cheese and mayo.',450,null,false,1),
((SELECT id FROM public.categories WHERE slug='sandwiches'),'beef-melt','Beef Melt Sandwich','Slow-cooked beef with melted cheese on toasted ciabatta.',500,null,false,2),
((SELECT id FROM public.categories WHERE slug='pasta'),'alfredo-chicken','Chicken Alfredo','Creamy parmesan alfredo with grilled chicken and herbs.',650,599,true,1),
((SELECT id FROM public.categories WHERE slug='pasta'),'arrabbiata','Spicy Arrabbiata','Penne in a fiery tomato-chili sauce with garlic and basil.',550,null,false,2),
((SELECT id FROM public.categories WHERE slug='drinks'),'coke-regular','Coca-Cola (Regular)','Chilled 345ml can.',120,null,false,1),
((SELECT id FROM public.categories WHERE slug='drinks'),'coke-1-5l','Coca-Cola (1.5L)','Family bottle.',280,null,false,2),
((SELECT id FROM public.categories WHERE slug='drinks'),'mineral-water','Mineral Water','500ml bottle.',80,null,false,3),
((SELECT id FROM public.categories WHERE slug='desserts'),'chocolate-lava','Chocolate Lava Cake','Warm chocolate cake with a gooey molten centre.',350,299,true,1),
((SELECT id FROM public.categories WHERE slug='desserts'),'cheesecake-slice','New York Cheesecake','Classic baked cheesecake with a graham crust.',400,null,false,2);

-- deals
INSERT INTO public.deals (title, description, price, original_price, active, sort_order) VALUES
('Family Feast Deal','1 Large Pizza + 4 Zinger Burgers + 1.5L Drink + Loaded Fries.',2499,3200,true,1),
('Pizza Run Duo','2 Medium Pizzas (any flavor) + 2 Regular Drinks.',1799,2400,true,2),
('Solo Hunger Killer','1 Small Pizza + Zinger Burger + Fries + Drink.',999,1300,true,3),
('Fire Lovers Box','Sriracha Fire Pizza (Large) + Spicy Chicken Burger + Masala Fries.',1599,2100,true,4);

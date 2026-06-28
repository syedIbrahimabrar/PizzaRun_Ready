ALTER TABLE public.orders ALTER COLUMN user_id DROP NOT NULL;

DROP POLICY IF EXISTS "Users can insert their own orders" ON public.orders;
DROP POLICY IF EXISTS "orders_insert_own" ON public.orders;
DROP POLICY IF EXISTS "orders_select_own" ON public.orders;
DROP POLICY IF EXISTS "Users can view their own orders" ON public.orders;
CREATE POLICY "Anyone can place an order" ON public.orders FOR INSERT TO anon, authenticated WITH CHECK (true);

DROP POLICY IF EXISTS "order_items_insert_own" ON public.order_items;
DROP POLICY IF EXISTS "order_items_select_own" ON public.order_items;
DROP POLICY IF EXISTS "Users can insert their own order items" ON public.order_items;
DROP POLICY IF EXISTS "Users can view their own order items" ON public.order_items;
CREATE POLICY "Anyone can insert order items" ON public.order_items FOR INSERT TO anon, authenticated WITH CHECK (true);

GRANT INSERT ON public.orders TO anon;
GRANT INSERT ON public.order_items TO anon;

CREATE INDEX IF NOT EXISTS orders_phone_idx ON public.orders(phone);
CREATE INDEX IF NOT EXISTS orders_created_idx ON public.orders(created_at DESC);

CREATE TABLE IF NOT EXISTS public.site_settings (
  id INT PRIMARY KEY DEFAULT 1,
  delivery_fee NUMERIC NOT NULL DEFAULT 100,
  business_hours TEXT NOT NULL DEFAULT '11:00 AM – 2:00 AM, daily',
  facebook_url TEXT,
  instagram_url TEXT,
  contact_email TEXT,
  contact_phone TEXT,
  hero_title TEXT,
  hero_subtitle TEXT,
  updated_at TIMESTAMPTZ NOT NULL DEFAULT now(),
  CONSTRAINT singleton CHECK (id = 1)
);
GRANT SELECT ON public.site_settings TO anon, authenticated;
GRANT ALL ON public.site_settings TO service_role;
ALTER TABLE public.site_settings ENABLE ROW LEVEL SECURITY;
CREATE POLICY "Anyone can read site settings" ON public.site_settings FOR SELECT TO anon, authenticated USING (true);

INSERT INTO public.site_settings (id, delivery_fee, contact_email, contact_phone, facebook_url, instagram_url)
VALUES (1, 100, 'pizzarunpk@gmail.com', '0319-1490599',
  'https://www.facebook.com/pizzarun.pk/',
  'https://www.instagram.com/pizzarun_fastfood?utm_source=ig_web_button_share_sheet&igsh=ZDNlZDc0MzIxNw==')
ON CONFLICT (id) DO NOTHING;

INSERT INTO public.branches (name, address, phone, map_embed_url, active, sort_order)
SELECT 'Main Branch — North Nazimabad',
  'Office Of The Deputy Commissioner Central R 33 15A/1 Buffer Zone, Sector 15 A-1 North Nazimabad Town, Karachi, Pakistan',
  '0319-1490599',
  'https://maps.google.com/?q=Buffer+Zone+Sector+15+A-1+North+Nazimabad+Karachi',
  true, 1
WHERE NOT EXISTS (SELECT 1 FROM public.branches);

INSERT INTO public.branches (name, address, phone, map_embed_url, active, sort_order)
SELECT 'Surjani Branch — Gadap Town',
  '223R+WF5, Surjaani Rd, E Saima Arabian Villas Gadap Town, Karachi, Pakistan',
  '0312-0249060',
  'https://maps.google.com/?q=Surjani+Road+Saima+Arabian+Villas+Gadap+Karachi',
  true, 2
WHERE (SELECT COUNT(*) FROM public.branches) < 2;
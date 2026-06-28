
-- 1. Branch slugs for routing & admin login mapping
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS slug text;
UPDATE public.branches SET slug = 'bufferzone' WHERE name ILIKE '%buffer%' AND slug IS NULL;
UPDATE public.branches SET slug = 'surjani' WHERE (name ILIKE '%surj%' OR name ILIKE '%sarj%') AND slug IS NULL;
UPDATE public.branches SET slug = 'branch-' || sort_order::text WHERE slug IS NULL;
ALTER TABLE public.branches ALTER COLUMN slug SET NOT NULL;
CREATE UNIQUE INDEX IF NOT EXISTS branches_slug_key ON public.branches(slug);

-- Per-branch contact overrides
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS whatsapp_number text;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS instagram_url text;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS facebook_url text;
ALTER TABLE public.branches ADD COLUMN IF NOT EXISTS email text;

-- 2. Branch ownership on menu_items & deals (NULL = available at all branches)
ALTER TABLE public.menu_items ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL;
ALTER TABLE public.deals ADD COLUMN IF NOT EXISTS branch_id uuid REFERENCES public.branches(id) ON DELETE SET NULL;
CREATE INDEX IF NOT EXISTS menu_items_branch_id_idx ON public.menu_items(branch_id);
CREATE INDEX IF NOT EXISTS deals_branch_id_idx ON public.deals(branch_id);

-- 3. Reviews: verified by order_number; auto-approved on insert
ALTER TABLE public.reviews ADD COLUMN IF NOT EXISTS order_number text;

-- Allow public guest reviews (validation happens server-side via service role)
DROP POLICY IF EXISTS "Anyone can read approved reviews" ON public.reviews;
DROP POLICY IF EXISTS "Approved reviews readable" ON public.reviews;
DROP POLICY IF EXISTS "Users can insert their reviews" ON public.reviews;
DROP POLICY IF EXISTS "Users insert own reviews" ON public.reviews;
CREATE POLICY "reviews_select_approved" ON public.reviews FOR SELECT TO anon, authenticated USING (approved = true);
GRANT SELECT ON public.reviews TO anon, authenticated;

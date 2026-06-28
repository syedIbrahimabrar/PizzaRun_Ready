## Goal
Pivot Pizza Run from a customer-auth storefront into:
1. A **public, auth-free customer site** (browse menu, add to cart, checkout as guest, COD only).
2. A **password-gated Admin Dashboard** at `/admin` with a premium lock screen.

---

## Part 1 — Remove customer authentication

Delete / strip these routes & UI:
- `src/routes/auth.tsx`, `src/routes/reset-password.tsx`
- `src/routes/_authenticated/account.tsx` and the entire `_authenticated` layout (move admin out of it)
- "Sign in / Account" links in `site-header.tsx`, `floating-actions.tsx`, footer
- `src/hooks/use-auth.tsx`
- `src/lib/api/profile.functions.ts`
- Account-related references in checkout

Checkout becomes **guest-only**: name, phone, address, branch, notes — no user_id required.

DB migration:
- Make `orders.user_id` nullable
- Update RLS on `orders` / `order_items` to allow public INSERT (guest orders) and admin SELECT/UPDATE
- Drop `profiles`, `addresses`, `user_roles` policies tied to customers (keep `user_roles` table for admin check fallback — but admin no longer uses Supabase auth)

---

## Part 2 — Admin Dashboard (separate app feel)

**Route structure** — move all admin routes from `_authenticated/admin.*` to top-level `admin.*`:
- `src/routes/admin.tsx` — gated layout (lock screen OR dashboard shell)
- `src/routes/admin.index.tsx` — Dashboard
- `src/routes/admin.orders.tsx` — Orders board
- `src/routes/admin.menu.tsx` — Menu management
- `src/routes/admin.deals.tsx` — Deals
- `src/routes/admin.reviews.tsx` — Reviews
- `src/routes/admin.branches.tsx` — **NEW** Branch management
- `src/routes/admin.settings.tsx` — **NEW** Restaurant info, delivery fee, hours, socials

The admin layout renders its **own** chrome (sidebar + topbar) and **suppresses** the customer SiteHeader/SiteFooter/FloatingActions — done by detecting `/admin*` in `__root.tsx`.

### Lock screen
- Fullscreen dark gradient + glassmorphism card, Pizza Run logo, password input, Framer Motion entrance
- Password: `password1290$$`
- Session: `sessionStorage` key `pr_admin_unlocked=1` (persists across refresh in the same tab; logout clears it)
- Rate limit: 5 attempts → 30s cooldown (client-side, tracked in memory + sessionStorage)
- Loading spinner on submit, shake + toast on wrong password

**Security note for the user:** A client-side password gate is by design **obfuscation, not real security** — anyone reading the JS bundle can see the password. The Supabase RLS still gates the actual data: admin write endpoints will use a **server-side shared secret** (`ADMIN_PASSWORD` env var) verified inside `createServerFn` handlers, so even if someone bypasses the UI, they can't mutate data without the secret. I'll wire both layers.

### Server-side admin auth
- Replace `assertAdmin` (currently uses Supabase user role) with `assertAdminPassword` middleware that reads an `x-admin-password` header from the request and compares to `process.env.ADMIN_PASSWORD`
- Client attaches header from sessionStorage via a small fetch wrapper / serverFn middleware
- Add `ADMIN_PASSWORD=password1290$$` as Supabase secret

---

## Part 3 — Payment: COD only
- `src/routes/checkout.tsx`: remove bank transfer UI, remove `BRAND.bankDetails`
- Hardcode `payment_method: 'cod'`; show a single read-only "Cash on Delivery" card
- Remove bank details from footer / contact / brand.ts

---

## Part 4 — Bug fixes & polish
- **Cart**: already persists via `zustand/persist`. Add `Math.max(1, qty)` guard, dedupe verified (already by line id). Add disabled state on +/- during empty.
- **Checkout**: zod validation (name, phone Pakistani format, address ≥10 chars), prevent double-submit with `isSubmitting` flag, success page redirect.
- **Mobile**: audit header (already uses hamburger), admin sidebar collapses to top tab strip on `<md`, tables in admin become card lists on `<sm`.
- **Empty states**: every admin page handles `data?.length === 0` with friendly empty state + retry on error.
- **Error boundaries**: each admin route gets `errorComponent` with retry.
- **Images**: add `loading="lazy"` to non-hero `<img>`.

---

## Part 5 — New admin features
- **Branches CRUD** seeded with the two provided addresses & phones, map URL editable
- **Settings**: edit delivery fee, business hours, social URLs, hero copy — stored in a new `site_settings` singleton table
- **Analytics**: simple revenue-by-day chart (recharts) on dashboard

---

## Technical notes
- Stack stays TanStack Start + Lovable Cloud (already in place — no Next.js swap)
- New dep: `framer-motion`, `recharts` (recharts may already be present via shadcn)
- One migration:
  - `ALTER orders.user_id DROP NOT NULL`
  - New RLS: `orders INSERT` allowed to `anon` + `authenticated`
  - New table `site_settings` (singleton row) with admin-only write via service role
  - New columns on `branches` (map_url already exists? — verify)
- One secret: `ADMIN_PASSWORD`

---

## Out of scope (confirm before I touch)
- I will **delete** existing customer auth tables data? → I'll **keep** `profiles` / `user_roles` tables (harmless) but remove all UI/code paths. Cheaper rollback.
- The existing admin user `umbrystorm@gmail.com` becomes irrelevant (no Supabase login anymore). Keeping the row is harmless.

---

## Deliverable order
1. Migration (orders nullable user_id, site_settings, RLS)
2. Add `ADMIN_PASSWORD` secret
3. Rip out customer auth files + header/footer links
4. Rebuild checkout (guest + COD only)
5. Build admin lock screen + new admin layout (move routes out of `_authenticated`)
6. Server-side admin password middleware + rewire admin server fns
7. New admin pages: branches, settings, analytics chart
8. Mobile/perf polish pass

Ready for me to start?
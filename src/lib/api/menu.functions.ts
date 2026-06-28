import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

const BranchSlugSchema = z.enum(["bufferzone"]).optional().nullable();

async function branchIdFromSlug(slug: string | null | undefined): Promise<string | null> {
  if (!slug) return null;
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("branches").select("id").eq("slug", slug).maybeSingle();
  return data?.id ?? null;
}

export const getCategories = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("categories")
    .select("id, slug, name, sort_order")
    .eq("active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
});

export const getMenu = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ branch: BranchSlugSchema }).optional().parse(d) ?? {})
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(data?.branch ?? null);
    let q = supabaseAdmin
      .from("menu_items")
      .select("id, category_id, slug, name, description, image_url, base_price, sale_price, featured, sort_order, available, branch_id")
      .eq("available", true)
      .order("sort_order");
    if (branchId) q = q.or(`branch_id.eq.${branchId},branch_id.is.null`);
    const { data: items, error } = await q;
    if (error) throw error;
    return items ?? [];
  });

export const getMenuItem = createServerFn({ method: "GET" })
  .inputValidator((d: { slug: string }) => z.object({ slug: z.string().min(1).max(120) }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: item, error } = await supabaseAdmin
      .from("menu_items")
      .select("id, category_id, slug, name, description, image_url, base_price, sale_price, featured, available")
      .eq("slug", data.slug)
      .eq("available", true)
      .maybeSingle();
    if (error) throw error;
    if (!item) return null;
    const { data: cat } = await supabaseAdmin
      .from("categories").select("slug, name").eq("id", item.category_id ?? "").maybeSingle();
    return { ...item, category: cat };
  });

export const getPizzaOptions = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const [sizesRes, crustsRes, toppingsRes] = await Promise.all([
    supabaseAdmin.from("pizza_sizes").select("id, name, price_delta, sort_order").eq("active", true).order("sort_order"),
    supabaseAdmin.from("crust_types").select("id, name, price_delta").eq("active", true),
    supabaseAdmin.from("toppings").select("id, name, price").eq("active", true),
  ]);
  return { sizes: sizesRes.data ?? [], crusts: crustsRes.data ?? [], toppings: toppingsRes.data ?? [] };
});

export const getDeals = createServerFn({ method: "GET" })
  .inputValidator((d: unknown) => z.object({ branch: BranchSlugSchema }).optional().parse(d) ?? {})
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(data?.branch ?? null);
    let q = supabaseAdmin.from("deals")
      .select("id, title, description, image_url, price, original_price, sort_order, branch_id")
      .eq("active", true)
      .order("sort_order");
    if (branchId) q = q.or(`branch_id.eq.${branchId},branch_id.is.null`);
    const { data: deals, error } = await q;
    if (error) throw error;
    return deals ?? [];
  });

export const getBranches = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("branches")
    .select("id, slug, name, address, phone, whatsapp_number, instagram_url, facebook_url, email, map_embed_url, sort_order")
    .eq("active", true)
    .order("sort_order");
  if (error) throw error;
  return data ?? [];
});

export const getPublicSiteSettings = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("site_settings").select("*").eq("id", 1).maybeSingle();
  return data ?? {};
});

export const getApprovedReviews = createServerFn({ method: "GET" }).handler(async () => {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data, error } = await supabaseAdmin
    .from("reviews")
    .select("id, customer_name, rating, body, created_at")
    .eq("approved", true)
    .order("created_at", { ascending: false });
  if (error) throw error;
  return data ?? [];
});

/* ---------- Public: submit a review (requires verified order) ---------- */
export const submitReview = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) =>
    z.object({
      orderNumber: z.string().trim().min(3).max(40),
      phone: z.string().trim().min(4).max(30),
      rating: z.number().int().min(1).max(5),
      body: z.string().trim().min(5).max(1000),
      customerName: z.string().trim().min(2).max(120).optional(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, order_number, phone, customer_name")
      .eq("order_number", data.orderNumber.trim())
      .maybeSingle();
    if (!order) throw new Error("Order not found. Please check your order number.");

    const phoneDigits = order.phone.replace(/\D/g, "");
    const inputDigits = data.phone.replace(/\D/g, "");
    if (!phoneDigits.endsWith(inputDigits.slice(-4))) {
      throw new Error("Phone number doesn't match this order.");
    }

    // Block duplicate review per order
    const { data: existing } = await supabaseAdmin
      .from("reviews").select("id").eq("order_number", order.order_number).limit(1).maybeSingle();
    if (existing) throw new Error("You've already submitted a review for this order.");

    const { error } = await supabaseAdmin.from("reviews").insert({
      customer_name: data.customerName?.trim() || order.customer_name,
      rating: data.rating,
      body: data.body.trim(),
      approved: true,
      order_number: order.order_number,
      user_id: null,
    });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

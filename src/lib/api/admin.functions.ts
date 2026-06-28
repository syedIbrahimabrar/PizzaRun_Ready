import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { adminAuth } from "@/lib/admin-auth";

async function branchIdFromSlug(slug: string): Promise<string | null> {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  const { data } = await supabaseAdmin.from("branches").select("id").eq("slug", slug).maybeSingle();
  return data?.id ?? null;
}

/* ---------- Dashboard stats (branch-scoped) ---------- */
export const getAdminStats = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(context.branch);
    const today = new Date(); today.setHours(0, 0, 0, 0);
    const week = new Date(); week.setDate(week.getDate() - 7);
    const month = new Date(); month.setDate(month.getDate() - 30);
    const ordersBase = () => {
      const q = supabaseAdmin.from("orders");
      return branchId
        ? { count: q.select("id", { count: "exact", head: true }).eq("branch_id", branchId), totals: q.select("total").eq("branch_id", branchId), series: q.select("total, created_at").eq("branch_id", branchId) }
        : { count: q.select("id", { count: "exact", head: true }), totals: q.select("total"), series: q.select("total, created_at") };
    };
    const [ordersToday, ordersPending, ordersWeek, ordersMonth, ordersTotal, revenueRows, revenueAll, itemsActive] =
      await Promise.all([
        ordersBase().count.gte("created_at", today.toISOString()),
        ordersBase().count.in("status", ["pending", "confirmed", "preparing", "out_for_delivery"]),
        ordersBase().count.gte("created_at", week.toISOString()),
        ordersBase().count.gte("created_at", month.toISOString()),
        ordersBase().count,
        ordersBase().totals.gte("created_at", today.toISOString()),
        ordersBase().series.gte("created_at", week.toISOString()).order("created_at"),
        supabaseAdmin.from("menu_items")
          .select("id", { count: "exact", head: true })
          .eq("available", true)
          .or(branchId ? `branch_id.eq.${branchId},branch_id.is.null` : "branch_id.is.null"),
      ]);
    const revenueToday = (revenueRows.data ?? []).reduce((s: number, r: { total: number | null }) => s + Number(r.total ?? 0), 0);

    const days: Record<string, number> = {};
    for (let i = 6; i >= 0; i--) {
      const d = new Date(); d.setDate(d.getDate() - i); d.setHours(0, 0, 0, 0);
      days[d.toISOString().slice(0, 10)] = 0;
    }
    for (const r of revenueAll.data ?? []) {
      const k = new Date(r.created_at as string).toISOString().slice(0, 10);
      if (k in days) days[k] += Number(r.total ?? 0);
    }
    const revenueChart = Object.entries(days).map(([date, total]) => ({ date, total }));

    return {
      branch: context.branch,
      ordersToday: ordersToday.count ?? 0,
      ordersPending: ordersPending.count ?? 0,
      ordersWeek: ordersWeek.count ?? 0,
      ordersMonth: ordersMonth.count ?? 0,
      ordersTotal: ordersTotal.count ?? 0,
      itemsActive: itemsActive.count ?? 0,
      revenueToday,
      revenueChart,
    };
  });

export const getTopSelling = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(context.branch);
    // Get order_ids for this branch first
    const { data: branchOrders } = await supabaseAdmin
      .from("orders").select("id").eq("branch_id", branchId ?? "").limit(2000);
    const orderIds = (branchOrders ?? []).map(o => o.id);
    if (orderIds.length === 0) return [];
    const { data } = await supabaseAdmin
      .from("order_items").select("name_snapshot, qty").in("order_id", orderIds).limit(2000);
    const totals: Record<string, number> = {};
    for (const r of data ?? []) totals[r.name_snapshot] = (totals[r.name_snapshot] ?? 0) + Number(r.qty ?? 0);
    return Object.entries(totals).map(([name, qty]) => ({ name, qty })).sort((a, b) => b.qty - a.qty).slice(0, 5);
  });

/* ---------- Orders (branch-scoped) ---------- */
export const getAllOrders = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(context.branch);
    let q = supabaseAdmin
      .from("orders")
      .select("id, order_number, status, customer_name, phone, type, payment_method, total, subtotal, delivery_fee, address, area, branch_id, created_at")
      .order("created_at", { ascending: false })
      .limit(200);
    if (branchId) q = q.eq("branch_id", branchId);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const getOrderDetails = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const [order, items] = await Promise.all([
      supabaseAdmin.from("orders").select("*").eq("id", data.id).maybeSingle(),
      supabaseAdmin.from("order_items").select("*").eq("order_id", data.id),
    ]);
    if (order.error) throw new Error(order.error.message);
    return { order: order.data, items: items.data ?? [] };
  });

const OrderStatus = z.enum(["pending", "confirmed", "preparing", "out_for_delivery", "delivered", "cancelled"]);

export const updateOrderStatus = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: { id: string; status: string }) =>
    z.object({ id: z.string().uuid(), status: OrderStatus }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("orders").update({ status: data.status }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Menu Items (branch-scoped) ---------- */
export const getAllMenuItems = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(context.branch);
    const [items, cats] = await Promise.all([
      supabaseAdmin.from("menu_items")
        .select("id, category_id, slug, name, description, image_url, base_price, sale_price, featured, sort_order, available, branch_id")
        .or(branchId ? `branch_id.eq.${branchId},branch_id.is.null` : "branch_id.is.null")
        .order("sort_order"),
      supabaseAdmin.from("categories").select("id, name, slug, sort_order, active").order("sort_order"),
    ]);
    return { items: items.data ?? [], categories: cats.data ?? [], branchId };
  });

const MenuItemPatchObj = z.object({
  name: z.string().min(1).max(160).optional(),
  description: z.string().max(1000).nullable().optional(),
  base_price: z.number().min(0).max(100000).optional(),
  sale_price: z.number().min(0).max(100000).nullable().optional(),
  featured: z.boolean().optional(),
  available: z.boolean().optional(),
  sort_order: z.number().int().min(0).max(10000).optional(),
  image_url: z.string().max(500).nullable().optional(),
  category_id: z.string().uuid().nullable().optional(),
  branch_id: z.string().uuid().nullable().optional(),
}).strict();

export const updateMenuItem = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) => z.object({ id: z.string().uuid(), patch: MenuItemPatchObj }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("menu_items").update(data.patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createMenuItem = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) =>
    z.object({
      name: z.string().min(1).max(160),
      slug: z.string().min(1).max(120).regex(/^[a-z0-9-]+$/),
      category_id: z.string().uuid().nullable(),
      description: z.string().max(1000).nullable().optional(),
      base_price: z.number().min(0).max(100000),
      sale_price: z.number().min(0).max(100000).nullable().optional(),
      image_url: z.string().max(500).nullable().optional(),
      available: z.boolean().default(true),
      featured: z.boolean().default(false),
      branch_id: z.string().uuid().nullable().optional(),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Default to this admin's branch if not specified
    let branchId = data.branch_id;
    if (branchId === undefined) branchId = await branchIdFromSlug(context.branch);
    const { error } = await supabaseAdmin.from("menu_items").insert({ ...data, branch_id: branchId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteMenuItem = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("menu_items").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Categories CRUD ---------- */
export const createCategory = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) =>
    z.object({
      name: z.string().trim().min(1).max(80),
      slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/),
      sort_order: z.number().int().min(0).max(10000).default(100),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("categories").insert({ ...data, active: true });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const updateCategory = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      patch: z.object({
        name: z.string().trim().min(1).max(80).optional(),
        slug: z.string().trim().min(1).max(80).regex(/^[a-z0-9-]+$/).optional(),
        sort_order: z.number().int().min(0).max(10000).optional(),
        active: z.boolean().optional(),
      }).strict(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("categories").update(data.patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteCategory = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    // Unlink items first so they don't break
    await supabaseAdmin.from("menu_items").update({ category_id: null }).eq("category_id", data.id);
    const { error } = await supabaseAdmin.from("categories").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Reviews ---------- */
export const getAllReviews = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("reviews")
      .select("id, customer_name, rating, body, approved, created_at, order_number")
      .order("created_at", { ascending: false });
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const setReviewApproval = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: { id: string; approved: boolean }) =>
    z.object({ id: z.string().uuid(), approved: z.boolean() }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("reviews").update({ approved: data.approved }).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteReview = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("reviews").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Deals (branch-scoped) ---------- */
export const getAllDeals = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async ({ context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(context.branch);
    let q = supabaseAdmin.from("deals")
      .select("id, title, description, image_url, price, original_price, sort_order, active, branch_id")
      .order("sort_order");
    if (branchId) q = q.or(`branch_id.eq.${branchId},branch_id.is.null`);
    const { data, error } = await q;
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const updateDeal = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      patch: z.object({
        title: z.string().min(1).max(160).optional(),
        description: z.string().max(1000).nullable().optional(),
        price: z.number().min(0).max(100000).optional(),
        original_price: z.number().min(0).max(100000).nullable().optional(),
        active: z.boolean().optional(),
        sort_order: z.number().int().min(0).max(10000).optional(),
        image_url: z.string().max(500).nullable().optional(),
        branch_id: z.string().uuid().nullable().optional(),
      }).strict(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("deals").update(data.patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const createDeal = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) =>
    z.object({
      title: z.string().min(1).max(160),
      description: z.string().max(1000).nullable().optional(),
      price: z.number().min(0).max(100000),
      original_price: z.number().min(0).max(100000).nullable().optional(),
      image_url: z.string().max(500).nullable().optional(),
      active: z.boolean().default(true),
    }).parse(d),
  )
  .handler(async ({ data, context }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const branchId = await branchIdFromSlug(context.branch);
    const { error } = await supabaseAdmin.from("deals").insert({ ...data, branch_id: branchId });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

export const deleteDeal = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: { id: string }) => z.object({ id: z.string().uuid() }).parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("deals").delete().eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Branches ---------- */
export const getAllBranches = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin
      .from("branches")
      .select("id, slug, name, address, phone, whatsapp_number, instagram_url, facebook_url, email, map_embed_url, sort_order, active")
      .order("sort_order");
    if (error) throw new Error(error.message);
    return data ?? [];
  });

export const updateBranch = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) =>
    z.object({
      id: z.string().uuid(),
      patch: z.object({
        name: z.string().min(1).max(160).optional(),
        address: z.string().min(1).max(500).optional(),
        phone: z.string().min(4).max(40).optional(),
        whatsapp_number: z.string().max(40).nullable().optional(),
        instagram_url: z.string().max(500).nullable().optional(),
        facebook_url: z.string().max(500).nullable().optional(),
        email: z.string().max(200).nullable().optional(),
        map_embed_url: z.string().max(2000).nullable().optional(),
        active: z.boolean().optional(),
        sort_order: z.number().int().min(0).max(10000).optional(),
      }).strict(),
    }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin.from("branches").update(data.patch).eq("id", data.id);
    if (error) throw new Error(error.message);
    return { ok: true };
  });

/* ---------- Site Settings ---------- */
export const getSiteSettings = createServerFn({ method: "GET" })
  .middleware([adminAuth])
  .handler(async () => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data, error } = await supabaseAdmin.from("site_settings").select("*").eq("id", 1).maybeSingle();
    if (error) throw new Error(error.message);
    return data;
  });

export const updateSiteSettings = createServerFn({ method: "POST" })
  .middleware([adminAuth])
  .inputValidator((d: unknown) =>
    z.object({
      delivery_fee: z.number().min(0).max(5000).optional(),
      business_hours: z.string().min(1).max(200).optional(),
      facebook_url: z.string().max(500).nullable().optional(),
      instagram_url: z.string().max(500).nullable().optional(),
      contact_email: z.string().email().max(200).nullable().optional(),
      contact_phone: z.string().max(50).nullable().optional(),
      hero_title: z.string().max(200).nullable().optional(),
      hero_subtitle: z.string().max(400).nullable().optional(),
    }).strict().parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { error } = await supabaseAdmin
      .from("site_settings")
      .upsert({ id: 1, ...data, updated_at: new Date().toISOString() }, { onConflict: "id" });
    if (error) throw new Error(error.message);
    return { ok: true };
  });

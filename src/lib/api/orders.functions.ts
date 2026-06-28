import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateOrderNumber } from "@/lib/format";

const ToppingSchema = z.object({ name: z.string().max(60), price: z.number().min(0).max(2000) });
const OrderItemSchema = z.object({
  menuItemId: z.string().uuid().nullable().optional(),
  name: z.string().min(1).max(200),
  size: z.string().max(40).optional().nullable(),
  crust: z.string().max(40).optional().nullable(),
  toppings: z.array(ToppingSchema).max(20).optional().default([]),
  qty: z.number().int().min(1).max(50),
  unitPrice: z.number().min(0).max(50000),
});

const PlaceOrderSchema = z.object({
  type: z.enum(["delivery", "pickup"]),
  customerName: z.string().trim().min(2).max(120),
  phone: z.string().trim().min(7).max(30),
  address: z.string().trim().max(400).optional().nullable(),
  area: z.string().trim().max(120).optional().nullable(),
  landmark: z.string().trim().max(200).optional().nullable(),
  notes: z.string().trim().max(500).optional().nullable(),
  branchId: z.string().uuid().optional().nullable(),
  items: z.array(OrderItemSchema).min(1).max(40),
  deliveryFee: z.number().min(0).max(5000).default(0),
});

export const placeOrder = createServerFn({ method: "POST" })
  .inputValidator((d: unknown) => PlaceOrderSchema.parse(d))
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");

    const subtotal = data.items.reduce((sum, it) => {
      const tops = (it.toppings ?? []).reduce((s, t) => s + t.price, 0);
      return sum + (it.unitPrice + tops) * it.qty;
    }, 0);
    const deliveryFee = data.type === "delivery" ? data.deliveryFee : 0;
    const total = subtotal + deliveryFee;
    const orderNumber = generateOrderNumber();

    const { data: order, error } = await supabaseAdmin
      .from("orders")
      .insert({
        order_number: orderNumber,
        user_id: null,
        status: "pending",
        type: data.type,
        payment_method: "cod",
        subtotal,
        delivery_fee: deliveryFee,
        total,
        customer_name: data.customerName,
        phone: data.phone,
        address: data.address ?? null,
        area: data.area ?? null,
        landmark: data.landmark ?? null,
        notes: data.notes ?? null,
        branch_id: data.branchId ?? null,
      })
      .select("id, order_number")
      .single();
    if (error || !order) throw error ?? new Error("Failed to create order");

    const rows = data.items.map((it) => {
      const tops = (it.toppings ?? []).reduce((s, t) => s + t.price, 0);
      const unit = it.unitPrice + tops;
      return {
        order_id: order.id,
        menu_item_id: it.menuItemId ?? null,
        name_snapshot: it.name,
        size: it.size ?? null,
        crust: it.crust ?? null,
        toppings: it.toppings ?? [],
        qty: it.qty,
        unit_price: unit,
        line_total: unit * it.qty,
      };
    });
    const { error: itemErr } = await supabaseAdmin.from("order_items").insert(rows);
    if (itemErr) throw itemErr;

    return { orderNumber: order.order_number, orderId: order.id, total };
  });

export const trackOrder = createServerFn({ method: "GET" })
  .inputValidator((d: { orderNumber: string; phone: string }) =>
    z.object({ orderNumber: z.string().trim().min(3).max(40), phone: z.string().trim().min(4).max(30) }).parse(d),
  )
  .handler(async ({ data }) => {
    const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
    const { data: order } = await supabaseAdmin
      .from("orders")
      .select("id, order_number, status, type, payment_method, subtotal, delivery_fee, total, customer_name, phone, address, area, created_at, updated_at")
      .eq("order_number", data.orderNumber.trim())
      .maybeSingle();
    if (!order) return null;
    const phoneDigits = order.phone.replace(/\D/g, "");
    const inputDigits = data.phone.replace(/\D/g, "");
    if (!phoneDigits.endsWith(inputDigits.slice(-4))) return null;
    const { data: items } = await supabaseAdmin
      .from("order_items")
      .select("name_snapshot, size, crust, qty, unit_price, line_total")
      .eq("order_id", order.id);
    return { ...order, items: items ?? [] };
  });

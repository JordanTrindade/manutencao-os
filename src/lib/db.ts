import "server-only";
import type {
  OrderPart,
  OrderPartInput,
  Part,
  ServiceOrder,
  ServiceOrderInput,
} from "./types";
import { getSupabase } from "./supabase";

type PartRow = {
  id: number;
  name: string;
  price: number | string;
  created_at: string;
  updated_at: string;
};

type OrderPartRow = {
  id: number;
  order_id: number;
  part_id: number | null;
  part_name: string;
  part_price: number | string;
  quantity: number;
};

type OrderRow = Omit<ServiceOrder, "parts" | "signature_data"> & {
  signature_data: string | null;
  order_parts: OrderPartRow[] | null;
};

const ORDER_SELECT = `
  id,
  serial_number,
  equipment_type,
  equipment_subtype,
  accessories,
  service_type,
  client_name,
  client_cnpj,
  quote_number,
  responsible_phone,
  problem_description,
  solution_notes,
  signature_data,
  pickup_name,
  pickup_rg,
  pickup_date,
  delivery_name,
  delivery_rg,
  delivery_date,
  status,
  labor_description,
  labor_amount,
  created_at,
  updated_at,
  order_parts (
    id,
    order_id,
    part_id,
    part_name,
    part_price,
    quantity
  )
`;

function num(value: number | string | null | undefined): number {
  return Number(value ?? 0);
}

function mapPart(row: PartRow): Part {
  return {
    id: num(row.id),
    name: row.name,
    price: num(row.price),
    created_at: row.created_at,
    updated_at: row.updated_at,
  };
}

function mapOrderPart(row: OrderPartRow): OrderPart {
  return {
    id: num(row.id),
    order_id: num(row.order_id),
    part_id: row.part_id == null ? null : num(row.part_id),
    part_name: row.part_name,
    part_price: num(row.part_price),
    quantity: Math.max(1, num(row.quantity)),
  };
}

function mapOrder(row: OrderRow): ServiceOrder {
  const { order_parts, ...order } = row;
  return {
    ...order,
    id: num(order.id),
    signature_data: order.signature_data ?? null,
    labor_description: order.labor_description ?? "",
    labor_amount: num(order.labor_amount),
    parts: (order_parts ?? [])
      .map(mapOrderPart)
      .sort((a, b) => a.id - b.id),
  };
}

function orderPayload(input: ServiceOrderInput, now: string) {
  return {
    serial_number: input.serial_number.trim(),
    equipment_type: input.equipment_type,
    equipment_subtype: input.equipment_subtype,
    accessories: input.accessories?.trim() || "",
    service_type: input.service_type,
    client_name: input.client_name.trim(),
    client_cnpj: input.client_cnpj?.trim() || "",
    quote_number: input.quote_number?.trim() || "",
    responsible_phone: input.responsible_phone?.trim() || "",
    problem_description: input.problem_description?.trim() || "",
    solution_notes: input.solution_notes?.trim() || "",
    signature_data: input.signature_data ?? null,
    pickup_name: input.pickup_name?.trim() || "",
    pickup_rg: input.pickup_rg?.trim() || "",
    pickup_date: input.pickup_date || "",
    delivery_name: input.delivery_name?.trim() || "",
    delivery_rg: input.delivery_rg?.trim() || "",
    delivery_date: input.delivery_date || "",
    status: input.status || "aberta",
    labor_description: input.labor_description?.trim() || "",
    labor_amount: Math.max(0, Number(input.labor_amount) || 0),
    updated_at: now,
  };
}

function partRows(orderId: number, parts: OrderPartInput[] = []) {
  return parts.map((part) => ({
    order_id: orderId,
    part_id: part.part_id,
    part_name: part.part_name,
    part_price: part.part_price,
    quantity: Math.max(1, part.quantity || 1),
  }));
}

async function replaceOrderParts(orderId: number, parts: OrderPartInput[]) {
  const supabase = getSupabase();
  const removed = await supabase.from("order_parts").delete().eq("order_id", orderId);
  if (removed.error) throw removed.error;
  if (parts.length === 0) return;
  const inserted = await supabase.from("order_parts").insert(partRows(orderId, parts));
  if (inserted.error) throw inserted.error;
}

export async function listParts(): Promise<Part[]> {
  const { data, error } = await getSupabase()
    .from("parts")
    .select("*")
    .order("name", { ascending: true });
  if (error) throw error;
  return ((data ?? []) as PartRow[]).map(mapPart);
}

export async function getPart(id: number): Promise<Part | undefined> {
  const { data, error } = await getSupabase()
    .from("parts")
    .select("*")
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapPart(data as PartRow) : undefined;
}

export async function createPart(name: string, price: number): Promise<Part> {
  const now = new Date().toISOString();
  const { data, error } = await getSupabase()
    .from("parts")
    .insert({ name: name.trim(), price, created_at: now, updated_at: now })
    .select("*")
    .single();
  if (error) throw error;
  return mapPart(data as PartRow);
}

export async function updatePart(
  id: number,
  name: string,
  price: number,
): Promise<Part | null> {
  const { data, error } = await getSupabase()
    .from("parts")
    .update({
      name: name.trim(),
      price,
      updated_at: new Date().toISOString(),
    })
    .eq("id", id)
    .select("*")
    .maybeSingle();
  if (error) throw error;
  return data ? mapPart(data as PartRow) : null;
}

export async function deletePart(id: number): Promise<boolean> {
  const existing = await getPart(id);
  if (!existing) return false;
  const { error } = await getSupabase().from("parts").delete().eq("id", id);
  if (error) throw error;
  return true;
}

export async function listOrders(query?: string): Promise<ServiceOrder[]> {
  let request = getSupabase()
    .from("service_orders")
    .select(ORDER_SELECT)
    .order("id", { ascending: false });

  const needle = query?.trim() ?? "";
  if (needle) {
    const safe = needle.replace(/[%_,]/g, " ").trim();
    if (safe) {
      request = request.or(
        `serial_number.ilike.%${safe}%,client_name.ilike.%${safe}%`,
      );
    }
  }

  const { data, error } = await request;
  if (error) throw error;
  return ((data ?? []) as unknown as OrderRow[]).map(mapOrder);
}

export async function getOrder(id: number): Promise<ServiceOrder | undefined> {
  const { data, error } = await getSupabase()
    .from("service_orders")
    .select(ORDER_SELECT)
    .eq("id", id)
    .maybeSingle();
  if (error) throw error;
  return data ? mapOrder(data as unknown as OrderRow) : undefined;
}

export async function createOrder(input: ServiceOrderInput): Promise<ServiceOrder> {
  const now = new Date().toISOString();
  const { data, error } = await getSupabase()
    .from("service_orders")
    .insert({ ...orderPayload(input, now), created_at: now })
    .select("id")
    .single();
  if (error) throw error;

  const id = num((data as { id: number }).id);
  await replaceOrderParts(id, input.parts || []);
  const order = await getOrder(id);
  if (!order) throw new Error("OS criada, mas não foi possível relê-la.");
  return order;
}

export async function updateOrder(
  id: number,
  input: ServiceOrderInput,
): Promise<ServiceOrder | null> {
  const existing = await getOrder(id);
  if (!existing) return null;

  const now = new Date().toISOString();
  const payload = orderPayload(input, now);
  if (input.signature_data === undefined) {
    payload.signature_data = existing.signature_data;
  }

  const { error } = await getSupabase()
    .from("service_orders")
    .update(payload)
    .eq("id", id);
  if (error) throw error;

  if (input.parts) await replaceOrderParts(id, input.parts);
  return (await getOrder(id)) ?? null;
}

export async function deleteOrder(id: number): Promise<boolean> {
  const existing = await getOrder(id);
  if (!existing) return false;
  const { error } = await getSupabase().from("service_orders").delete().eq("id", id);
  if (error) throw error;
  return true;
}

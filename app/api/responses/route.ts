import { NextResponse } from "next/server";
import {
  AGE_GROUPS,
  BUY_FREQUENCY,
  COLORS,
  PRICE_RANGES,
  PRIORITIES,
  PRODUCTS,
  SHOP_WHERE,
  SIZES,
  type NewSurveyResponse,
  type ProductChoice,
  type SurveyResponse,
} from "@/lib/survey";
import { getSupabase, RESPONSES_TABLE } from "@/lib/supabase";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Responses are stored in the Supabase table "survey_responses"
// (see supabase/schema.sql). The JSON shape returned to the frontend is unchanged.

interface ResponseRow {
  id: string;
  created_at: string;
  name: string | null;
  city: string | null;
  age: string;
  size: string;
  // Older rows may still have { color: "Black" } instead of { colors: [...] }.
  choices: (Partial<ProductChoice> & { color?: string })[];
  shop_where: string;
  frequency: string;
  priority: string;
  feedback: string | null;
}

function fromRow(r: ResponseRow): SurveyResponse {
  return {
    id: r.id,
    createdAt: r.created_at,
    name: r.name ?? undefined,
    city: r.city ?? undefined,
    age: r.age,
    size: r.size,
    choices: (Array.isArray(r.choices) ? r.choices : []).map((c) => ({
      productId: c.productId ?? "",
      colors: Array.isArray(c.colors) ? c.colors : c.color ? [c.color] : [],
      price: c.price ?? "",
    })),
    shopWhere: r.shop_where,
    frequency: r.frequency,
    priority: r.priority,
    feedback: r.feedback ?? undefined,
  };
}

function oneOf(list: readonly string[], v: unknown): v is string {
  return typeof v === "string" && list.includes(v);
}

function cleanText(v: unknown, max = 500): string | null {
  if (typeof v !== "string") return null;
  const t = v.trim().slice(0, max);
  return t || null;
}

function serverError(message: string, err: unknown) {
  console.error(`[api/responses] ${message}:`, err);
  return NextResponse.json({ error: "Could not reach the database. Please try again." }, { status: 500 });
}

export async function GET() {
  try {
    const supabase = getSupabase();
    // Supabase returns at most 1000 rows per request, so read in pages.
    const PAGE = 1000;
    const rows: ResponseRow[] = [];
    for (let from = 0; ; from += PAGE) {
      const { data, error } = await supabase
        .from(RESPONSES_TABLE)
        .select("*")
        .order("created_at", { ascending: true })
        .range(from, from + PAGE - 1);
      if (error) return serverError("read failed", error);
      rows.push(...((data ?? []) as ResponseRow[]));
      if (!data || data.length < PAGE) break;
    }
    return NextResponse.json(rows.map(fromRow));
  } catch (err) {
    return serverError("read failed", err);
  }
}

export async function POST(req: Request) {
  let body: Partial<NewSurveyResponse>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json({ error: "Invalid JSON" }, { status: 400 });
  }

  const productIds = PRODUCTS.map((p) => p.id);
  const colorNames = COLORS.map((c) => c.name);
  const choices = Array.isArray(body.choices) ? body.choices : [];

  const validChoices = choices.filter(
    (c) =>
      c &&
      oneOf(productIds, c.productId) &&
      Array.isArray(c.colors) &&
      c.colors.length > 0 &&
      c.colors.length <= colorNames.length &&
      new Set(c.colors).size === c.colors.length &&
      c.colors.every((col) => oneOf(colorNames, col)) &&
      oneOf(PRICE_RANGES, c.price)
  );
  const uniqueProducts = new Set(validChoices.map((c) => c.productId)).size === validChoices.length;

  if (
    !oneOf(AGE_GROUPS, body.age) ||
    !oneOf(SIZES, body.size) ||
    !oneOf(SHOP_WHERE, body.shopWhere) ||
    !oneOf(BUY_FREQUENCY, body.frequency) ||
    !oneOf(PRIORITIES, body.priority) ||
    validChoices.length === 0 ||
    validChoices.length !== choices.length ||
    !uniqueProducts
  ) {
    return NextResponse.json({ error: "Please answer all required questions." }, { status: 400 });
  }

  const row = {
    name: cleanText(body.name, 80),
    city: cleanText(body.city, 80),
    age: body.age,
    gender: "Male", // men-only survey; column kept for existing tables
    size: body.size,
    choices: validChoices.map((c) => ({ productId: c.productId, colors: c.colors, price: c.price })),
    shop_where: body.shopWhere,
    frequency: body.frequency,
    priority: body.priority,
    feedback: cleanText(body.feedback, 1000),
  };

  try {
    const { error } = await getSupabase().from(RESPONSES_TABLE).insert(row);
    if (error) return serverError("insert failed", error);
  } catch (err) {
    return serverError("insert failed", err);
  }

  return NextResponse.json({ ok: true });
}

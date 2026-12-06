import { NextResponse } from "next/server";
import { promises as fs } from "fs";
import path from "path";
import { randomUUID } from "crypto";
import {
  AGE_GROUPS,
  BUY_FREQUENCY,
  COLORS,
  GENDERS,
  PRICE_RANGES,
  PRIORITIES,
  PRODUCTS,
  SHOP_WHERE,
  SIZES,
  type NewSurveyResponse,
  type SurveyResponse,
} from "@/lib/survey";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

// Responses are stored in a local JSON file: data/responses.json
const DATA_DIR = path.join(process.cwd(), "data");
const DATA_FILE = path.join(DATA_DIR, "responses.json");

async function readAll(): Promise<SurveyResponse[]> {
  try {
    const raw = await fs.readFile(DATA_FILE, "utf8");
    return JSON.parse(raw) as SurveyResponse[];
  } catch {
    return [];
  }
}

// Simple in-process queue so two submissions at once don't overwrite each other.
let writeQueue: Promise<unknown> = Promise.resolve();

function oneOf(list: readonly string[], v: unknown): v is string {
  return typeof v === "string" && list.includes(v);
}

function cleanText(v: unknown, max = 500): string | undefined {
  if (typeof v !== "string") return undefined;
  const t = v.trim().slice(0, max);
  return t || undefined;
}

export async function GET() {
  return NextResponse.json(await readAll());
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
    (c) => c && oneOf(productIds, c.productId) && oneOf(colorNames, c.color) && oneOf(PRICE_RANGES, c.price)
  );

  if (
    !oneOf(AGE_GROUPS, body.age) ||
    !oneOf(GENDERS, body.gender) ||
    !oneOf(SIZES, body.size) ||
    !oneOf(SHOP_WHERE, body.shopWhere) ||
    !oneOf(BUY_FREQUENCY, body.frequency) ||
    !oneOf(PRIORITIES, body.priority) ||
    validChoices.length === 0 ||
    validChoices.length !== choices.length
  ) {
    return NextResponse.json({ error: "Please answer all required questions." }, { status: 400 });
  }

  const entry: SurveyResponse = {
    id: randomUUID(),
    createdAt: new Date().toISOString(),
    name: cleanText(body.name, 80),
    city: cleanText(body.city, 80),
    age: body.age,
    gender: body.gender,
    size: body.size,
    choices: validChoices.map((c) => ({ productId: c.productId, color: c.color, price: c.price })),
    shopWhere: body.shopWhere,
    frequency: body.frequency,
    priority: body.priority,
    feedback: cleanText(body.feedback, 1000),
  };

  const job = writeQueue.then(async () => {
    const all = await readAll();
    all.push(entry);
    await fs.mkdir(DATA_DIR, { recursive: true });
    await fs.writeFile(DATA_FILE, JSON.stringify(all, null, 2), "utf8");
  });
  writeQueue = job.catch(() => undefined);
  await job;

  return NextResponse.json({ ok: true });
}

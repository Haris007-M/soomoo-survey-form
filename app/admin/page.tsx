"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  AGE_GROUPS,
  BUY_FREQUENCY,
  CATEGORIES,
  COLORS,
  GENDERS,
  PRICE_RANGES,
  PRICE_SHORT,
  PRIORITIES,
  PRODUCTS,
  SHOP_WHERE,
  SIZES,
  type SurveyResponse,
} from "@/lib/survey";

export default function AdminPage() {
  return (
    <main className="wrap">
      <header className="header">
        <div>
          <h1>Survey Results</h1>
          <p>Admin view: what people want, by age, colour, price and more.</p>
        </div>
        <nav className="tabs">
          <a className="tablink" href="/">Open survey</a>
        </nav>
      </header>
      <Results />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Results                                                            */
/* ------------------------------------------------------------------ */

type Counts = Record<string, number>;

function countBy<T>(items: T[], key: (item: T) => string): Counts {
  const out: Counts = {};
  for (const it of items) {
    const k = key(it);
    out[k] = (out[k] || 0) + 1;
  }
  return out;
}

function topOf(counts: Counts): [string, number] | null {
  const entries = Object.entries(counts).sort((a, b) => b[1] - a[1]);
  return entries.length ? entries[0] : null;
}

const colorHex = (name: string) => COLORS.find((c) => c.name === name)?.hex;

function Bars({
  title,
  order,
  counts,
  showColor = false,
  sortByCount = false,
  short = false,
}: {
  title: string;
  order: readonly string[];
  counts: Counts;
  showColor?: boolean;
  sortByCount?: boolean;
  short?: boolean;
}) {
  const total = Object.values(counts).reduce((a, b) => a + b, 0);
  const max = Math.max(1, ...Object.values(counts));
  let rows = order.map((o) => [o, counts[o] || 0] as [string, number]);
  if (sortByCount) rows = rows.sort((a, b) => b[1] - a[1]);
  rows = rows.filter(([, n]) => n > 0);

  return (
    <div className="bars">
      <h4>{title}</h4>
      {total === 0 ? (
        <div className="empty">No data yet</div>
      ) : (
        rows.map(([label, n]) => (
          <div className="bar" key={label} title={`${label}: ${n} (${Math.round((n / total) * 100)}%)`}>
            <span className="lbl">
              {showColor && <span className="dot" style={{ background: colorHex(label) }} />}
              {short ? `Rs ${PRICE_SHORT[label] ?? label}` : label}
            </span>
            <span className="track">
              <span className="fill" style={{ width: `${(n / max) * 100}%`, display: "block" }} />
            </span>
            <span className="cnt">{n}</span>
          </div>
        ))
      )}
    </div>
  );
}

function toCsv(responses: SurveyResponse[]): string {
  const header = ["Date", "Name", "City", "Age", "Gender", "Size", "Product", "Category", "Colour", "Price", "Shop where", "Per year", "Priority", "Feedback"];
  const esc = (v: string | undefined) => `"${(v ?? "").replace(/"/g, '""')}"`;
  const lines = [header.map(esc).join(",")];
  for (const r of responses) {
    for (const c of r.choices) {
      const p = PRODUCTS.find((x) => x.id === c.productId);
      lines.push(
        [r.createdAt, r.name, r.city, r.age, r.gender, r.size, p?.name, p?.category, c.color, c.price, r.shopWhere, r.frequency, r.priority, r.feedback]
          .map(esc)
          .join(",")
      );
    }
  }
  return lines.join("\n");
}

function Results() {
  const [all, setAll] = useState<SurveyResponse[] | null>(null);
  const [error, setError] = useState("");
  const [ageFilter, setAgeFilter] = useState("");
  const [genderFilter, setGenderFilter] = useState("");

  const load = useCallback(async () => {
    setError("");
    try {
      const res = await fetch("/api/responses", { cache: "no-store" });
      if (!res.ok) throw new Error();
      setAll(await res.json());
    } catch {
      setError("Could not load results.");
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const responses = useMemo(
    () => (all ?? []).filter((r) => (!ageFilter || r.age === ageFilter) && (!genderFilter || r.gender === genderFilter)),
    [all, ageFilter, genderFilter]
  );

  const stats = useMemo(() => {
    // Flatten: one row per (response, liked product)
    const rows = responses.flatMap((r) => r.choices.map((c) => ({ ...c, age: r.age, gender: r.gender, size: r.size })));

    const perProduct = PRODUCTS.map((p) => {
      const pr = rows.filter((x) => x.productId === p.id);
      return {
        product: p,
        likes: pr.length,
        byAge: countBy(pr, (x) => x.age),
        byColor: countBy(pr, (x) => x.color),
        byPrice: countBy(pr, (x) => x.price),
        byGender: countBy(pr, (x) => x.gender),
        bySize: countBy(pr, (x) => x.size),
      };
    }).sort((a, b) => b.likes - a.likes);

    const byCategory: Counts = {};
    for (const x of rows) {
      const cat = PRODUCTS.find((p) => p.id === x.productId)?.category ?? "Other";
      byCategory[cat] = (byCategory[cat] || 0) + 1;
    }

    return {
      totalLikes: rows.length,
      perProduct,
      byCategory,
      colorAll: countBy(rows, (x) => x.color),
      priceAll: countBy(rows, (x) => x.price),
      age: countBy(responses, (r) => r.age),
      gender: countBy(responses, (r) => r.gender),
      size: countBy(responses, (r) => r.size),
      shopWhere: countBy(responses, (r) => r.shopWhere),
      frequency: countBy(responses, (r) => r.frequency),
      priority: countBy(responses, (r) => r.priority),
    };
  }, [responses]);

  const downloadCsv = () => {
    const blob = new Blob([toCsv(responses)], { type: "text/csv;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "survey-results.csv";
    a.click();
    URL.revokeObjectURL(url);
  };

  if (error) return <div className="section error">{error}</div>;
  if (!all) return <div className="section">Loading results…</div>;

  const n = responses.length;
  const topProduct = stats.perProduct[0];
  const topColor = topOf(stats.colorAll);
  const topPrice = topOf(stats.priceAll);
  const pct = (v: number) => (n ? `${Math.round((v / n) * 100)}% of people` : "");

  return (
    <>
      <div className="filters">
        <select className="input" value={ageFilter} onChange={(e) => setAgeFilter(e.target.value)}>
          <option value="">All ages</option>
          {AGE_GROUPS.map((a) => (
            <option key={a}>{a}</option>
          ))}
        </select>
        <select className="input" value={genderFilter} onChange={(e) => setGenderFilter(e.target.value)}>
          <option value="">All genders</option>
          {GENDERS.map((g) => (
            <option key={g}>{g}</option>
          ))}
        </select>
        <button className="btn ghost" onClick={load}>Refresh</button>
        <button className="btn ghost" onClick={downloadCsv} disabled={!n}>Download CSV</button>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="label">People answered</div>
          <div className="value">{n}</div>
          {(ageFilter || genderFilter) && <div className="note">of {all.length} total (filtered)</div>}
        </div>
        <div className="stat">
          <div className="label">Total likes</div>
          <div className="value">{stats.totalLikes}</div>
          <div className="note">{n ? `${(stats.totalLikes / n).toFixed(1)} products per person` : ""}</div>
        </div>
        {CATEGORIES.map((c) => (
          <div className="stat" key={c}>
            <div className="label">{c} likes</div>
            <div className="value">{stats.byCategory[c] || 0}</div>
          </div>
        ))}
        <div className="stat">
          <div className="label">Most wanted</div>
          <div className="value small">{topProduct && topProduct.likes ? topProduct.product.name : "—"}</div>
          <div className="note">{topProduct && topProduct.likes ? `${topProduct.likes} likes · ${pct(topProduct.likes)}` : ""}</div>
        </div>
        <div className="stat">
          <div className="label">Top colour</div>
          <div className="value small">
            {topColor ? (
              <span style={{ display: "inline-flex", alignItems: "center", gap: 8 }}>
                <span className="dot" style={{ background: colorHex(topColor[0]), width: 18, height: 18 }} />
                {topColor[0]}
              </span>
            ) : (
              "—"
            )}
          </div>
          <div className="note">{topColor ? `${topColor[1]} picks` : ""}</div>
        </div>
        <div className="stat">
          <div className="label">Most chosen price</div>
          <div className="value small">{topPrice ? topPrice[0] : "—"}</div>
          <div className="note">{topPrice ? `${topPrice[1]} picks` : ""}</div>
        </div>
      </div>

      <section className="section">
        <h2>Products ranked by likes</h2>
        <p className="hint">How many people liked each one, and which age, colour, price, gender and size they chose.</p>
        <div className="rcards">
          {stats.perProduct.map((s, i) => (
            <div className="rcard" key={s.product.id}>
              <div className="top">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={s.product.image} alt={s.product.name} />
                <div>
                  <div className="rank">#{i + 1} · {s.product.category}</div>
                  <div className="title">{s.product.name}</div>
                </div>
                <div className="likes">
                  <div className="n">{s.likes}</div>
                  <div className="t">{n ? `${Math.round((s.likes / n) * 100)}%` : "likes"}</div>
                </div>
              </div>
              {s.likes === 0 ? (
                <div className="breaks"><span className="empty">No likes yet</span></div>
              ) : (
              <div className="breaks">
                <Bars title="By age" order={AGE_GROUPS} counts={s.byAge} />
                <Bars title="By colour" order={COLORS.map((c) => c.name)} counts={s.byColor} showColor sortByCount />
                <Bars title="By price" order={PRICE_RANGES} counts={s.byPrice} short />
                <Bars title="By gender" order={GENDERS} counts={s.byGender} />
                <Bars title="By size" order={SIZES} counts={s.bySize} />
              </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="section">
        <h2>Overall</h2>
        <p className="hint">Across all people and products{ageFilter || genderFilter ? " (filtered)" : ""}.</p>
        <div className="overview">
          <Bars title="Age groups" order={AGE_GROUPS} counts={stats.age} />
          <Bars title="Gender" order={GENDERS} counts={stats.gender} />
          <Bars title="Sizes" order={SIZES} counts={stats.size} />
          <Bars title="Colours (all products)" order={COLORS.map((c) => c.name)} counts={stats.colorAll} showColor sortByCount />
          <Bars title="Prices (all products)" order={PRICE_RANGES} counts={stats.priceAll} />
          <Bars title="Where they shop" order={SHOP_WHERE} counts={stats.shopWhere} sortByCount />
          <Bars title="Buys per year" order={BUY_FREQUENCY} counts={stats.frequency} />
          <Bars title="What matters most" order={PRIORITIES} counts={stats.priority} sortByCount />
        </div>
      </section>

      <section className="section">
        <h2>Suggestions</h2>
        {responses.filter((r) => r.feedback).length === 0 ? (
          <p className="empty">No suggestions yet.</p>
        ) : (
          <ul className="feedback">
            {responses
              .filter((r) => r.feedback)
              .slice()
              .reverse()
              .map((r) => (
                <li key={r.id}>
                  {r.feedback}
                  <div className="meta">
                    {[r.name, r.city, r.age, r.gender].filter(Boolean).join(" · ")} · {new Date(r.createdAt).toLocaleDateString()}
                  </div>
                </li>
              ))}
          </ul>
        )}
      </section>
    </>
  );
}

"use client";

import { useState } from "react";
import {
  AGE_GROUPS,
  BUY_FREQUENCY,
  COLORS,
  GENDERS,
  PRICE_RANGES,
  PRICE_SHORT,
  PRIORITIES,
  PRODUCTS,
  SHOP_WHERE,
  SIZES,
  type NewSurveyResponse,
  type ProductChoice,
} from "@/lib/survey";

export default function Page() {
  return (
    <main className="wrap">
      <header className="header">
        <div>
          <h1>Jackets, Hoodies &amp; Coats Survey</h1>
          <p>Tell us what you would actually buy. It takes about 2 minutes.</p>
        </div>
      </header>

      <SurveyForm />
    </main>
  );
}

/* ------------------------------------------------------------------ */
/*  Survey form                                                        */
/* ------------------------------------------------------------------ */

function Chips<T extends string>({
  options,
  value,
  onChange,
}: {
  options: readonly T[];
  value: string;
  onChange: (v: T) => void;
}) {
  return (
    <div className="chips">
      {options.map((o) => (
        <button type="button" key={o} className={`chip ${value === o ? "on" : ""}`} onClick={() => onChange(o)}>
          {o}
        </button>
      ))}
    </div>
  );
}

const EMPTY_FORM = {
  name: "",
  city: "",
  age: "",
  gender: "",
  size: "",
  shopWhere: "",
  frequency: "",
  priority: "",
  feedback: "",
};

function SurveyForm() {
  const [form, setForm] = useState(EMPTY_FORM);
  // productId -> { color, price }
  const [liked, setLiked] = useState<Record<string, { color: string; price: string }>>({});
  const [error, setError] = useState("");
  const [sending, setSending] = useState(false);
  const [done, setDone] = useState(false);

  const set = (key: keyof typeof EMPTY_FORM) => (v: string) => setForm((f) => ({ ...f, [key]: v }));

  const toggleProduct = (id: string) =>
    setLiked((prev) => {
      const next = { ...prev };
      if (next[id]) delete next[id];
      else next[id] = { color: "", price: "" };
      return next;
    });

  const setChoice = (id: string, key: "color" | "price", v: string) =>
    // Picking a colour or price automatically marks the product as liked.
    setLiked((prev) => ({ ...prev, [id]: { ...(prev[id] ?? { color: "", price: "" }), [key]: v } }));

  const likedIds = Object.keys(liked);

  const submit = async () => {
    setError("");
    const missing: string[] = [];
    if (!form.age) missing.push("age");
    if (!form.gender) missing.push("gender");
    if (!form.size) missing.push("size");
    if (likedIds.length === 0) missing.push("at least one product you like");
    const incomplete = likedIds.filter((id) => !liked[id].color || !liked[id].price);
    if (incomplete.length) missing.push("colour and price for every product you liked");
    if (!form.shopWhere) missing.push("where you shop");
    if (!form.frequency) missing.push("how often you buy");
    if (!form.priority) missing.push("what matters most");
    if (missing.length) {
      setError("Please answer: " + missing.join(", ") + ".");
      return;
    }

    const choices: ProductChoice[] = PRODUCTS.filter((p) => liked[p.id]).map((p) => ({
      productId: p.id,
      color: liked[p.id].color,
      price: liked[p.id].price,
    }));

    const payload: NewSurveyResponse = { ...form, choices };
    setSending(true);
    try {
      const res = await fetch("/api/responses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      if (!res.ok) {
        const data = await res.json().catch(() => ({}));
        throw new Error(data.error || "Could not save your answers.");
      }
      setDone(true);
      window.scrollTo({ top: 0 });
    } catch (e) {
      setError(e instanceof Error ? e.message : "Something went wrong.");
    } finally {
      setSending(false);
    }
  };

  if (done) {
    return (
      <div className="section thanks">
        <div className="check" aria-hidden="true">✓</div>
        <h2>Thank you{form.name.trim() ? `, ${form.name.trim().split(" ")[0]}` : ""}!</h2>
        <p>
          Your answers have been saved. They help us decide which jackets, hoodies and coats to make first,
          and at what price.
        </p>
        <div className="thanks-picks">
          <div className="sub">You picked</div>
          <div className="thumbs">
            {PRODUCTS.filter((p) => liked[p.id]).map((p) => (
              <div className="thumb" key={p.id} title={`${p.name} · ${liked[p.id].color} · ${liked[p.id].price}`}>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={p.image} alt={p.name} />
                <span>{p.name}</span>
              </div>
            ))}
          </div>
        </div>
        <p className="muted">Share this survey with your friends. Every answer helps!</p>
        <div className="actions" style={{ justifyContent: "center", marginTop: 16 }}>
          <button
            className="btn ghost"
            onClick={() => {
              setForm(EMPTY_FORM);
              setLiked({});
              setDone(false);
            }}
          >
            Submit another response
          </button>
        </div>
      </div>
    );
  }

  return (
    <>
      <section className="section">
        <h2>1. About you</h2>
        <div className="qgrid">
          <div className="q">
            <label className="title">Name <span className="opt">(optional)</span></label>
            <input className="input" value={form.name} onChange={(e) => set("name")(e.target.value)} placeholder="Your name" />
          </div>
          <div className="q">
            <label className="title">City <span className="opt">(optional)</span></label>
            <input className="input" value={form.city} onChange={(e) => set("city")(e.target.value)} placeholder="e.g. Lahore" />
          </div>
          <div className="q">
            <label className="title">Age group <span className="req">*</span></label>
            <Chips options={AGE_GROUPS} value={form.age} onChange={set("age")} />
          </div>
          <div className="q">
            <label className="title">Gender <span className="req">*</span></label>
            <Chips options={GENDERS} value={form.gender} onChange={set("gender")} />
          </div>
          <div className="q">
            <label className="title">Your usual size <span className="req">*</span></label>
            <Chips options={SIZES} value={form.size} onChange={set("size")} />
          </div>
        </div>
      </section>

      <section className="section">
        <h2>2. Which ones would you buy? <span className="req">*</span></h2>
        <p className="hint">
          For every product you like, pick a colour and the price you would pay (in Rs). Skip the ones you don&apos;t like.
          {likedIds.length > 0 && <strong> Selected: {likedIds.length}</strong>}
        </p>
        <div className="products">
          {PRODUCTS.map((p) => {
            const choice = liked[p.id];
            const on = !!choice;
            return (
              <div key={p.id} className={`pcard ${on ? "on" : ""}`}>
                <button type="button" className="imgbtn" onClick={() => toggleProduct(p.id)} aria-pressed={on} title={on ? "Remove" : "I like this"}>
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={p.image} alt={p.name} />
                  <span className="heart">{on ? "✓" : "♡"}</span>
                </button>
                <div className="body">
                  <div className="namerow">
                    <div>
                      <span className="cat">{p.category}</span>
                      <p className="name">{p.name}</p>
                    </div>
                    {on && (
                      <button type="button" className="clear" onClick={() => toggleProduct(p.id)}>
                        Remove
                      </button>
                    )}
                  </div>

                  <div className="sub">
                    Colour{choice?.color && <span className="picked">: {choice.color}</span>}
                  </div>
                  <div className="swatches">
                    {COLORS.map((c) => (
                      <button
                        type="button"
                        key={c.name}
                        title={c.name}
                        aria-label={c.name}
                        className={`swatch ${choice?.color === c.name ? "on" : ""}`}
                        style={{ background: c.hex }}
                        onClick={() => setChoice(p.id, "color", c.name)}
                      />
                    ))}
                  </div>

                  <div className="sub">Price (Rs)</div>
                  <div className="prices">
                    {PRICE_RANGES.map((pr) => (
                      <button
                        type="button"
                        key={pr}
                        title={pr}
                        className={`chip ${choice?.price === pr ? "on" : ""}`}
                        onClick={() => setChoice(p.id, "price", pr)}
                      >
                        {PRICE_SHORT[pr] ?? pr}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      <section className="section">
        <h2>3. How you shop</h2>
        <div className="qgrid">
          <div className="q">
            <label className="title">Where do you usually buy? <span className="req">*</span></label>
            <Chips options={SHOP_WHERE} value={form.shopWhere} onChange={set("shopWhere")} />
          </div>
          <div className="q">
            <label className="title">How many do you buy in a year? <span className="req">*</span></label>
            <Chips options={BUY_FREQUENCY} value={form.frequency} onChange={set("frequency")} />
          </div>
          <div className="q">
            <label className="title">What matters most to you? <span className="req">*</span></label>
            <Chips options={PRIORITIES} value={form.priority} onChange={set("priority")} />
          </div>
          <div className="q">
            <label className="title">Anything else? <span className="opt">(optional)</span></label>
            <textarea
              className="input"
              rows={3}
              value={form.feedback}
              onChange={(e) => set("feedback")(e.target.value)}
              placeholder="A style that isn't here, a fabric you love…"
            />
          </div>
        </div>
      </section>

      <div className="actions">
        <button className="btn" onClick={submit} disabled={sending}>
          {sending ? "Sending…" : "Submit survey"}
        </button>
        {error && <span className="error">{error}</span>}
      </div>
    </>
  );
}

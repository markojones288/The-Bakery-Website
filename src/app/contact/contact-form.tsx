"use client";

import { useState } from "react";
import s from "../simple.module.css";

export function ContactForm() {
  const [state, setState] = useState<"idle" | "sending" | "sent" | "error">("idle");
  const [error, setError] = useState("");

  async function onSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setState("sending");
    const data = Object.fromEntries(new FormData(e.currentTarget));
    const res = await fetch("/api/contact", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(data) });
    if (res.ok) return setState("sent");
    const body = await res.json().catch(() => ({}));
    setError(body.error || "Something went wrong. Please email grant@thebakery.com.");
    setState("error");
  }

  if (state === "sent") {
    return <p className="notice ok" style={{ maxWidth: 920, marginBottom: 120 }}>Thanks. Your message is on its way and the studio will reply by email.</p>;
  }

  return (
    <form className={s.form} onSubmit={onSubmit}>
      <label className="field"><span>Full name</span><input name="name" required minLength={2} autoComplete="name" /></label>
      <label className="field"><span>Email</span><input name="email" type="email" required autoComplete="email" /></label>
      <label className="field"><span>Phone (optional)</span><input name="phone" type="tel" autoComplete="tel" /></label>
      <label className="field"><span>Preferred date (optional)</span><input name="date" type="date" /></label>
      <label className={`field ${s.full}`}><span>What do you have in mind?</span><textarea name="message" required minLength={10} /></label>
      {/* Honeypot: real people leave this empty. */}
      <input name="company_website" tabIndex={-1} autoComplete="off" className="sr-only" aria-hidden />
      {state === "error" && <p className={`notice error ${s.full}`}>{error}</p>}
      <div className={s.full}>
        <button className="action pink" disabled={state === "sending"}>
          <span>{state === "sending" ? "Sending…" : "Send message"}</span>
          <span className="arrow" aria-hidden>↗</span>
        </button>
      </div>
    </form>
  );
}

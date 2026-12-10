"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import { DateTime } from "luxon";
import { ADDONS, INCLUDED_EQUIPMENT, PRODUCTION_TYPES, STUDIO, STUDIO_RULES, type ProductionType } from "@/lib/config";
import { dayCells, slotStart, type Hold } from "@/lib/availability";
import { discountNudge, formatMoney, quote } from "@/lib/pricing";
import s from "./book.module.css";

type Step = 1 | 2 | 3;
type DayInfo = { status: "past" | "available" | "limited" | "booked" | "closed"; startsLeft: number };

interface Contact {
  name: string;
  email: string;
  phone: string;
  company: string;
  productionType: ProductionType;
  crewSize: string;
  notes: string;
  agreeTerms: boolean;
  agreeDamage: boolean;
}

interface Saved {
  step: Step;
  date: string | null;
  startHour: number | null;
  hours: number;
  addons: string[];
  contact: Contact;
}

const STORAGE_KEY = "bakery-booking-v1";
const emptyContact: Contact = { name: "", email: "", phone: "", company: "", productionType: "Photo", crewSize: "", notes: "", agreeTerms: false, agreeDamage: false };

const INTRO: Record<Step, { title: string; text: string }> = {
  1: { title: "Book the studio.", text: "Pick a date and start time, add any gear, and pay online. Your booking is confirmed the moment payment goes through." },
  2: { title: "Add gear.", text: "Everything on the included list is yours for the session. Add paid lighting, paper or projection here; prices are flat per booking." },
  3: { title: "Almost there.", text: "Tell us who’s coming and agree to the studio rules. You’ll pay on Stripe’s secure checkout, and your booking is confirmed straight away." },
};
const STEP_NAMES = ["Date & time", "Add-ons", "Details & pay", "Confirmed"];
const WEEKDAYS = ["MON", "TUE", "WED", "THU", "FRI", "SAT", "SUN"];

function load(): Saved | null {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    return raw ? (JSON.parse(raw) as Saved) : null;
  } catch {
    return null;
  }
}

export function BookingFlow({ demo }: { demo: boolean }) {
  const tz = STUDIO.timezone;
  const today = DateTime.now().setZone(tz).startOf("day");

  const [step, setStep] = useState<Step>(1);
  const [month, setMonth] = useState(today.startOf("month"));
  const [days, setDays] = useState<Record<string, DayInfo>>({});
  const [date, setDate] = useState<string | null>(null);
  const [holds, setHolds] = useState<Hold[]>([]);
  const [loadingDay, setLoadingDay] = useState(false);
  const [hours, setHours] = useState<number>(STUDIO.minHours);
  const [startHour, setStartHour] = useState<number | null>(null);
  const [overnight, setOvernight] = useState(false);
  const [addons, setAddons] = useState<string[]>([]);
  const [contact, setContact] = useState<Contact>(emptyContact);
  const [error, setError] = useState<string | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [restored, setRestored] = useState(false);

  // Restore an in-progress booking, and release the slot if the guest backed out of Stripe.
  useEffect(() => {
    const saved = load();
    if (saved) {
      setStep(saved.step);
      setDate(saved.date);
      setStartHour(saved.startHour);
      setHours(saved.hours);
      setAddons(saved.addons);
      setContact({ ...emptyContact, ...saved.contact });
      if (saved.date) setMonth(DateTime.fromISO(saved.date, { zone: tz }).startOf("month"));
    }
    const params = new URLSearchParams(window.location.search);
    if (params.get("checkout") === "cancelled") {
      const bookingId = params.get("booking");
      if (bookingId) fetch("/api/checkout/release", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ bookingId }) });
      setNotice("Checkout was cancelled, so nothing was charged and the time wasn’t booked. Your details are still here.");
      window.history.replaceState(null, "", "/book");
    }
    setRestored(true);
  }, [tz]);

  useEffect(() => {
    if (!restored) return;
    try {
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ step, date, startHour, hours, addons, contact } satisfies Saved));
    } catch {}
  }, [restored, step, date, startHour, hours, addons, contact]);

  const loadMonth = useCallback(async (m: DateTime) => {
    const res = await fetch(`/api/availability?month=${m.toFormat("yyyy-MM")}`);
    if (res.ok) setDays((await res.json()).days);
  }, []);

  const loadDay = useCallback(async (d: string) => {
    setLoadingDay(true);
    try {
      const res = await fetch(`/api/availability?date=${d}`);
      if (res.ok) setHolds((await res.json()).holds);
    } finally {
      setLoadingDay(false);
    }
  }, []);

  useEffect(() => { loadMonth(month); }, [month, loadMonth]);
  useEffect(() => { if (date) loadDay(date); }, [date, loadDay]);

  const cells = useMemo(() => (date ? dayCells(date, holds, hours) : []), [date, holds, hours]);

  // If the length changes and the chosen start no longer fits, clear it.
  useEffect(() => {
    if (startHour !== null && cells.length && !cells[startHour]?.startable) setStartHour(null);
  }, [cells, startHour]);

  const q = useMemo(() => quote(hours, addons), [hours, addons]);
  const start = date && startHour !== null ? slotStart(date, startHour) : null;
  const end = start ? start.plus({ hours }) : null;
  const nudge = discountNudge(hours);

  function go(next: Step) {
    setError(null);
    setStep(next);
    window.scrollTo({ top: 0, behavior: "smooth" });
  }

  async function pay() {
    setError(null);
    if (!date || startHour === null) return go(1);
    const crew = parseInt(contact.crewSize, 10);
    if (!contact.name.trim() || !contact.email.includes("@") || contact.phone.trim().length < 7 || !(crew >= 1 && crew <= STUDIO.maxCrew)) {
      setError("Please fill in your name, email, phone and crew size (1–20).");
      return;
    }
    if (!contact.agreeTerms || !contact.agreeDamage) {
      setError("Please tick both boxes to agree to the studio rules and damage terms.");
      return;
    }
    setSubmitting(true);
    try {
      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ date, startHour, hours, addons, ...contact, crewSize: crew }),
      });
      const body = await res.json().catch(() => ({}));
      if (!res.ok) {
        setError(body.error || "Something went wrong. Please try again.");
        if (res.status === 409) {
          setStartHour(null);
          await Promise.all([loadDay(date), loadMonth(month)]);
          go(1);
          setError(body.error);
        }
        return;
      }
      if (demo) sessionStorage.removeItem(STORAGE_KEY);
      window.location.href = body.url;
    } finally {
      setSubmitting(false);
    }
  }

  // ------------------------------------------------------------ month grid
  const gridStart = month.startOf("week"); // Luxon weeks start Monday
  const weeks: DateTime[][] = [];
  for (let w = 0; w < 6; w++) {
    const row = Array.from({ length: 7 }, (_, i) => gridStart.plus({ days: w * 7 + i }));
    if (w >= 4 && row[0].month !== month.month) break;
    weeks.push(row);
  }
  const canPrev = month > today.startOf("month");
  const canNext = month < today.plus({ days: STUDIO.maxAdvanceDays }).startOf("month");

  const visibleHours = cells.filter((c) => overnight || (c.hour >= STUDIO.dayStartHour && c.hour <= STUDIO.dayEndHour));

  function slotState(h: number, taken: boolean, startable: boolean) {
    if (startHour !== null) {
      if (h === startHour) return "start";
      if (h > startHour && h < startHour + hours) return "range";
      if (h === startHour + hours) return "reset";
    }
    if (taken) return "booked";
    if (!startable) return "unavailable";
    return "available";
  }

  // ------------------------------------------------------------ summary card
  const summary = (
    <aside className={s.summary} aria-label="Booking summary">
      <p className={s.summaryLabel}><span className={s.swatch} /> YOUR BOOKING</p>
      {start ? (
        <>
          <p className={s.summaryDate}>{start.toFormat("cccc,")}<br />{start.toFormat("LLLL d")}</p>
          <p className="caps">{start.toFormat("h:mm a")} – {end!.toFormat("h:mm a")} / {hours} HRS / SAN DIEGO TIME</p>
          {step > 1 && <button className="textlink" onClick={() => go(1)}>Change date or time</button>}
        </>
      ) : (
        <p className={s.summaryEmpty}>{date ? "Pick a start time." : "Pick a date to start."}</p>
      )}
      <hr className="divider" style={{ background: "var(--line)" }} />
      <div className={s.lines}>
        {q.lines.map((l) => (
          <p key={l.label}><span>{l.label}</span><span>{formatMoney(l.cents)}</span></p>
        ))}
        {q.requested.map((a) => (
          <p key={a.id} className="muted"><span>{a.title}</span><span>on request</span></p>
        ))}
        {step === 1 && <p className="muted"><span>Add-ons</span><span>next step</span></p>}
        {step === 3 && <p className="muted"><span>Sales tax</span><span>TBD</span></p>}
      </div>
      <hr className="divider" style={{ background: "var(--line)" }} />
      <p className={s.total}><span>{step === 3 ? "Due today" : "Total"}</span><strong>{formatMoney(q.totalCents)}</strong></p>

      {step === 1 && (
        <button className="action pink block" disabled={!start} onClick={() => go(2)}>
          <span>Continue to add-ons</span><span className="arrow" aria-hidden>→</span>
        </button>
      )}
      {step === 2 && (
        <button className="action pink block" onClick={() => go(3)}>
          <span>Continue to details</span><span className="arrow" aria-hidden>→</span>
        </button>
      )}
      {step === 3 && (
        <button className="action pink block" disabled={submitting} onClick={pay}>
          <span>{submitting ? "Starting checkout…" : `Pay ${formatMoney(q.totalCents)} securely`}</span><span className="arrow" aria-hidden>↗</span>
        </button>
      )}
      <p className={s.fine}>
        {step === 3
          ? `*You’ll finish on Stripe’s secure checkout. Card details never touch this site. Your time is held for ${STUDIO.holdMinutes} minutes.`
          : step === 2
            ? "*Nothing is charged yet. You can change add-ons until you pay."
            : `*Nothing is charged yet. Your time is held for ${STUDIO.holdMinutes} minutes once you reach payment.`}
      </p>
      {error && step === 3 && <p className="notice error" role="alert">{error}</p>}
      <hr className="divider" style={{ background: "var(--line)" }} />
      {step === 1 && <Link href="/contact" className="textlink">Planning a large production or event? Send an inquiry instead ↗</Link>}
      {step === 2 && <button className="textlink" onClick={() => go(1)}>← Back to date &amp; time</button>}
      {step === 3 && start && (
        <p className="small">Free cancellation until {start.minus({ hours: STUDIO.cancelWindowHours }).toFormat("ccc, LLL d 'at' h:mm a")}.</p>
      )}
    </aside>
  );

  return (
    <>
      {demo && (
        <div className={s.demo}>
          Demo mode: no database or payment keys are set, so bookings are kept in memory and no card is charged.
        </div>
      )}
      {/* Compact head: title and progress share one band so the whole first step fits on one screen. */}
      <section className={`wrap ${s.head}`}>
        <div className={s.headText}>
          <p className="kicker">THE BAKERY / BOOK THE STUDIO</p>
          <h1 className={s.title}>{INTRO[step].title}</h1>
          <p className={s.lede}>{INTRO[step].text}</p>
        </div>
        <ol className={s.steps} aria-label="Progress">
          {STEP_NAMES.map((name, i) => {
            const n = i + 1;
            const state = n < step ? "done" : n === step ? "current" : "next";
            const clickable = n < step;
            return (
              <li key={name} className={s[state]} aria-current={state === "current" ? "step" : undefined}>
                <button type="button" disabled={!clickable} onClick={() => clickable && go(n as Step)}>
                  <span className="caps">{String(n).padStart(2, "0")}{state === "done" ? " / done" : state === "current" ? " / now" : ""}</span>
                  <span className={s.stepName}>{name}</span>
                </button>
              </li>
            );
          })}
        </ol>
      </section>

      {notice && <div className="wrap" style={{ marginTop: 32 }}><p className="notice">{notice}</p></div>}

      <div className={`wrap ${s.body}`}>
        <div className={`${s.main} ${step === 1 ? s.pick : ""}`}>
          {step === 1 && (
            <>
              <section className={s.block} aria-labelledby="b-date">
                <div className={s.toolbar}>
                  <div>
                    <p className="caps">01 / CHOOSE A DATE</p>
                    <h2 id="b-date" className="display-m" style={{ marginTop: 6 }}>{month.toFormat("LLLL yyyy")}</h2>
                  </div>
                  <div className={s.monthNav}>
                    <button aria-label="Previous month" disabled={!canPrev} onClick={() => setMonth(month.minus({ months: 1 }))}>←</button>
                    <button aria-label="Next month" disabled={!canNext} onClick={() => setMonth(month.plus({ months: 1 }))}>→</button>
                  </div>
                </div>
                <ul className={s.legend}>
                  <li><i className={s.lgOpen} />OPEN</li>
                  <li><i className={s.lgLimited} />LIMITED</li>
                  <li><i className={s.lgBooked} />FULLY BOOKED</li>
                  <li><i className={s.lgSelected} />YOUR DATE</li>
                </ul>
                <div className={s.grid} role="grid" aria-label={month.toFormat("LLLL yyyy")}>
                  <div className={s.row} role="row">
                    {WEEKDAYS.map((d) => <div key={d} className={s.weekday} role="columnheader">{d}</div>)}
                  </div>
                  {weeks.map((row, wi) => (
                    <div key={wi} className={s.row} role="row">
                      {row.map((d) => {
                        const iso = d.toISODate()!;
                        const outside = d.month !== month.month;
                        const info = days[iso];
                        const status = outside ? "outside" : date === iso ? "selected" : info?.status ?? (d < today ? "past" : "loading");
                        const selectable = !outside && info && (info.status === "available" || info.status === "limited");
                        return (
                          <button
                            key={iso}
                            role="gridcell"
                            className={`${s.day} ${s[status]}`}
                            disabled={!selectable && date !== iso}
                            aria-pressed={date === iso}
                            aria-label={`${d.toFormat("cccc, LLLL d")}${info ? ` — ${info.status === "limited" ? `${info.startsLeft} start times left` : info.status}` : ""}`}
                            onClick={() => { setDate(iso); setStartHour(null); }}
                          >
                            <span className={s.dayNum}>{d.toFormat("dd")}</span>
                            {!outside && status === "limited" && <span className={s.tag}><i className={s.lgLimited} />{info!.startsLeft} {info!.startsLeft === 1 ? "slot" : "slots"} left</span>}
                            {!outside && info?.status === "booked" && <span className={s.tag}>booked</span>}
                            {status === "selected" && <span className={s.tag}>selected</span>}
                          </button>
                        );
                      })}
                    </div>
                  ))}
                </div>
                <p className={s.note}>Live availability in San Diego time. Fully booked days can’t be selected.</p>
              </section>

              <div className={s.pickSide}>
              <section className={s.block} aria-labelledby="b-len">
                <h2 id="b-len" className="caps">02 / HOW LONG</h2>
                <div className={s.duration}>
                  <div className={s.stepper}>
                    <button aria-label="Fewer hours" disabled={hours <= STUDIO.minHours} onClick={() => setHours(hours - 1)}>−</button>
                    <output aria-live="polite">{hours} hours</output>
                    <button aria-label="More hours" disabled={hours >= STUDIO.maxHours} onClick={() => setHours(hours + 1)}>+</button>
                  </div>
                  {start && <p className={s.range}>{start.toFormat("h:mm a")} – {end!.toFormat("h:mm a")}</p>}
                </div>
                <p className={s.note}>
                  {STUDIO.minHours}-hour minimum · {Math.round(STUDIO.discountRate * 100)}% off studio time at {STUDIO.discountHours}+ hours.
                </p>
                {nudge && (
                  <p className={s.nudge}>
                    Add {nudge.extraHours} more {nudge.extraHours === 1 ? "hour" : "hours"} and save {formatMoney(nudge.savingCents)}.{" "}
                    <button className="textlink" onClick={() => setHours(STUDIO.discountHours)}>Make it {STUDIO.discountHours} hrs →</button>
                  </p>
                )}
                {error && <p className="notice error" role="alert">{error}</p>}
              </section>
              <section className={s.block} aria-labelledby="b-time">
                <div className={s.toolbar}>
                  <h2 id="b-time" className="caps">03 / START TIME{date ? ` — ${DateTime.fromISO(date, { zone: tz }).toFormat("cccc, LLLL d")}` : ""}</h2>
                  {date && (
                    <button className="textlink" onClick={() => setOvernight(!overnight)}>
                      {overnight ? "Hide overnight hours ↑" : "Show overnight hours ↓"}
                    </button>
                  )}
                </div>
                {!date && <p className={s.waiting}>Pick a date on the calendar to see open start times.</p>}
                {date && (
                  <div className={s.slots} aria-busy={loadingDay}>
                    {visibleHours.map((c) => {
                      const st = slotState(c.hour, c.taken, c.startable);
                      const disabled = st === "booked" || st === "unavailable" || st === "reset";
                      return (
                        <button
                          key={c.hour}
                          className={`${s.slot} ${s[`slot_${st}`]}`}
                          disabled={disabled}
                          aria-pressed={st === "start"}
                          onClick={() => setStartHour(c.hour)}
                        >
                          <span>{c.label}</span>
                          <small>{st === "start" ? "start" : st === "booked" ? "booked" : st === "reset" ? "reset" : " "}</small>
                        </button>
                      );
                    })}
                  </div>
                )}
                <p className={s.note}>Greyed-out times are taken or can’t fit {hours} hours. A {STUDIO.resetMinutes}-minute reset follows every booking.</p>
              </section>

              </div>
            </>
          )}

          {step === 2 && (
            <>
              {(["lighting", "paper", "request"] as const).map((group, gi) => (
                <section key={group} className={s.block}>
                  <p className="caps">{["01 / PAID LIGHTING", "02 / PAPER & PROJECTION", "03 / BY REQUEST"][gi]}</p>
                  <div className={s.toolbar}>
                    <h2 className="display-m">{["Lighting", "Paper & projection", "By request"][gi]}</h2>
                    {group !== "request" && <p className="small muted">Flat fee per booking</p>}
                  </div>
                  <div className={s.addons}>
                    {ADDONS.filter((a) => a.group === group).map((a) => {
                      const on = addons.includes(a.id);
                      return (
                        <label key={a.id} className={`${s.addon} ${on ? s.addonOn : ""}`}>
                          <input type="checkbox" checked={on} onChange={() => setAddons(on ? addons.filter((x) => x !== a.id) : [...addons, a.id])} />
                          <span className={s.addonText}>
                            <strong>{a.title}</strong>
                            <span>{a.detail}</span>
                          </span>
                          <span className={s.addonPrice}>{a.cents === null ? "Ask" : formatMoney(a.cents)}</span>
                        </label>
                      );
                    })}
                  </div>
                </section>
              ))}
              <section className={s.included}>
                <p>Included</p>
                <h2 className="display-m">Free with every booking</h2>
                <hr />
                <p className="body-r">{INCLUDED_EQUIPMENT}</p>
              </section>
            </>
          )}

          {step === 3 && (
            <form className={s.formSteps} onSubmit={(e) => { e.preventDefault(); pay(); }} noValidate>
              <section className={s.block}>
                <p className="caps">01 / YOUR DETAILS</p>
                <h2 className="display-m">Who’s booking</h2>
                <div className={s.fields}>
                  <label className="field"><span>Full name</span><input value={contact.name} onChange={(e) => setContact({ ...contact, name: e.target.value })} autoComplete="name" required /></label>
                  <label className="field"><span>Email</span><input type="email" value={contact.email} onChange={(e) => setContact({ ...contact, email: e.target.value })} autoComplete="email" required /></label>
                  <label className="field"><span>Phone</span><input type="tel" value={contact.phone} onChange={(e) => setContact({ ...contact, phone: e.target.value })} autoComplete="tel" required /></label>
                  <label className="field"><span>Company (optional)</span><input value={contact.company} onChange={(e) => setContact({ ...contact, company: e.target.value })} autoComplete="organization" /></label>
                </div>
              </section>
              <section className={s.block}>
                <p className="caps">02 / THE SHOOT</p>
                <h2 className="display-m">What you’re making</h2>
                <fieldset className={s.chips}>
                  <legend className="caps">Type of production</legend>
                  {PRODUCTION_TYPES.map((t) => (
                    <label key={t} className={contact.productionType === t ? s.chipOn : ""}>
                      <input type="radio" name="ptype" checked={contact.productionType === t} onChange={() => setContact({ ...contact, productionType: t })} />
                      {t}
                    </label>
                  ))}
                </fieldset>
                <div className={s.crewRow}>
                  <label className="field"><span>Crew size (max {STUDIO.maxCrew})</span><input inputMode="numeric" value={contact.crewSize} onChange={(e) => setContact({ ...contact, crewSize: e.target.value.replace(/\D/g, "").slice(0, 2) })} placeholder="e.g. 6" required /></label>
                  <label className="field"><span>Anything we should know? (optional)</span><input value={contact.notes} onChange={(e) => setContact({ ...contact, notes: e.target.value })} placeholder="Looks, sets, deliveries, early load-in…" /></label>
                </div>
              </section>
              <section className={s.block}>
                <p className="caps">03 / STUDIO RULES</p>
                <h2 className="display-m">Before you book</h2>
                <dl className={s.rules}>
                  {STUDIO_RULES.map((r) => (
                    <div key={r.title}><dt>{r.title}</dt><dd>{r.text}</dd></div>
                  ))}
                </dl>
                <label className="check">
                  <input type="checkbox" checked={contact.agreeTerms} onChange={(e) => setContact({ ...contact, agreeTerms: e.target.checked })} />
                  <span>I agree to the studio rules and the cancellation policy: a full refund if I cancel at least 24 hours before my start time, and no refund after that.</span>
                </label>
                <label className="check">
                  <input type="checkbox" checked={contact.agreeDamage} onChange={(e) => setContact({ ...contact, agreeDamage: e.target.checked })} />
                  <span>I understand that damage to the space or equipment can be charged to the card used for this booking.</span>
                </label>
              </section>
            </form>
          )}
        </div>
        {summary}
      </div>
    </>
  );
}

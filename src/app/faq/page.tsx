import type { Metadata } from "next";
import { PageShell, PhotoBandWithHost } from "@/components/site";
import { FAQ } from "@/content/site";
import s from "./faq.module.css";

export const metadata: Metadata = { title: "FAQ", description: "Rates, hours, equipment, events, payment and cancellation at The Bakery." };

export default function FaqPage() {
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    mainEntity: FAQ.flatMap((c) => c.items).map((f) => ({ "@type": "Question", name: f.q, acceptedAnswer: { "@type": "Answer", text: f.a } })),
  };
  return (
    <PageShell>
      <div style={{ height: 78 }} />
      <hr className="divider" />
      <section className="wrap page-intro">
        <p className="kicker">FREQUENTLY ASKED QUESTIONS · THE BAKERY</p>
        <div className="cols">
          <h1 className="display-xl">FAQ</h1>
          <p className="lead">Answers about the space, gear, events and booking. Still unsure about something? Email the host before you book.</p>
        </div>
      </section>

      <section className={`wrap ${s.list}`}>
        {FAQ.map((cat, ci) => (
          <div key={cat.title} className={s.cat}>
            <div className={s.catHead}>
              <h2 className="display-s">{cat.title}</h2>
              <p className="eyebrow">{cat.sub}</p>
            </div>
            <div>
              {cat.items.map((f, i) => (
                <details key={f.q} className={s.item} open={ci === 0 && i === 0}>
                  <summary>
                    <span className={s.q}>{f.q}</span>
                    <span className={s.sign} aria-hidden />
                  </summary>
                  <p className={s.a}>{f.a}</p>
                </details>
              ))}
            </div>
          </div>
        ))}
      </section>
      <PhotoBandWithHost />
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }} />
    </PageShell>
  );
}

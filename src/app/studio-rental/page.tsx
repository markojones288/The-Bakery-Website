import type { Metadata } from "next";
import Link from "next/link";
import Image from "next/image";
import { Action, PageShell } from "@/components/site";
import { IMAGES, RENTAL } from "@/content/site";
import s from "./rental.module.css";

export const metadata: Metadata = {
  title: "Studio Rental",
  description: "Rent The Bakery by the hour: $95/hr, 2-hour minimum, 10% off 8+ hours. White cyc, grip and furniture included.",
};

export default function RentalPage() {
  return (
    <PageShell>
      <div style={{ height: 78 }} />
      <section className="wrap page-intro">
        <p className="kicker">STUDIO RENTAL</p>
        <div className="cols">
          <h1 className="display-xl">Your production.<br />Our space.</h1>
          <p className="lead" style={{ paddingTop: 19 }}>{RENTAL.intro}</p>
        </div>
      </section>

      <section className="wrap">
        <div className={s.gallery}>
          <Image src={IMAGES.hero} alt="The main studio with cyclorama and lounge" sizes="100vw" priority placeholder="blur" />
          <Link href="/photo-video" className={s.galleryBtn}>view full gallery</Link>
        </div>
      </section>

      <section className={`wrap ${s.options}`}>
        <p className="eyebrow">RENTAL OPTIONS</p>
        <div className={s.optionsHead}>
          <h2 className="display-l">Choose the time you need.</h2>
          <Action href="/book">Check availability</Action>
        </div>
        {/* Same language as the home page's numbered steps: dashed grid, big figures,
            and each cell fills with its colour on hover. */}
        <div className={s.cards}>
          {RENTAL.options.map((o) => (
            <article key={o.kicker} className={s.card} style={{ ["--tone" as string]: o.color }}>
              <p className={s.cardKicker}><span className={s.swatch} aria-hidden />{o.kicker}</p>
              <p className={`numeral ${s.price}`}>{o.price}</p>
              <p className={s.unit}>{o.unit}</p>
              <p className="lead body-r" style={{ marginTop: 28 }}>{o.text}</p>
              <ul className={s.cardList}>
                {o.list.map((l) => <li key={l}>{l}</li>)}
              </ul>
            </article>
          ))}
        </div>
        <p className={s.footnote}>{RENTAL.footnote}</p>
      </section>

      <section className={`wrap ${s.details}`}>
        <p className="eyebrow">BEFORE YOU ARRIVE</p>
        <div className={s.detailsGrid}>
          <div className={s.detailsHead}>
            <h2 className="display-l">Practical details.</h2>
            <Action href="/faq" tone="pink-2">Read the FAQ</Action>
          </div>
          {RENTAL.details.map((d) => (
            <div key={d.title} className={s.detail}>
              <h3 className="display-s">{d.title}</h3>
              <p className="lead">{d.text}</p>
            </div>
          ))}
        </div>
      </section>
    </PageShell>
  );
}

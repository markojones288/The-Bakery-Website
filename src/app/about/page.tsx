import type { Metadata } from "next";
import Image from "next/image";
import { Action, PageShell, PhotoBandWithHost } from "@/components/site";
import { ABOUT, IMAGES } from "@/content/site";
import s from "./about.module.css";

const DOTS: [number, number, string][] = [
  [14.4, 39.9, "var(--yellow)"], [46.2, 70.7, "var(--blue)"], [56.6, 44.3, "var(--green)"],
  [53.2, 36.7, "var(--teal)"], [59.4, 14.8, "var(--tan)"], [59.4, 6.3, "var(--pink-2)"],
  [52.9, 6.3, "var(--red-3)"], [65.9, 6.3, "var(--green)"], [70.4, 59.7, "var(--yellow)"],
];

export const metadata: Metadata = { title: "About", description: "A renovated 1940s warehouse studio in Barrio Logan, San Diego." };

export default function AboutPage() {
  return (
    <PageShell header="overlay">
      <section className={s.hero}>
        <Image className={s.heroImg} src={IMAGES.hero} alt="The Bakery lounge and cyclorama" sizes="100vw" priority placeholder="blur" />
        <div className={s.panel}>
          <div className={s.panelRed}>
            <h1 className="display-xl">
              {ABOUT.title[0]}
              <br />
              {ABOUT.title[1]}
            </h1>
            {ABOUT.paragraphs.map((p) => (
              <p key={p} className={s.panelText}>{p}</p>
            ))}
          </div>
          <a className={s.mapTab} href="#map">
            <span>view map</span>
            <span aria-hidden>›</span>
          </a>
        </div>
      </section>

      <section id="map" className={`wrap ${s.map}`}>
        <p className="eyebrow">studio map</p>
        <div className={s.mapGrid}>
          <div className={s.mapImg}>
            <Image src={IMAGES.map} alt="Map of the studio’s neighborhood in Barrio Logan" sizes="(max-width: 900px) 100vw, 60vw" />
            {DOTS.map(([x, y, c], i) => (
              <span key={i} className={s.dot} style={{ left: `${x}%`, top: `${y}%`, background: c }} aria-hidden />
            ))}
          </div>
          <ul className={s.rooms}>
            {ABOUT.rooms.map((r) => (
              <li key={r.name} style={{ background: r.color }} className="display-s">{r.name}</li>
            ))}
          </ul>
        </div>
      </section>

      <section className={`wrap ${s.pitch}`}>
        <h2 className="display-l">
          {ABOUT.pitch.map((l) => (
            <span key={l} style={{ display: "block" }}>{l}</span>
          ))}
        </h2>
        <div className={s.pitchSide}>
          <p className="lead">{ABOUT.pitchText}</p>
          <Action href="/book" tone="pink">Book / Contact</Action>
        </div>
      </section>

      <PhotoBandWithHost />
    </PageShell>
  );
}

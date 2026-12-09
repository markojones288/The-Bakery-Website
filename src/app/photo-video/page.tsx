import type { Metadata } from "next";
import { PageShell } from "@/components/site";
import { GALLERY, IMAGES } from "@/content/site";
import s from "./gallery.module.css";

export const metadata: Metadata = { title: "Photo & Video", description: "Gallery of The Bakery studio in Barrio Logan, San Diego." };

const circles = [
  { src: IMAGES.gallery4, shape: s.round, alt: "Eames molded plywood lounge chairs" },
  { src: IMAGES.band, shape: s.square, alt: "The cyclorama with softboxes and a camera stand" },
  { src: IMAGES.cyc, shape: s.round, alt: "The white cyclorama with an LED panel" },
  { src: IMAGES.gallery2, shape: s.bowl, alt: "Eames lounge chair and ottoman" },
];

// Masonry tiles. Add more photos here as they come in.
const tiles = [
  { src: IMAGES.hero, alt: "Lighting setup on the cyclorama" },
  { src: IMAGES.gallery1, alt: "Pair of leather lounge chairs" },
  { src: IMAGES.cyc, alt: "Cyclorama with a stool and LED panel" },
  { src: IMAGES.gallery3, alt: "Leather executive chairs" },
  { src: IMAGES.detail, alt: "Leather lounge chair and ottoman" },
  { src: IMAGES.gallery5, alt: "Acrylic bar stools" },
  { src: IMAGES.gallery2, alt: "Eames lounge chair" },
  { src: IMAGES.band, alt: "Tether station and cyclorama" },
  { src: IMAGES.gallery4, alt: "Eames molded plywood chairs" },
];

export default function GalleryPage() {
  return (
    <PageShell header="red">
      <section className={s.top}>
        <div className={`wrap ${s.intro}`}>
          <h1 className="display-xl">our gallery</h1>
          <p className={s.introText}>{GALLERY.intro}</p>
        </div>
        <div className={s.circles}>
          {circles.map((c, i) => (
            <img key={i} src={c.src} alt={c.alt} className={c.shape} />
          ))}
        </div>
      </section>

      <section className={`wrap ${s.masonry}`} aria-label="Gallery">
        {tiles.map((t, i) => (
          <img key={i} src={t.src} alt={t.alt} loading="lazy" className={s[`t${i % 3}`]} />
        ))}
      </section>

      <section className={`wrap ${s.plan}`}>
        <div>
          <p className="eyebrow">HOW TO PLAN YOUR PRODUCTION</p>
          <h2 className="display-l" style={{ marginTop: 16, lineHeight: 0.9 }}>From booking<br />to wrap.</h2>
        </div>
        <ol className={s.planGrid}>
          {GALLERY.steps.map((st, i) => (
            <li key={st.title}>
              <span className="numeral">{String(i + 1).padStart(2, "0")}.</span>
              <h3 className="display-s">{st.title}</h3>
              <p className="lead">{st.text}</p>
            </li>
          ))}
        </ol>
      </section>
    </PageShell>
  );
}

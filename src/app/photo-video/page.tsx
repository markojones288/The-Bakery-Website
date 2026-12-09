import type { Metadata } from "next";
import { PageShell } from "@/components/site";
import { GALLERY, IMAGES } from "@/content/site";
import s from "./gallery.module.css";

export const metadata: Metadata = { title: "Photo & Video", description: "Gallery of The Bakery studio in Barrio Logan, San Diego." };

const circles = [
  { src: IMAGES.gallery4, shape: s.round, alt: "Studio portrait setup" },
  { src: IMAGES.gallery1, shape: s.square, alt: "Pop-up market in the studio" },
  { src: IMAGES.detail, shape: s.round, alt: "Studio detail" },
  { src: IMAGES.gallery2, shape: s.bowl, alt: "Workshop tables" },
];

// Masonry tiles. Add more photos here as they come in.
const tiles = [IMAGES.hero, IMAGES.gallery1, IMAGES.cyc, IMAGES.gallery2, IMAGES.detail, IMAGES.gallery4];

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
          <img key={i} src={t} alt="" loading="lazy" className={s[`t${i % 3}`]} />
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

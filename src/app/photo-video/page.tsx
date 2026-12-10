import type { Metadata } from "next";
import Image from "next/image";
import { PageShell } from "@/components/site";
import { GALLERY, IMAGES } from "@/content/site";
import s from "./gallery.module.css";

export const metadata: Metadata = { title: "Photo & Video", description: "Gallery of The Bakery studio in Barrio Logan, San Diego." };

const circles = [
  { src: IMAGES.gallery4, shape: s.round, alt: "Lounge chairs in the studio" },
  { src: IMAGES.gallery1, shape: s.square, alt: "Pop-up market in the studio" },
  { src: IMAGES.detail, shape: s.round, alt: "Rafters and lighting over the studio" },
  { src: IMAGES.gallery2, shape: s.bowl, alt: "Seamless paper rolls and camera stand" },
];

// Masonry tiles. Add more photos here as they come in.
const tiles = [
  { src: IMAGES.hero, alt: "Mid-century lounge in front of the cyclorama" },
  { src: IMAGES.gallery2, alt: "Seamless paper rolls and camera stand" },
  { src: IMAGES.gallery1, alt: "Pop-up market in the studio" },
  { src: IMAGES.cyc, alt: "Wall of seamless paper rolls with the tether station cart" },
  { src: IMAGES.gallery4, alt: "Lounge chairs in the studio" },
  { src: IMAGES.detail, alt: "Rafters and lighting over the studio" },
];

export default function GalleryPage() {
  return (
    <PageShell header="red">
      <section className={s.top}>
        <div className={`wrap ${s.intro}`}>
          <h1 className="display-xl">our gallery</h1>
          <p className={s.introText}>{GALLERY.intro}</p>
        </div>
        {/* Endless horizontal scroll (Figma comment). The set repeats 4x so the loop never shows a gap. */}
        <div className={s.circles}>
          <div className={s.track}>
            {[0, 1, 2, 3].flatMap((copy) =>
              circles.map((c, i) => (
                <Image
                  key={`${copy}-${i}`}
                  src={c.src}
                  alt={copy === 0 ? c.alt : ""}
                  aria-hidden={copy > 0}
                  className={c.shape}
                  sizes="(max-width: 1100px) 300px, 508px"
                  priority={copy === 0 && i < 2}
                />
              )),
            )}
          </div>
        </div>
      </section>

      <section className={`wrap ${s.masonry}`} aria-label="Gallery">
        {tiles.map((t, i) => (
          <Image key={i} src={t.src} alt={t.alt} className={s[`t${i % 3}`]} sizes="(max-width: 640px) 100vw, (max-width: 1100px) 50vw, 33vw" />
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

import Link from "next/link";
import Image from "next/image";
import { Action, PageShell } from "@/components/site";
import { HOME, IMAGES } from "@/content/site";
import s from "./home.module.css";

export default function HomePage() {
  return (
    <PageShell>
      <hr className="divider" />
      <section className={`wrap ${s.hero}`}>
        <h1 className="display-xl">
          {HOME.title[0]}
          <br />
          {HOME.title[1]}
        </h1>
        <div className={s.heroAside}>
          <p className="lead">{HOME.intro}</p>
          <Action href="/book">Book / Contact</Action>
        </div>
      </section>

      <section className={s.heroPhoto} aria-label="Studio photo">
        <Image src={IMAGES.hero} alt="The Bakery studio: mid-century lounge in front of the white cyclorama" sizes="100vw" priority placeholder="blur" />
        <div className={s.eventBox} aria-label="Upcoming event">
          {[0, 1, 2].map((i) => (
            <div key={i}>
              <p>{HOME.event.name}</p>
              <p className={s.eventDates}>
                {HOME.event.dates}
                <br />
                {HOME.event.hours}
              </p>
            </div>
          ))}
        </div>
        <div className={s.bookBar}>
          <Link href="/book" className={s.bookBarText}>see our availability and book now</Link>
          <Link href="/book" className={s.bookBarBtn}>view calendar</Link>
        </div>
      </section>

      <section className={`wrap ${s.space}`}>
        <p className="eyebrow">{HOME.space.label}</p>
        <h2 className={`display-l ${s.spaceTitle}`}>{HOME.space.title}</h2>
        <div className={s.spaceCols}>
          <p className="lead-tight">{HOME.space.a}</p>
          <p className="lead-tight">{HOME.space.b}</p>
          <Image src={IMAGES.detail} alt="Exposed rafters and studio lighting" className={s.spaceImg} sizes="(max-width: 760px) 100vw, 30vw" />
        </div>
        <Action href="/about" tone="plain">About the studio</Action>
      </section>

      <section className={s.ways}>
        <div className="wrap">
          <p className="eyebrow">HOW TO USE THE SPACE</p>
          <h2 className="display-l" style={{ marginTop: 22 }}>three ways to use the bakery.</h2>
        </div>
        <div className={s.waysRow}>
          {HOME.ways.map((w, i) => (
            <article key={w.title} className={`${s.way} ${s[`way${i}`]}`}>
              <div className={s.wayInner}>
                <h3 className={s.wayTitle}>{w.title}</h3>
                <p className={s.wayText}>{w.text}</p>
                <Link href={w.link.href} className={s.wayLink}>{w.link.label}</Link>
              </div>
            </article>
          ))}
        </div>
      </section>

      <section className={`wrap ${s.why}`}>
        <p className="eyebrow">{HOME.why.label}</p>
        <div className={s.whyGrid}>
          <div className={s.whyImg}>
            <Image src={IMAGES.cyc} alt="Wall of seamless paper rolls with the tether station cart" sizes="(max-width: 1100px) 100vw, 27vw" />
          </div>
          <div className={s.whyText}>
            <h2 className="display-m">
              {HOME.why.title[0]}
              <br />
              {HOME.why.title[1]}
            </h2>
            <p className="lead-tight">{HOME.why.text}</p>
            <Action href="/studio-rental" tone="pink" pill>Explore Studio Rental</Action>
          </div>
        </div>
      </section>

      <section className={s.projects}>
        <div className="wrap">
          <p className="eyebrow">ILLUSTRATIVE PROJECTS</p>
          <div className={s.projectsHead}>
            <h2 className="display-l">Illustrative project examples.</h2>
            <Action href="/portfolio" tone="cream">View Illustrative Projects</Action>
          </div>
          <div className={s.projectGrid}>
            {HOME.projects.map((p) => (
              <Link key={p} href="/portfolio" className={s.project}>
                <div className={s.projectMedia} aria-hidden />
                <p className="lead">{p}</p>
              </Link>
            ))}
          </div>
        </div>
      </section>

      <section className={`wrap ${s.steps}`}>
        <p className="eyebrow" style={{ textAlign: "center" }}>FROM IDEA TO ARRIVAL</p>
        <h2 className="display-l" style={{ textAlign: "center", marginTop: 20 }}>A clear starting point.</h2>
        <ol className={s.stepGrid}>
          {HOME.steps.map((st, i) => (
            <li key={st.title}>
              <span className="numeral">{String(i + 1).padStart(2, "0")}.</span>
              <h3 className="display-s">{st.title}</h3>
              <p className="lead">{st.text}</p>
            </li>
          ))}
        </ol>
      </section>

      <section className="wrap">
        <div className={s.conversation}>
          <div>
            <p className="eyebrow">START A CONVERSATION</p>
            <h2 className="display-l" style={{ marginTop: 34 }}>{HOME.conversation.title}</h2>
            <p className="lead" style={{ marginTop: 22, maxWidth: 596 }}>{HOME.conversation.text}</p>
          </div>
          <Action href="/book" tone="teal">Book / Contact</Action>
        </div>
      </section>
      <div style={{ height: 24 }} />
    </PageShell>
  );
}

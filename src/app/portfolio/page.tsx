import type { Metadata } from "next";
import { Action, PageShell } from "@/components/site";
import { HOME } from "@/content/site";
import s from "../simple.module.css";

export const metadata: Metadata = { title: "Portfolio" };

// No Figma design for this page yet. Built from the home page's "Illustrative projects" section.
export default function PortfolioPage() {
  return (
    <PageShell>
      <div style={{ height: 78 }} />
      <hr className="divider" />
      <section className="wrap page-intro">
        <p className="kicker">PORTFOLIO</p>
        <div className="cols">
          <h1 className="display-xl">Made at<br />the bakery.</h1>
          <p className="lead">A look at the kinds of shoots, sessions and gatherings the studio is built for.</p>
        </div>
      </section>
      <section className={s.green}>
        <div className={`wrap ${s.projectGrid}`}>
          {HOME.projects.map((p) => (
            <figure key={p} className={s.project}>
              <div className={s.media} aria-hidden />
              <figcaption className="lead">{p.replace(" ↗", "")}</figcaption>
            </figure>
          ))}
        </div>
      </section>
      <section className={`wrap ${s.cta}`}>
        <h2 className="display-l">Your project could be next.</h2>
        <Action href="/book">Book the studio</Action>
      </section>
    </PageShell>
  );
}

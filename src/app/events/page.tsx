import type { Metadata } from "next";
import { Action, PageShell, PhotoBandWithHost } from "@/components/site";
import { FAQ, HOME } from "@/content/site";
import s from "../simple.module.css";

export const metadata: Metadata = { title: "Events", description: "Pop-ups, launches and intimate events for up to 20 guests in Barrio Logan." };

// No Figma design for this page yet. Built from the home page copy and the FAQ's Events answers.
export default function EventsPage() {
  const events = FAQ.find((c) => c.title === "Events")!;
  return (
    <PageShell>
      <div style={{ height: 78 }} />
      <hr className="divider" />
      <section className="wrap page-intro">
        <p className="kicker">EVENTS</p>
        <div className="cols">
          <h1 className="display-xl">Intimate<br />events.</h1>
          <div style={{ display: "grid", gap: 24, justifyItems: "start" }}>
            <p className="lead">{HOME.ways[2].text}</p>
            <Action href="/contact" tone="pink">Plan an event</Action>
          </div>
        </div>
      </section>
      <section className={`wrap ${s.qa}`}>
        {events.items.map((f) => (
          <div key={f.q}>
            <h2 className="display-s">{f.q}</h2>
            <p className="lead">{f.a}</p>
          </div>
        ))}
      </section>
      <PhotoBandWithHost />
    </PageShell>
  );
}

import type { Metadata } from "next";
import Link from "next/link";
import { PageShell } from "@/components/site";
import { ContactForm } from "./contact-form";

export const metadata: Metadata = { title: "Contact", description: "Ask about events, large productions or anything else." };

export default function ContactPage() {
  return (
    <PageShell>
      <div style={{ height: 78 }} />
      <hr className="divider" />
      <section className="wrap page-intro">
        <p className="kicker">THE BAKERY / CONTACT</p>
        <div className="cols">
          <h1 className="display-xl">Say hello.</h1>
          <p className="lead">
            Planning an event, a multi-day production or something unusual? Tell us about it. For regular hourly rentals you can{" "}
            <Link href="/book">book online</Link> right away.
          </p>
        </div>
      </section>
      <section className="wrap">
        <ContactForm />
      </section>
    </PageShell>
  );
}

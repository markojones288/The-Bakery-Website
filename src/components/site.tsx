import Link from "next/link";
import Image, { type StaticImageData } from "next/image";
import type { ReactNode } from "react";
import { NAV, FOOTER_EXPLORE, IMAGES } from "@/content/site";
import { HeaderClient } from "./header-client";

export function SiteHeader({ variant = "default" }: { variant?: "default" | "red" | "overlay" }) {
  return <HeaderClient variant={variant} nav={NAV} />;
}

export function SiteFooter() {
  return (
    <footer className="site-footer">
      <div className="wrap inner">
        <div className="brand">
          <Link href="/" aria-label="The Bakery home">
            <img className="icon" src="/brand/icon-light.svg" alt="" width={105} height={105} />
          </Link>
        </div>
        <div>
          <h2>Explore</h2>
          <ul className="links">
            {FOOTER_EXPLORE.map((n) => (
              <li key={n.href}>
                <Link href={n.href}>{n.label}</Link>
              </li>
            ))}
          </ul>
        </div>
        <div>
          <h2>Get in touch</h2>
          <ul className="touch">
            <li><Link href="/book">Book / Contact</Link></li>
            <li><Link href="/faq">FAQ</Link></li>
            <li>Social links — TBD</li>
          </ul>
        </div>
      </div>
    </footer>
  );
}

/** The colored "label ↗" block used for every call to action in the design. */
export function Action({
  href, children, tone = "red", pill = false, arrow = "↗", className = "",
}: { href: string; children: ReactNode; tone?: "red" | "pink" | "pink-2" | "cream" | "teal" | "plain"; pill?: boolean; arrow?: string; className?: string }) {
  const cls = ["action", tone !== "red" ? tone : "", pill ? "pill" : "", className].filter(Boolean).join(" ");
  return (
    <Link href={href} className={cls}>
      <span>{children}</span>
      <span className="arrow" aria-hidden>{arrow}</span>
    </Link>
  );
}

export function PhotoBandWithHost({ src = IMAGES.hero }: { src?: StaticImageData }) {
  return (
    <section className="photo-band" aria-label="The studio">
      <Image src={src} alt="The studio lounge in front of the white cyclorama" sizes="100vw" placeholder="blur" />
      <div className="host-card">
        <div className="avatar" aria-hidden />
        <div>
          <p className="display-s">hosted by<br />Grant Baker</p>
          <p className="lead" style={{ marginTop: 13 }}>
            contact: <a href="mailto:grant@thebakery.com">grant@thebakery.com</a>
          </p>
        </div>
      </div>
    </section>
  );
}

export function PageShell({ children, header = "default" }: { children: ReactNode; header?: "default" | "red" | "overlay" }) {
  return (
    <>
      <SiteHeader variant={header} />
      <main id="main">{children}</main>
      <SiteFooter />
    </>
  );
}

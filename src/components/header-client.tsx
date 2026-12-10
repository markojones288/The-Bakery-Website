"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";

type NavItem = { href: string; label: string; color: string };

export function HeaderClient({ variant, nav }: { variant: "default" | "red" | "overlay"; nav: NavItem[] }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  // The header sticks to the top; once the page moves it slims down, and the see-through
  // header on the About photo turns solid so the nav stays readable over the content.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  useEffect(() => setOpen(false), [pathname]);
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => {
      document.removeEventListener("keydown", onKey);
      document.body.style.overflow = "";
    };
  }, [open]);

  const isActive = (href: string) => (href === "/" ? pathname === "/" : pathname.startsWith(href));

  return (
    <header className={`site-header ${variant === "default" ? "" : variant} ${scrolled ? "scrolled" : ""}`}>
      <a href="#main" className="sr-only">Skip to content</a>
      <div className="wrap bar">
        <Link href="/" aria-label="The Bakery home">
          <img className="logo" src="/brand/wordmark.svg" alt="the bakery" width={122} height={49} />
        </Link>
        <nav aria-label="Primary">
          <ul>
            {nav.map((n) => (
              <li key={n.href}>
                <Link href={n.href} aria-current={isActive(n.href) ? "page" : undefined}>{n.label}</Link>
              </li>
            ))}
          </ul>
        </nav>
        <Link href="/book" className="action cta">
          <span>Book / Contact</span>
          <span className="arrow" aria-hidden>↗</span>
        </Link>
        <button type="button" className="menu-btn" aria-expanded={open} aria-controls="site-menu" onClick={() => setOpen(true)}>
          Menu
        </button>
      </div>

      {open && (
        <div className="menu-overlay" id="site-menu" role="dialog" aria-modal="true" aria-label="Menu" onClick={(e) => e.target === e.currentTarget && setOpen(false)}>
          <button type="button" className="close" aria-label="Close menu" onClick={() => setOpen(false)}>
            <img src="/brand/close.svg" alt="" width={56} height={55} />
          </button>
          <ul>
            {[...nav, { href: "/book", label: "Book / Contact", color: "var(--bg)" }].map((n) => (
              <li key={n.href}>
                <Link href={n.href} style={{ background: n.color }} aria-current={isActive(n.href) ? "page" : undefined}>
                  {n.label.toLowerCase()}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      )}
    </header>
  );
}

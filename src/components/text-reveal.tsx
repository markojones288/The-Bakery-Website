"use client";

import { useEffect } from "react";

/** Headings and eyebrows that mask in (rise out from behind their own bottom edge). */
export const REVEAL_SELECTOR = "h1, h2, .eyebrow, .display-xl, .display-l";

/**
 * Site-wide "mask in" for headings. Mounted once in the root layout; the matching CSS is in
 * globals.css. A tiny inline script in <head> adds `reveal-on` before first paint so headings
 * never flash; elements are marked `data-reveal="in"` as they scroll into view, including
 * ones that mount later (booking steps, route changes).
 */
export function TextReveal() {
  useEffect(() => {
    const root = document.documentElement;
    (window as unknown as { __revealReady?: boolean }).__revealReady = true;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      root.classList.remove("reveal-on");
      return;
    }

    // Hidden headings are fully clipped, which IntersectionObserver counts as "not visible",
    // so positions are checked directly (cheap: a handful of rects, once per frame at most).
    const waiting = new Set<HTMLElement>();
    const reveal = (el: HTMLElement, i: number) => {
      waiting.delete(el);
      el.style.transitionDelay = `${Math.min(i, 4) * 90}ms`;
      el.dataset.reveal = "in";
      const done = (ev: TransitionEvent) => {
        if (ev.target !== el || ev.propertyName !== "transform") return;
        el.removeEventListener("transitionend", done);
        el.style.transitionDelay = "";
        el.dataset.reveal = "done";
      };
      el.addEventListener("transitionend", done);
    };
    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.94;
      const due: [HTMLElement, number][] = [];
      waiting.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) return; // not rendered (display: none)
        const top = r.top - r.height; // undo the hidden-state translateY(100%)
        if (top < limit && r.bottom > 0) due.push([el, top]);
      });
      // Stagger things that arrive together (eyebrow, then heading), top to bottom.
      due.sort((a, b) => a[1] - b[1]).forEach(([el], i) => reveal(el, i));
    };
    const schedule = () => { if (!frame) frame = requestAnimationFrame(check); };
    const io = { observe: (el: HTMLElement) => { waiting.add(el); schedule(); } };
    window.addEventListener("scroll", schedule, { passive: true });
    window.addEventListener("resize", schedule);

    const scan = (scope: ParentNode) => {
      const found = scope instanceof Element && scope.matches(REVEAL_SELECTOR) ? [scope, ...scope.querySelectorAll(REVEAL_SELECTOR)] : [...scope.querySelectorAll(REVEAL_SELECTOR)];
      found.forEach((el) => {
        const h = el as HTMLElement;
        if (h.dataset.reveal || h.closest(".site-header, [data-no-reveal]")) return;
        h.dataset.reveal = "wait";
        io.observe(h);
      });
    };
    scan(document);

    const mo = new MutationObserver((muts) => {
      for (const m of muts) m.addedNodes.forEach((n) => n.nodeType === 1 && scan(n as Element));
    });
    mo.observe(document.body, { childList: true, subtree: true });
    return () => {
      mo.disconnect();
      if (frame) cancelAnimationFrame(frame);
      window.removeEventListener("scroll", schedule);
      window.removeEventListener("resize", schedule);
    };
  }, []);
  return null;
}

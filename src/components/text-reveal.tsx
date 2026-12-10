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
      el.dataset.reveal = "in";
      const delay = Math.min(i, 4) * 90;
      const lines = splitLines(el);
      if (!lines) { el.dataset.reveal = "done"; return; }
      // Each line rises out of its own mask, one after another.
      const step = 85, dur = 900;
      lines.inners.forEach((span, n) => { span.style.transitionDelay = `${delay + n * step}ms`; });
      requestAnimationFrame(() => requestAnimationFrame(() => lines.layer.classList.add("rv-go")));
      window.setTimeout(() => {
        lines.cleanup();
        el.dataset.reveal = "done";
      }, delay + (lines.inners.length - 1) * step + dur + 60);
    };
    let frame = 0;
    const check = () => {
      frame = 0;
      const limit = window.innerHeight * 0.94;
      const due: [HTMLElement, number][] = [];
      waiting.forEach((el) => {
        const r = el.getBoundingClientRect();
        if (!r.width && !r.height) return; // not rendered (display: none)
        const top = r.top;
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

/**
 * Lays a temporary copy of the heading over it, split into its rendered lines, each in its own
 * mask. The heading's own nodes (React's) are never touched: it is only hidden while the copy
 * animates, and the copy is removed afterwards.
 */
function splitLines(el: HTMLElement): { layer: HTMLElement; inners: HTMLElement[]; cleanup: () => void } | null {
  const cs = getComputedStyle(el);
  if (cs.display === "none" || !el.textContent?.trim()) return null;
  const madeRelative = cs.position === "static";
  if (madeRelative) el.style.position = "relative";

  const layer = document.createElement("span");
  layer.className = "rv-lines";
  layer.setAttribute("aria-hidden", "true");
  layer.style.padding = cs.padding;
  layer.style.color = cs.color;

  // Words (and forced breaks) as measurable pieces, keeping inline elements like <em> whole.
  type Piece = { node: Node } | { br: true };
  const pieces: Piece[] = [];
  el.childNodes.forEach((n) => {
    if (n.nodeType === Node.TEXT_NODE) {
      (n.textContent || "").split(/\s+/).filter(Boolean).forEach((w) => pieces.push({ node: document.createTextNode(w) }));
    } else if (n.nodeName === "BR") pieces.push({ br: true });
    else if (n.nodeType === Node.ELEMENT_NODE && !(n as Element).classList.contains("rv-lines")) pieces.push({ node: n.cloneNode(true) });
  });
  const spans: (HTMLElement | null)[] = [];
  pieces.forEach((p, idx) => {
    if ("br" in p) { layer.appendChild(document.createElement("br")); spans.push(null); return; }
    const sp = document.createElement("span");
    sp.appendChild(p.node);
    layer.appendChild(sp);
    spans.push(sp);
    if (idx < pieces.length - 1 && !("br" in pieces[idx + 1])) layer.appendChild(document.createTextNode(" "));
  });
  el.appendChild(layer);

  // Group the words by the line they landed on.
  const groups: HTMLElement[][] = [];
  let lastTop = -Infinity;
  spans.forEach((sp) => {
    if (!sp) { lastTop = -Infinity; return; }
    const top = sp.offsetTop;
    if (Math.abs(top - lastTop) > 2 || !groups.length) { groups.push([]); }
    groups[groups.length - 1].push(sp);
    lastTop = top;
  });

  layer.textContent = "";
  const inners: HTMLElement[] = [];
  groups.forEach((g) => {
    const line = document.createElement("span");
    line.className = "rv-line";
    const inner = document.createElement("span");
    g.forEach((sp, k) => {
      if (k) inner.appendChild(document.createTextNode(" "));
      sp.childNodes.forEach((c) => inner.appendChild(c.cloneNode(true)));
    });
    line.appendChild(inner);
    layer.appendChild(line);
    inners.push(inner);
  });
  layer.classList.add("rv-built");

  return {
    layer,
    inners,
    cleanup: () => {
      layer.remove();
      if (madeRelative) el.style.position = "";
    },
  };
}

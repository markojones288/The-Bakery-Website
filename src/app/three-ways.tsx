"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type Matter from "matter-js";
import s from "./home.module.css";

type Way = { title: string; text: string; link: { label: string; href: string } };

// Resting tilt of each shape in the Figma design (degrees).
const TILT = [-7.95, 11.61, -10.47];

/**
 * "Three ways to use the bakery": the shapes fall in with gravity and can be dragged around.
 * Falls back to the static Figma layout on touch screens, small screens and reduced motion.
 */
export function ThreeWays({ ways }: { ways: Way[] }) {
  const arenaRef = useRef<HTMLDivElement>(null);
  const shapeRefs = useRef<(HTMLElement | null)[]>([]);

  useEffect(() => {
    const arena = arenaRef.current;
    if (!arena) return;
    const canPlay = window.matchMedia("(pointer: fine) and (min-width: 1100px) and (prefers-reduced-motion: no-preference)");
    let cleanup: (() => void) | null = null;
    let started = false;
    let cancelled = false;

    async function start() {
      if (started || cancelled || !canPlay.matches) return;
      started = true;
      const M = (await import("matter-js")).default;
      if (cancelled || !arena) return;
      cleanup = run(M, arena, shapeRefs.current.filter(Boolean) as HTMLElement[]);
    }

    const io = new IntersectionObserver((entries) => entries.some((e) => e.isIntersecting) && start(), { threshold: 0.25 });
    io.observe(arena);

    // Rebuild when the window size changes enough to matter.
    let resizeTimer: ReturnType<typeof setTimeout> | undefined;
    const onResize = () => {
      clearTimeout(resizeTimer);
      resizeTimer = setTimeout(() => {
        cleanup?.();
        cleanup = null;
        started = false;
        arena.classList.remove(s.physics);
        arena.parentElement?.classList.remove(s.waysPhysics);
        shapeRefs.current.forEach((el) => el && (el.style.transform = ""));
        const r = arena.getBoundingClientRect();
        if (r.top < window.innerHeight && r.bottom > 0) start();
      }, 250);
    };
    window.addEventListener("resize", onResize);

    return () => {
      cancelled = true;
      io.disconnect();
      window.removeEventListener("resize", onResize);
      clearTimeout(resizeTimer);
      cleanup?.();
    };
  }, []);

  return (
    <div ref={arenaRef} className={s.arena}>
      {ways.map((w, i) => (
        <article key={w.title} ref={(el) => { shapeRefs.current[i] = el; }} className={`${s.way} ${s[`way${i}`]}`}>
          <div className={s.wayInner}>
            <h3 className={s.wayTitle}>{w.title}</h3>
            <p className={s.wayText}>{w.text}</p>
            <Link href={w.link.href} className={s.wayLink} draggable={false}>{w.link.label}</Link>
          </div>
        </article>
      ))}
      <p className={s.dragHint} aria-hidden>drag the shapes around</p>
    </div>
  );
}

function run(M: typeof Matter, arena: HTMLElement, els: HTMLElement[]): () => void {
  const { Engine, Runner, Bodies, Composite, Mouse, MouseConstraint, Body, Events } = M;
  // The arena covers the whole pink section (heading included), so nothing masks the shapes.
  const section = arena.parentElement;
  section?.classList.add(styles.waysPhysics);
  arena.classList.add(styles.physics);
  const W = arena.clientWidth;
  const H = arena.clientHeight;
  const size = Math.min(540, W * 0.31, H * 0.78);
  const half = size / 2;

  const engine = Engine.create({ gravity: { x: 0, y: 1, scale: 0.0012 } });
  const opts = { restitution: 0.25, friction: 0.5, frictionAir: 0.012, density: 0.0016 };
  const xs = [W / 6, W / 2, (5 * W) / 6];
  const bodies = [
    // Start just above the pink section's top edge so they drop into view straight away.
    Bodies.circle(xs[0], -half - 10, half, opts),
    Bodies.rectangle(xs[1], -half - 110, size, size, opts),
    Bodies.rectangle(xs[2], -half - 210, size, size, { ...opts, chamfer: { radius: [half, 0, 0, half] } }),
  ];
  bodies.forEach((b, i) => Body.setAngle(b, (TILT[i] * Math.PI) / 180));

  const t = 400; // wall thickness
  const walls = [
    Bodies.rectangle(W / 2, H + t / 2, W * 3, t, { isStatic: true }),
    Bodies.rectangle(-t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
    Bodies.rectangle(W + t / 2, H / 2 - H, t, H * 4, { isStatic: true }),
    Bodies.rectangle(W / 2, -H * 2.5, W * 3, t, { isStatic: true }),
  ];
  Composite.add(engine.world, [...bodies, ...walls]);

  // Drag with the mouse, without hijacking page scrolling.
  const mouse = Mouse.create(arena);
  const m = mouse as unknown as { mousewheel: EventListener; element: HTMLElement };
  m.element.removeEventListener("wheel", m.mousewheel);
  m.element.removeEventListener("mousewheel", m.mousewheel);
  m.element.removeEventListener("DOMMouseScroll", m.mousewheel);
  const drag = MouseConstraint.create(engine, { mouse, constraint: { stiffness: 0.18, damping: 0.1 } });
  Composite.add(engine.world, drag);

  // A click that was really a drag shouldn't follow the link inside the shape.
  let downAt: { x: number; y: number } | null = null;
  let dragged = false;
  const onDown = (e: MouseEvent) => { downAt = { x: e.clientX, y: e.clientY }; dragged = false; };
  const onMove = (e: MouseEvent) => { if (downAt && Math.hypot(e.clientX - downAt.x, e.clientY - downAt.y) > 6) dragged = true; };
  const onClick = (e: MouseEvent) => { if (dragged) { e.preventDefault(); e.stopPropagation(); } downAt = null; };
  arena.addEventListener("mousedown", onDown);
  window.addEventListener("mousemove", onMove);
  arena.addEventListener("click", onClick, true);
  Events.on(drag, "startdrag", () => arena.classList.add(styles.grabbing));
  Events.on(drag, "enddrag", () => arena.classList.remove(styles.grabbing));

  els.forEach((el) => {
    el.style.width = `${size}px`;
    el.style.height = `${size}px`;
  });

  const runner = Runner.create();
  Runner.run(runner, engine);
  let raf = 0;
  const draw = () => {
    bodies.forEach((b, i) => {
      const el = els[i];
      if (el) el.style.transform = `translate(${b.position.x - half}px, ${b.position.y - half}px) rotate(${b.angle}rad)`;
    });
    raf = requestAnimationFrame(draw);
  };
  draw();

  return () => {
    cancelAnimationFrame(raf);
    Runner.stop(runner);
    Composite.clear(engine.world, false);
    Engine.clear(engine);
    const me = mouse as unknown as Record<string, EventListener> & { element: HTMLElement };
    for (const [ev, fn] of [["mousemove", "mousemove"], ["mousedown", "mousedown"], ["mouseup", "mouseup"], ["touchmove", "mousemove"], ["touchstart", "mousedown"], ["touchend", "mouseup"]] as const) {
      me.element.removeEventListener(ev, me[fn]);
    }
    arena.classList.remove(styles.physics, styles.grabbing);
    section?.classList.remove(styles.waysPhysics);
    arena.removeEventListener("mousedown", onDown);
    window.removeEventListener("mousemove", onMove);
    arena.removeEventListener("click", onClick, true);
    els.forEach((el) => {
      el.style.width = "";
      el.style.height = "";
      el.style.transform = "";
    });
  };
}

const styles = s;

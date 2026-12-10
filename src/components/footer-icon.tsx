"use client";

import { useEffect, useMemo, useRef, useState } from "react";

/**
 * Footer logo: the B drawn as two real 3D blocks (rounded "D" prisms with dotted sides).
 * On hover each block turns a full circle about its own vertical axis, in opposite
 * directions (bottom first, top a beat later), and lands back in the resting pose.
 * Geometry and timing follow the reference "B logo spin" animation.
 */

type V3 = [number, number, number];
type Params = {
  dotR: number; dotScale: number; bottomAngle: number; topAngle: number; topShift: number;
  pitch: number; orbit: number; roll: number; round: number; width: number; depth: number;
  spinBottom?: number; spinTop?: number; frame?: Frame;
};
type Frame = { cx: number; cy: number; sc: number };
type Shape = { d: string; kind: "side" | "front" | "line" };

const BASE: Params = {
  dotR: 4.8, dotScale: 2, bottomAngle: -21, topAngle: 12, topShift: -0.05,
  pitch: 23, orbit: 9, roll: 0, round: 1, width: 0.78, depth: 0.58,
};

function buildMark(p: Params): { shapes: Shape[]; frame: Frame } {
  const rad = (d: number) => (d * Math.PI) / 180;
  const w = p.width, h = 0.68, D = p.depth;
  const r = Math.max(0.02, Math.min(h / 2, (p.round * h) / 2));
  const n = 32;
  // Outline of one block's face: flat left side, rounded right side.
  const raw: [number, number][] = [[0, 0], [w - r, 0]];
  for (let i = 1; i < n; i++) { const a = -Math.PI / 2 + ((Math.PI / 2) * i) / n; raw.push([w - r + r * Math.cos(a), r + r * Math.sin(a)]); }
  raw.push([w, r], [w, h - r]);
  for (let i = 1; i < n; i++) { const a = ((Math.PI / 2) * i) / n; raw.push([w - r + r * Math.cos(a), h - r + r * Math.sin(a)]); }
  raw.push([w - r, h], [0, h]);
  const P: [number, number][] = [];
  raw.forEach((q) => { const l = P[P.length - 1]; if (!l || Math.hypot(q[0] - l[0], q[1] - l[1]) > 1e-9) P.push(q); });
  const N = P.length;

  const cp = Math.cos(rad(p.pitch)), sp = Math.sin(rad(p.pitch));
  const co = Math.cos(rad(p.orbit)), so = Math.sin(rad(p.orbit));
  const cr = Math.cos(rad(p.roll)), sr = Math.sin(rad(p.roll));
  const cam = (v: V3): V3 => {
    const o: V3 = [v[0] * co + v[2] * so, v[1], -v[0] * so + v[2] * co];
    const pi: V3 = [o[0], o[1] * cp - o[2] * sp, o[1] * sp + o[2] * cp];
    return [pi[0] * cr - pi[1] * sr, pi[0] * sr + pi[1] * cr, pi[2]];
  };

  const blocks = ([[p.bottomAngle + (p.spinBottom || 0), [0, 0, 0]], [p.topAngle + (p.spinTop || 0), [p.topShift, h, 0]]] as [number, V3][]).map(([yaw, pos]) => {
    const c = Math.cos(rad(yaw)), s = Math.sin(rad(yaw));
    const R = (v: V3): V3 => cam([v[0] * c + v[2] * s, v[1], -v[0] * s + v[2] * c]);
    const off = cam(pos);
    const tf = (x: number, y: number, z: number): V3 => { const q = R([x - w / 2, y, z + D / 2]); return [q[0] + off[0], q[1] + off[1], q[2] + off[2]]; };
    const F = P.map((q) => tf(q[0], q[1], 0)), B = P.map((q) => tf(q[0], q[1], -D));
    const S = P.map((_, i) => {
      const j = (i + 1) % N, dx = P[j][0] - P[i][0], dy = P[j][1] - P[i][1], L = Math.hypot(dx, dy);
      const ln: V3 = [dy / L, -dx / L, 0];
      return { i, j, ln, vis: R(ln)[2] > 1e-6 };
    });
    const capVis = R([0, 0, 1])[2] > 0;
    return { F, B, S, near: capVis ? F : B, far: capVis ? B : F };
  });

  let frame = p.frame;
  if (!frame) {
    let x0 = Infinity, x1 = -Infinity, y0 = Infinity, y1 = -Infinity;
    blocks.forEach((b) => [...b.F, ...b.B].forEach((q) => { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); y0 = Math.min(y0, -q[1]); y1 = Math.max(y1, -q[1]); }));
    const span = Math.max(x1 - x0, y1 - y0) * 1.12;
    frame = { cx: (x0 + x1) / 2, cy: (y0 + y1) / 2, sc: 1000 / span };
  }
  const { cx, cy, sc } = frame;
  const pt = (q: V3) => ((q[0] - cx) * sc + 500).toFixed(1) + " " + ((-q[1] - cy) * sc + 500).toFixed(1);

  const shapes: Shape[] = [];
  blocks.forEach((b) => {
    const { F, B, S, near, far } = b;
    const vis = S.map((s) => s.vis);
    if (vis.every(Boolean)) return;
    let k = 0; while (vis[k]) k = (k + 1) % N;
    const runs: number[][] = []; let cur: number[] | null = null;
    for (let t = 0; t < N; t++) { const e = (k + 1 + t) % N; if (vis[e]) (cur = cur || []).push(e); else if (cur) { runs.push(cur); cur = null; } }
    if (cur) runs.push(cur);
    const lines: string[] = [];
    runs.forEach((run) => {
      const vs = [S[run[0]].i, ...run.map((e) => S[e].j)];
      shapes.push({ kind: "side", d: "M" + vs.map((v) => pt(F[v])).join(" L") + " L" + vs.slice().reverse().map((v) => pt(B[v])).join(" L") + "Z" });
      lines.push("M" + pt(near[vs[0]]) + " L" + vs.map((v) => pt(far[v])).join(" L") + " L" + pt(near[vs[vs.length - 1]]));
    });
    for (let e = 0; e < N; e++) {
      const a = S[(e - 1 + N) % N], bb = S[e];
      if (a.vis && bb.vis && a.ln[0] * bb.ln[0] + a.ln[1] * bb.ln[1] < 0.9) lines.push("M" + pt(F[bb.i]) + " L" + pt(B[bb.i]));
    }
    const front = "M" + near.map(pt).join(" L") + "Z";
    shapes.push({ kind: "front", d: front }, { kind: "line", d: front });
    lines.forEach((d) => shapes.push({ kind: "line", d }));
  });
  return { shapes, frame };
}

const seg = (t: number, a: number, b: number) => Math.min(1, Math.max(0, (t - a) / (b - a)));
const eio = (x: number) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
const TURN = 0.8; // seconds per block
const LAG = 0.096; // top block starts this much after the bottom one

function render(spinBottom: number, spinTop: number, frame: Frame) {
  return buildMark({ ...BASE, spinBottom, spinTop, frame }).shapes
    .map((sh) =>
      sh.kind === "side" ? `<path d="${sh.d}" fill="url(#bakery-dots)"/>`
      : sh.kind === "front" ? `<path d="${sh.d}" class="bk-face"/>`
      : `<path d="${sh.d}" class="bk-line"/>`
    )
    .join("");
}

export function FooterIcon() {
  const frame = useMemo(() => buildMark(BASE).frame, []);
  const rest = useMemo(() => render(0, 0, frame), [frame]);
  const gRef = useRef<SVGGElement>(null);
  const raf = useRef(0);
  const [spinning, setSpinning] = useState(false);

  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  const spin = () => {
    if (spinning || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    setSpinning(true);
    const start = performance.now();
    const step = (now: number) => {
      const t = (now - start) / 1000;
      const ab = 360 * eio(seg(t, 0, TURN));
      const at = -360 * eio(seg(t, LAG, LAG + TURN));
      if (gRef.current) gRef.current.innerHTML = render(ab % 360, at % 360, frame);
      if (t < LAG + TURN) raf.current = requestAnimationFrame(step);
      else { if (gRef.current) gRef.current.innerHTML = rest; setSpinning(false); }
    };
    raf.current = requestAnimationFrame(step);
  };

  return (
    <svg className="icon bakery-icon" viewBox="0 0 1000 1000" width={105} height={105} aria-hidden onMouseEnter={spin}>
      <defs>
        <pattern id="bakery-dots" patternUnits="userSpaceOnUse" width="18" height="18" patternTransform="scale(2)">
          <rect width="18" height="18" className="bk-face" />
          <circle cx="9" cy="9" r="4.8" className="bk-ink" />
        </pattern>
      </defs>
      <g ref={gRef} dangerouslySetInnerHTML={{ __html: rest }} />
    </svg>
  );
}

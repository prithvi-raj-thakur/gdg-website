"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import type { GrowthSeriesItem } from "@/lib/auth";
import { MONTHS } from "../data";
import { kf, monotone } from "../utils";

interface GrowthChartProps {
  growthKey: "month" | "year" | "lifetime";
  theme: "light" | "dark";
  animateSignal: number;
  series?: GrowthSeriesItem | null;
}

export function GrowthChart({
  growthKey,
  theme,
  animateSignal,
  series = null,
}: GrowthChartProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const tipRef = useRef<HTMLDivElement>(null);
  const [size, setSize] = useState<{ w: number; h: number }>({ w: 0, h: 250 });

  const labels = useMemo(
    () => (series?.labels?.length ? series.labels : MONTHS),
    [series]
  );
  const d1 = useMemo(
    () => (series?.members?.length ? series.members : labels.map(() => 0)),
    [series, labels]
  );
  const d2 = useMemo(
    () =>
      series?.registrations?.length
        ? series.registrations
        : labels.map(() => 0),
    [series, labels]
  );

  const defaultIdx = Math.max(0, labels.length - 1);
  const [sel, setSel] = useState<{ key: string; idx: number }>({
    key: growthKey,
    idx: defaultIdx,
  });
  const activeIdx =
    sel.key === growthKey
      ? Math.min(sel.idx, Math.max(0, labels.length - 1))
      : defaultIdx;
  const prevSignalRef = useRef<number>(0);

  useEffect(() => {
    const measure = () => {
      const box = boxRef.current;
      if (!box || !box.clientWidth) return;
      setSize({ w: box.clientWidth, h: box.clientHeight || 250 });
    };
    measure();
    const ro = new ResizeObserver(measure);
    if (boxRef.current) ro.observe(boxRef.current);
    window.addEventListener("resize", measure);
    return () => {
      ro.disconnect();
      window.removeEventListener("resize", measure);
    };
  }, []);

  const W = size.w;
  const H = size.h || 250;
  const L = 38;
  const R = 14;
  const T = 30;
  const Bt = 28;
  const n = Math.max(2, labels.length);

  const rawMax = Math.max(1, ...d1, ...d2);
  const stepUnit = rawMax <= 8 ? 2 : Math.ceil(rawMax / 4);
  const max = Math.max(4, stepUnit * 4);
  const ticks = [0, stepUnit, stepUnit * 2, stepUnit * 3, max];

  const X = (i: number) =>
    labels.length <= 1 ? (W - L - R) / 2 + L : L + ((W - L - R) * i) / (n - 1);
  const Y = (v: number) => T + (H - T - Bt) * (1 - v / max);

  const gpts: Array<[number, number]> =
    W > 0 ? d1.map((v, i) => [X(i), Y(v)]) : [];
  const gp2: Array<[number, number]> =
    W > 0 ? d2.map((v, i) => [X(i), Y(v)]) : [];
  const base = H - Bt;
  const l1 = gpts.length ? monotone(gpts) : "";
  const l2 = gp2.length ? monotone(gp2) : "";
  const area = gpts.length
    ? `${l1} L${gpts[gpts.length - 1][0]},${base} L${gpts[0][0]},${base} Z`
    : "";
  const p = gpts[activeIdx] || [L, base];
  const q = gp2[activeIdx] || [L, base];

  useLayoutEffect(() => {
    if (!W) return;
    const box = boxRef.current;
    const tip = tipRef.current;
    const xAt = (i: number) =>
      labels.length <= 1 ? (W - L - R) / 2 + L : L + ((W - L - R) * i) / (n - 1);
    const yAt = (v: number) => T + (H - T - Bt) * (1 - v / max);
    const val = d1[activeIdx];
    const regVal = d2[activeIdx] ?? 0;
    if (!box || !tip || val === undefined) return;
    const pt: [number, number] = [xAt(activeIdx), yAt(val)];
    const qt: [number, number] = [xAt(activeIdx), yAt(regVal)];
    const b = (box.clientHeight || 250) - 28;
    const tw = tip.offsetWidth;
    const th = tip.offsetHeight;
    const x = Math.max(2, Math.min(pt[0] - tw / 2, W - tw - 2));
    const y = Math.max(0, pt[1] - th - 16);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const mv = (el: Element | null, vars: gsap.TweenVars) => {
      if (!el) return;
      if (!reduce) {
        gsap.to(el, { duration: 0.45, ease: "power3.out", overwrite: "auto", ...vars });
      } else {
        gsap.set(el, vars);
      }
    };
    mv(tip, { x, y });
    mv(box.querySelector(".cg-guide"), {
      attr: { x: pt[0] - 0.75, y: pt[1], height: Math.max(0, b - pt[1]) },
    });
    mv(box.querySelector(".cg-act"), { attr: { cx: pt[0], cy: pt[1] } });
    mv(box.querySelector(".cg-halo"), { attr: { cx: pt[0], cy: pt[1] } });
    mv(box.querySelector(".cg-pt2a"), { attr: { cx: qt[0], cy: qt[1] } });
  }, [activeIdx, W, H, growthKey, theme, d1, d2, labels.length, max, n]);

  useEffect(() => {
    if (!W) return;
    if (animateSignal === 0 || animateSignal === prevSignalRef.current) return;
    prevSignalRef.current = animateSignal;
    const box = boxRef.current;
    const tip = tipRef.current;
    if (!box) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    gsap.from(box.querySelectorAll(".cg-axis"), {
      opacity: 0,
      duration: 0.8,
      stagger: 0.02,
      delay: 0.1,
    });
    gsap.from(box.querySelectorAll(".cg-grid"), {
      opacity: 0,
      duration: 0.8,
      stagger: 0.06,
    });
    [".cg-line", ".cg-line2"].forEach((selClass, k) => {
      const pth = box.querySelector(selClass) as SVGPathElement | null;
      if (!pth) return;
      const len = Math.ceil(pth.getTotalLength());
      gsap.fromTo(
        pth,
        { strokeDasharray: len, strokeDashoffset: len },
        {
          strokeDashoffset: 0,
          duration: 1.5,
          delay: k * 0.22,
          ease: "power2.inOut",
          onComplete: () => {
            gsap.set(pth, { clearProps: "strokeDasharray,strokeDashoffset" });
          },
        }
      );
    });
    const gclipr = box.querySelector("#gclipr");
    if (gclipr) {
      gsap.fromTo(
        gclipr,
        { attr: { width: 0 } },
        { attr: { width: W }, duration: 1.5, ease: "power2.inOut" }
      );
    }
    gsap.from(box.querySelectorAll(".cg-pt"), {
      scale: 0,
      transformOrigin: "50% 50%",
      duration: 0.6,
      stagger: 0.1,
      delay: 0.3,
      ease: "back.out(2.4)",
    });
    gsap.from(box.querySelectorAll(".cg-act, .cg-halo, .cg-pt2a, .cg-guide"), {
      opacity: 0,
      duration: 0.7,
      delay: 1.2,
    });
    if (tip) {
      gsap.from(tip, { opacity: 0, y: "+=8", duration: 0.7, delay: 1.1 });
    }
  }, [animateSignal, W]);

  return (
    <div
      id="growth"
      ref={boxRef}
      onPointerMove={(e) => {
        if (!gpts.length || !boxRef.current) return;
        const r = boxRef.current.getBoundingClientRect();
        const x = e.clientX - r.left;
        let best = 0;
        let bd = 1e9;
        gpts.forEach((pt, i) => {
          const dd = Math.abs(pt[0] - x);
          if (dd < bd) {
            bd = dd;
            best = i;
          }
        });
        if (best !== activeIdx) setSel({ key: growthKey, idx: best });
      }}
    >
      {W > 0 && (
        <>
          <svg viewBox={`0 0 ${W} ${H}`} width={W} height={H}>
            <defs>
              <linearGradient id="cga" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0"
                  style={{ stopColor: "var(--accent)", stopOpacity: 0.17 }}
                />
                <stop
                  offset="1"
                  style={{ stopColor: "var(--accent)", stopOpacity: 0 }}
                />
              </linearGradient>
              <linearGradient id="cgg" x1="0" y1="0" x2="0" y2="1">
                <stop
                  offset="0"
                  style={{ stopColor: "var(--accent)", stopOpacity: 0.55 }}
                />
                <stop
                  offset="1"
                  style={{ stopColor: "var(--accent)", stopOpacity: 0 }}
                />
              </linearGradient>
              <clipPath id="gclip">
                <rect id="gclipr" x="0" y="0" width={W} height={H} />
              </clipPath>
            </defs>
            {ticks.map((v) => {
              const y = Y(v);
              return (
                <React.Fragment key={v}>
                  <line className="cg-grid" x1={L} x2={W - R} y1={y} y2={y} />
                  <text
                    className="cg-axis gy"
                    x={L - 10}
                    y={y + 3.5}
                    textAnchor="end"
                  >
                    {kf(v)}
                  </text>
                </React.Fragment>
              );
            })}
            {labels.map((m, i) => (
              <text
                key={`${m}-${i}`}
                className="cg-axis gx"
                x={X(i)}
                y={H - 8}
                textAnchor="middle"
              >
                {m}
              </text>
            ))}
            <g clipPath="url(#gclip)">
              <path d={area} fill="url(#cga)" />
            </g>
            <path className="cg-line2" d={l2} />
            <path className="cg-line" d={l1} />
            {gpts.map((pt, i) => (
              <circle key={i} className="cg-pt" cx={pt[0]} cy={pt[1]} r="3" />
            ))}
            <rect
              className="cg-guide"
              x={p[0] - 0.75}
              y={p[1]}
              width="1.5"
              height={Math.max(0, base - p[1])}
              fill="url(#cgg)"
            />
            <circle className="cg-pt2 cg-pt2a" cx={q[0]} cy={q[1]} r="4" />
            <circle className="cg-halo" cx={p[0]} cy={p[1]} r="12" />
            <circle className="cg-act" cx={p[0]} cy={p[1]} r="5.5" />
          </svg>
          <div className="gtip" id="gtip" ref={tipRef}>
            {labels[activeIdx]} • {kf(d1[activeIdx] ?? 0)} members · {kf(d2[activeIdx] ?? 0)} reg
          </div>
        </>
      )}
    </div>
  );
}

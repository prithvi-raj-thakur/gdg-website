"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

interface FanGaugeProps {
  id?: string;
  pct: number;
  className?: string;
  animateSignal?: number;
}

export function FanGauge({ id, pct, className = "", animateSignal = 0 }: FanGaugeProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const N = 30;
  const a0 = -105;
  const step = 210 / (N - 1);
  const on = Math.round((pct / 100) * N);
  const lerp = (a: number, b: number, t: number) => Math.round(a + (b - a) * t);

  const segments = Array.from({ length: N }, (_, i) => {
    const t = i / (N - 1);
    let c: [number, number, number];
    if (t < 0.55) {
      const u = t / 0.55;
      c = [lerp(26, 61, u), lerp(79, 123, u), lerp(214, 255, u)];
    } else {
      const u2 = (t - 0.55) / 0.45;
      c = [lerp(61, 157, u2), lerp(123, 194, u2), 255];
    }
    const isOn = i < on;
    return {
      isOn,
      transform: `rotate(${(a0 + i * step).toFixed(2)} 70 70)`,
      stroke: isOn ? `rgb(${c.join(",")})` : undefined,
    };
  });

  useEffect(() => {
    if (!animateSignal) return;
    const box = boxRef.current;
    if (!box) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;
    const all = box.querySelectorAll(".gseg");
    const onEls = box.querySelectorAll(".gseg.on");
    const line2 = getComputedStyle(document.documentElement).getPropertyValue("--line-2").trim();
    gsap.from(all, { opacity: 0, duration: 0.45, stagger: 0.014, ease: "none" });
    gsap.from(onEls, {
      stroke: line2,
      duration: 0.4,
      stagger: 1.4 / Math.max(onEls.length, 1),
      delay: 0.3,
      ease: "none",
    });
    const numEl = box.querySelector("[data-count]") as HTMLElement | null;
    if (numEl && id === "donutRing") {
      const o = { v: 0 };
      numEl.textContent = "0%";
      gsap.to(o, {
        v: pct,
        duration: 1.6,
        ease: "power3.inOut",
        onUpdate: () => {
          numEl.textContent = `${Math.round(o.v)}%`;
        },
      });
    }
  }, [animateSignal, pct, id]);

  return (
    <div id={id} ref={boxRef} className={`gauge ${className}`.trim()}>
      <svg viewBox="0 6 140 100">
        {segments.map((seg, i) => (
          <line
            key={i}
            className={`gseg${seg.isOn ? " on" : ""}`}
            x1="70"
            y1="12"
            x2="70"
            y2="32"
            transform={seg.transform}
            style={seg.stroke ? { stroke: seg.stroke } : undefined}
          />
        ))}
      </svg>
      <div className="mid">
        <b className="num" data-count={pct} data-suf="%">
          {pct}%
        </b>
      </div>
    </div>
  );
}

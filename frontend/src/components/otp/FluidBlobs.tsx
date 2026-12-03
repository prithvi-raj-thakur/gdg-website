"use client";

import * as React from "react";
import { useEffect, useRef, useState } from "react";
import gsap from "gsap";

export type BlobOrigin = { x: number; y: number };

export type BlobMargin =
  | number
  | { top?: number; right?: number; bottom?: number; left?: number };

export type FluidBlobsProps = {
  colors?: string[];
  lightColors?: string[];
  darkColors?: string[];
  sizes?: number | number[];
  blur?: number;
  origins?: BlobOrigin[];
  margin?: BlobMargin;
  className?: string;
};

type BlobConfig = {
  size: number;
  stiffness: number;
  damping: number;
  driftX: { freq: number; amp: number; phase: number };
  driftY: { freq: number; amp: number; phase: number };
  pulse: { duration: number; delay: number };
};

function blobConfig(i: number, overrideSize?: number): BlobConfig {
  const stiffnesses = [75, 38, 20, 55, 45, 30, 60];
  const dampings = [22, 16, 11, 19, 14, 12, 20];
  const defaultSiz = [250, 210, 230, 180, 210, 190, 230];
  const driftFreqs = [800, 1000, 1600, 520, 1100, 700, 1300];
  const driftAmps = [26, 30, 20, 32, 24, 28, 18];
  const driftPhases = [0, 2.1, 4.5, 1.8, 3.3, 5.2, 0.9];
  const pulseDurs = [3.2, 4.1, 3.7, 4.8, 3.5, 4.4, 3.9];
  const pulseDelay = [0, 0.6, 1.1, 1.8, 0.3, 1.4, 0.9];
  const j = i % 7;

  return {
    size: overrideSize ?? defaultSiz[j],
    stiffness: stiffnesses[j],
    damping: dampings[j],
    driftX: { freq: driftFreqs[j], amp: driftAmps[j], phase: driftPhases[j] },
    driftY: {
      freq: driftFreqs[(j + 3) % 7],
      amp: driftAmps[(j + 2) % 7],
      phase: driftPhases[(j + 4) % 7],
    },
    pulse: { duration: pulseDurs[j], delay: pulseDelay[j] },
  };
}

// Royal-blue dark palette aligned with design.md §6.1 & §6.3
const DEFAULT_BLUE_DARK = ["#144ccd", "#1f55e0", "#4a86ff", "#0b1020"];

export function FluidBlobs({
  colors,
  darkColors,
  sizes,
  blur = 52,
  origins,
  margin = 0,
  className,
}: FluidBlobsProps) {
  const resolvedColors = colors ?? darkColors ?? DEFAULT_BLUE_DARK;
  const containerRef = useRef<HTMLDivElement>(null);
  const [containerSize, setContainerSize] = useState({ w: 420, h: 190 });
  const pointerRef = useRef({ x: 210, y: 95, inside: false });

  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const measure = () => {
      if (el.offsetWidth > 0 && el.offsetHeight > 0) {
        setContainerSize({ w: el.offsetWidth, h: el.offsetHeight });
      }
    };
    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, []);

  useEffect(() => {
    const onMove = (e: MouseEvent) => {
      const el = containerRef.current;
      if (!el) return;
      const rect = el.getBoundingClientRect();

      const mt = typeof margin === "number" ? margin : (margin.top ?? 0);
      const mr = typeof margin === "number" ? margin : (margin.right ?? 0);
      const mb = typeof margin === "number" ? margin : (margin.bottom ?? 0);
      const ml = typeof margin === "number" ? margin : (margin.left ?? 0);

      const inside =
        e.clientX >= rect.left - ml &&
        e.clientX <= rect.right + mr &&
        e.clientY >= rect.top - mt &&
        e.clientY <= rect.bottom + mb;

      pointerRef.current.inside = inside;
      if (inside) {
        pointerRef.current.x = e.clientX - rect.left;
        pointerRef.current.y = e.clientY - rect.top;
      }
    };

    window.addEventListener("mousemove", onMove, { passive: true });
    return () => window.removeEventListener("mousemove", onMove);
  }, [margin]);

  return (
    <div
      ref={containerRef}
      className={["otp-blobs-container", className].filter(Boolean).join(" ")}
      aria-hidden="true"
    >
      {resolvedColors.map((color, i) => {
        const overrideSize = Array.isArray(sizes)
          ? sizes[i]
          : typeof sizes === "number"
            ? sizes
            : undefined;
        return (
          <BlobLayer
            key={i}
            color={color}
            config={blobConfig(i, overrideSize)}
            pointerRef={pointerRef}
            blur={blur}
            origin={origins?.[i]}
            containerW={containerSize.w}
            containerH={containerSize.h}
          />
        );
      })}
    </div>
  );
}

type BlobLayerProps = {
  color: string;
  config: BlobConfig;
  pointerRef: React.RefObject<{ x: number; y: number; inside: boolean }>;
  blur: number;
  origin?: BlobOrigin;
  containerW: number;
  containerH: number;
};

function BlobLayer({
  color,
  config,
  pointerRef,
  blur,
  origin,
  containerW,
  containerH,
}: BlobLayerProps) {
  const elRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;

    const { size, stiffness, damping, driftX, driftY, pulse } = config;
    const ox = origin ? (origin.x / 100) * containerW : containerW / 2;
    const oy = origin ? (origin.y / 100) * containerH : containerH / 2;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    let px = ox;
    let py = oy;
    let vx = 0;
    let vy = 0;

    gsap.set(el, {
      x: ox - size / 2,
      y: oy - size / 2,
      opacity: 0.78,
      scale: 1,
    });

    if (reduce) return;

    const pulseTween = gsap.to(el, {
      scale: 1.15,
      opacity: 0.9,
      duration: pulse.duration * 0.5,
      delay: pulse.delay,
      repeat: -1,
      yoyo: true,
      ease: "sine.inOut",
    });

    const startTime = performance.now();
    let lastTime = startTime;
    let rafId = 0;

    const tick = (now: number) => {
      const dt = Math.min((now - lastTime) / 1000, 0.04);
      lastTime = now;
      const elapsed = now - startTime;

      const targetX = pointerRef.current.inside ? pointerRef.current.x : ox;
      const targetY = pointerRef.current.inside ? pointerRef.current.y : oy;

      const ax = (targetX - px) * stiffness - vx * damping;
      const ay = (targetY - py) * stiffness - vy * damping;

      vx += ax * dt;
      vy += ay * dt;
      px += vx * dt;
      py += vy * dt;

      const dx = Math.sin(elapsed / driftX.freq + driftX.phase) * driftX.amp;
      const dy = Math.cos(elapsed / driftY.freq + driftY.phase) * driftY.amp;

      el.style.left = `${px + dx - size / 2}px`;
      el.style.top = `${py + dy - size / 2}px`;
      el.style.transform = el.style.transform || "translateZ(0)";

      rafId = requestAnimationFrame(tick);
    };

    // Keep position driven by left/top while pulse drives GSAP scale/opacity cleanly
    gsap.set(el, { x: 0, y: 0 });
    el.style.left = `${ox - size / 2}px`;
    el.style.top = `${oy - size / 2}px`;
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      pulseTween.kill();
    };
  }, [config, pointerRef, origin, containerW, containerH]);

  return (
    <div
      ref={elRef}
      className="otp-blob-item"
      style={{
        width: config.size,
        height: config.size,
        background: color,
        filter: `blur(${blur}px)`,
      }}
    />
  );
}

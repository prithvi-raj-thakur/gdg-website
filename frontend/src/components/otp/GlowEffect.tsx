"use client";

import * as React from "react";
import { useEffect, useRef } from "react";
import gsap from "gsap";

export type GlowEffectProps = {
  className?: string;
  style?: React.CSSProperties;
  colors?: string[];
  mode?: "rotate" | "pulse" | "breathe" | "colorShift" | "flowHorizontal" | "static";
  blur?: number | "softest" | "soft" | "medium" | "strong" | "stronger" | "strongest" | "none";
  scale?: number;
  duration?: number;
};

const DEFAULT_BLUE_GLOW = ["#144ccd", "#7ea4ff", "#070a16", "#3d7bff", "#144ccd"];

const BLUR_PX: Record<string, number> = {
  softest: 2,
  soft: 4,
  medium: 12,
  strong: 16,
  stronger: 24,
  strongest: 28,
  none: 0,
};

export function GlowEffect({
  className,
  style,
  colors = DEFAULT_BLUE_GLOW,
  mode = "rotate",
  blur = "strong",
  scale = 1,
  duration = 6,
}: GlowEffectProps) {
  const rotatorRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = rotatorRef.current;
    if (!el) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      if (mode === "rotate") {
        gsap.to(el, {
          rotation: 360,
          duration,
          repeat: -1,
          ease: "none",
        });
      } else if (mode === "pulse") {
        gsap.to(el, {
          scale: scale * 1.08,
          opacity: 0.85,
          duration: duration * 0.5,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      } else if (mode === "breathe") {
        gsap.to(el, {
          scale: scale * 1.04,
          duration: duration * 0.6,
          repeat: -1,
          yoyo: true,
          ease: "sine.inOut",
        });
      }
    }, rotatorRef);

    return () => ctx.revert();
  }, [mode, duration, scale]);

  const blurValue = typeof blur === "number" ? blur : (BLUR_PX[blur] ?? 16);

  const background =
    mode === "static" || mode === "flowHorizontal"
      ? `linear-gradient(120deg, ${colors.join(", ")})`
      : mode === "pulse" || mode === "breathe"
        ? `radial-gradient(circle at 50% 50%, ${colors.join(", ")})`
        : `conic-gradient(from 0deg at 50% 50%, ${colors.join(", ")})`;

  return (
    <div
      className={["otp-glow-effect", className].filter(Boolean).join(" ")}
      style={{
        transform: `scale(${scale}) translateZ(0)`,
        filter: blurValue > 0 ? `blur(${blurValue}px)` : undefined,
        ...style,
      }}
      aria-hidden="true"
    >
      <div
        ref={rotatorRef}
        className="otp-glow-rotator"
        style={{ background }}
      />
    </div>
  );
}

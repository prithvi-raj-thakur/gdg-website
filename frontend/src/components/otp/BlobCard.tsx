"use client";

import * as React from "react";
import { useRef } from "react";
import { FluidBlobs } from "./FluidBlobs";
import { GlowEffect } from "./GlowEffect";

export interface BlobCardProps {
  header?: React.ReactNode;
  children?: React.ReactNode;
  headerHeight?: number;
  darkColors?: string[];
  glowColors?: string[];
  className?: string;
}
// check ui 
// Royal-blue dark gradient palette matching design.md §6.1 & §6.3
const DEFAULT_BLUE_BLOBS = ["#144ccd", "#1f55e0", "#6694ff", "#0b1020"];
const DEFAULT_BLUE_GLOW = ["#144ccd", "#7ea4ff", "#070a16", "#3d7bff", "#144ccd"];

export function BlobCard({
  header,
  children,
  headerHeight = 190,
  darkColors = DEFAULT_BLUE_BLOBS,
  glowColors = DEFAULT_BLUE_GLOW,
  className,
}: BlobCardProps) {
  const spotRef = useRef<HTMLDivElement>(null);
  const cardRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    const card = cardRef.current;
    const spot = spotRef.current;
    if (!card || !spot) return;
    const rect = card.getBoundingClientRect();
    const x = e.clientX - rect.left - 260;
    const y = e.clientY - rect.top - 260;
    spot.style.transform = `translate3d(${x}px, ${y}px, 0)`;
  };

  return (
    <div className={["otp-blob-card-wrap", className].filter(Boolean).join(" ")}>
      <div className="otp-blob-card-glow-ring" aria-hidden="true">
        <GlowEffect
          colors={glowColors}
          mode="rotate"
          blur="strongest"
          duration={7}
          scale={1}
        />
      </div>

      <div
        ref={cardRef}
        className="otp-blob-card"
        onMouseMove={handleMouseMove}
      >
        <div ref={spotRef} className="otp-card-spot" aria-hidden="true" />

        <div className="otp-card-header" style={{ height: headerHeight }}>
          <FluidBlobs
            darkColors={darkColors}
            origins={[
              { x: 50, y: -32 },
              { x: 35, y: -10 },
              { x: 65, y: -10 },
              { x: 50, y: 12 },
            ]}
            margin={70}
            blur={46}
          />
          <div className="otp-card-header-fade" aria-hidden="true" />
          {header && <div style={{ position: "relative", zIndex: 3 }}>{header}</div>}
        </div>

        {children && <div className="otp-card-body">{children}</div>}
      </div>
    </div>
  );
}

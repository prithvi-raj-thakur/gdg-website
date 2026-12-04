"use client";

import React from "react";
import { TwinOrbit } from "@/components/twin-orbit";

interface GdgLoaderProps {
  label?: string;
  size?: "sm" | "md" | "lg";
  minHeight?: number | string;
}

const SIZE_MAP = {
  sm: 10,
  md: 14,
  lg: 18,
} as const;

export function GdgLoader({
  label = "Loading...",
  size = "md",
  minHeight = 140,
}: GdgLoaderProps) {
  return (
    <div
      style={{
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        gap: 32,
        minHeight,
        padding: "32px 16px",
        textAlign: "center",
      }}
    >
      <TwinOrbit
        sizePx={SIZE_MAP[size]}
        style={{ color: "var(--text, #eceef3)" }}
      />
      {label && (
        <span
          style={{
            fontSize: 13,
            fontWeight: 500,
            color: "var(--muted, #8a8d97)",
            letterSpacing: "-0.01em",
          }}
        >
          {label}
        </span>
      )}
    </div>
  );
}

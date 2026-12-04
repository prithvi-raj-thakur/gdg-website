"use client";

import React from "react";

export interface TwinOrbitProps extends React.ComponentProps<"span"> {
  sizePx?: number;
}

function TwinOrbit({ sizePx = 18, style, ...props }: TwinOrbitProps) {
  return (
    <>
      <style>{`
        @keyframes loading-ui-twin-orbit-rotate {
          100% {
            transform: rotate(360deg) translate(155%);
          }
        }
      `}</style>
      <span
        role="status"
        aria-label="Loading"
        style={{
          position: "relative",
          display: "inline-block",
          width: sizePx,
          height: sizePx,
          borderRadius: "9999px",
          backgroundColor: "currentColor",
          flexShrink: 0,
          ...style,
        }}
        {...props}
      >
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "9999px",
            backgroundColor: "currentColor",
            transform: "rotate(0deg) translate(155%)",
            animation:
              "loading-ui-twin-orbit-rotate var(--duration, 1s) ease infinite",
          }}
        />
        <span
          aria-hidden="true"
          style={{
            position: "absolute",
            inset: 0,
            borderRadius: "9999px",
            backgroundColor: "currentColor",
            transform: "rotate(0deg) translate(155%)",
            animation:
              "loading-ui-twin-orbit-rotate var(--duration, 1s) ease infinite",
            animationDelay: "calc(var(--duration, 1s) / 2)",
          }}
        />
        <span
          style={{
            position: "absolute",
            width: 1,
            height: 1,
            padding: 0,
            margin: -1,
            overflow: "hidden",
            clip: "rect(0, 0, 0, 0)",
            whiteSpace: "nowrap",
            border: 0,
          }}
        >
          Loading
        </span>
      </span>
    </>
  );
}

export { TwinOrbit };

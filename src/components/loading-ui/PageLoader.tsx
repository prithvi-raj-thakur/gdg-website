"use client";

import React, { useEffect } from "react";

interface PageLoaderProps {
  text?: string;
  subtext?: string;
  minDuration?: number;
  onFinish?: () => void;
}

export default function PageLoader({
  text = "Authorizing Session...",
  subtext = "Please wait...",
  minDuration = 850,
  onFinish,
}: PageLoaderProps) {
  useEffect(() => {
    const timer = setTimeout(() => {
      onFinish?.();
    }, minDuration);
    return () => clearTimeout(timer);
  }, [minDuration, onFinish]);

  return (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        flexDirection: "column",
        alignItems: "center",
        justifyContent: "center",
        background: "rgba(10, 13, 18, 0.88)",
        backdropFilter: "blur(16px)",
        WebkitBackdropFilter: "blur(16px)",
        color: "#ffffff",
        fontFamily: "Inter, sans-serif",
      }}
    >
      <div
        style={{
          width: "48px",
          height: "48px",
          borderRadius: "50%",
          border: "3px solid rgba(255, 255, 255, 0.15)",
          borderTopColor: "#4285F4",
          animation: "spin 0.8s linear infinite",
          marginBottom: "20px",
        }}
      />
      <style>{`
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
      <div style={{ fontSize: "16px", fontWeight: 600, letterSpacing: "-0.01em" }}>
        {text}
      </div>
      {subtext && (
        <div style={{ fontSize: "13px", color: "rgba(255, 255, 255, 0.6)", marginTop: "6px" }}>
          {subtext}
        </div>
      )}
    </div>
  );
}

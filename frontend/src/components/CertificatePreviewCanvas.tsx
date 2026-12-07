"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  renderCertificateToCanvas,
  type CertificateRenderInput,
} from "@/lib/certificateRenderer";

interface CertificatePreviewCanvasProps {
  certificate: CertificateRenderInput;
  className?: string;
}

export function CertificatePreviewCanvas({
  certificate,
  className,
}: CertificatePreviewCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    const canvas = canvasRef.current;
    if (!canvas) return;

    renderCertificateToCanvas(canvas, certificate)
      .then(() => {
        if (!cancelled) setError(null);
      })
      .catch((err) => {
        if (!cancelled) {
          setError(
            err instanceof Error ? err.message : "Could not render certificate preview."
          );
        }
      });

    return () => {
      cancelled = true;
    };
  }, [certificate]);

  if (error) {
    return (
      <div
        className={className}
        style={{
          padding: 18,
          borderRadius: 12,
          border: "1px solid rgba(239,68,68,0.3)",
          color: "#fca5a5",
          fontSize: 13,
          textAlign: "center",
        }}
      >
        {error}
      </div>
    );
  }

  return (
    <canvas
      ref={canvasRef}
      className={className}
      style={{
        width: "100%",
        height: "auto",
        display: "block",
        borderRadius: 10,
      }}
    />
  );
}

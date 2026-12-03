"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";

interface SuccessAnimationProps {
  onComplete: () => void;
  title?: string;
  subtitle?: string;
}

export default function SuccessAnimation({
  onComplete,
  title = "Verified successfully.",
  subtitle = "Redirecting to your Participant Dashboard...",
}: SuccessAnimationProps) {
  const ringRef = useRef<HTMLDivElement>(null);
  const circleRef = useRef<SVGCircleElement>(null);
  const checkRef = useRef<SVGPathElement>(null);
  const pulseRef = useRef<HTMLDivElement>(null);
  const textRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const timer = setTimeout(() => {
      onComplete();
    }, 2100);

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const circle = circleRef.current;
    const check = checkRef.current;
    const ring = ringRef.current;
    const pulse = pulseRef.current;
    const text = textRef.current;

    if (reduce) {
      if (ring) gsap.set(ring, { opacity: 1, scale: 1 });
      if (text) gsap.set(text, { opacity: 1, y: 0 });
      return () => clearTimeout(timer);
    }

    const tl = gsap.timeline();
    if (ring) {
      tl.fromTo(
        ring,
        { scale: 0.78, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.35, ease: "power3.out" },
        0.1
      );
    }
    if (circle) {
      const len = Math.ceil(circle.getTotalLength());
      gsap.set(circle, { strokeDasharray: len, strokeDashoffset: len, rotation: -90, transformOrigin: "50% 50%" });
      tl.to(circle, { strokeDashoffset: 0, duration: 0.75, ease: "power2.inOut" }, 0.25);
    }
    if (check) {
      const len = Math.ceil(check.getTotalLength());
      gsap.set(check, { strokeDasharray: len, strokeDashoffset: len });
      tl.to(check, { strokeDashoffset: 0, duration: 0.4, ease: "power3.out" }, 1.02);
    }
    if (pulse) {
      tl.fromTo(
        pulse,
        { scale: 0.9, opacity: 0 },
        { scale: 1.25, opacity: 0.7, duration: 0.35, ease: "power2.out" },
        1.3
      ).to(pulse, { opacity: 0, duration: 0.4, ease: "power2.out" }, 1.65);
    }
    if (text) {
      tl.fromTo(
        text,
        { opacity: 0, y: 8 },
        { opacity: 1, y: 0, duration: 0.35, ease: "power3.out" },
        1.2
      );
    }

    return () => {
      clearTimeout(timer);
      tl.kill();
    };
  }, [onComplete]);

  return (
    <div className="otp-success-stage">
      <div ref={ringRef} className="otp-success-ring-box">
        <div ref={pulseRef} className="otp-success-pulse" aria-hidden="true" />
        <svg viewBox="0 0 100 100" fill="none" width="96" height="96" aria-hidden="true">
          <defs>
            <linearGradient id="otpSuccessStroke" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#7ea4ff" />
              <stop offset="100%" stopColor="#81c995" />
            </linearGradient>
          </defs>
          <circle
            ref={circleRef}
            cx="50"
            cy="50"
            r="44"
            stroke="url(#otpSuccessStroke)"
            strokeWidth="3.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            ref={checkRef}
            d="M31 52L44 65L71 37"
            stroke="#81c995"
            strokeWidth="4"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </div>

      <div ref={textRef}>
        <p className="otp-success-caption">{title}</p>
        <p className="otp-success-sub">{subtitle}</p>
      </div>
    </div>
  );
}

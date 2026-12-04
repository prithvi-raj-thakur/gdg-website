"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";
import { ArrowRight, Mail } from "lucide-react";
import BorderGlow from "@/components/BorderGlow";

interface EmailStepProps {
  initialEmail?: string;
  submitLabel?: string;
  onSubmit: (email: string) => Promise<void>;
  onCancel?: () => void;
}

export default function EmailStep({
  initialEmail = "",
  submitLabel = "Continue",
  onSubmit,
  onCancel,
}: EmailStepProps) {
  const [email, setEmail] = useState(initialEmail);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const tween = gsap.fromTo(
      el,
      { y: 10, opacity: 0 },
      { y: 0, opacity: 1, duration: 0.5, ease: "expo.out", clearProps: "opacity,transform" }
    );
    return () => {
      tween.kill();
    };
  }, []);

  const validateEmail = (val: string) => /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isLoading) return;
    setError("");

    const trimmed = email.trim();
    if (!trimmed) {
      setError("Email is required");
      return;
    }
    if (!validateEmail(trimmed)) {
      setError("Please enter a valid email address");
      return;
    }

    setIsLoading(true);
    try {
      await onSubmit(trimmed);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Something went wrong. Please try again.");
      setIsLoading(false);
    }
  };

  return (
    <div ref={containerRef} className="otp-step-shell">
      <div className="otp-step-head">
        <h1 className="otp-title">Verify your email</h1>
        <p className="otp-subtitle">
          Enter your email to receive a 6-digit verification code.
        </p>
      </div>

      {error && (
        <div role="alert" className="otp-banner err">
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} noValidate className="otp-email-form">
        <div className="otp-conic-wrap">
          {email.trim() !== "" && !error && !isLoading && (
            <div className="otp-conic-border" aria-hidden="true">
              <div className="otp-conic-spin" />
            </div>
          )}

          <BorderGlow
            theme="dark"
            backgroundColor="#090b11"
            borderRadius={12}
            glowRadius={22}
            glowIntensity={0.88}
            fillOpacity={0.32}
            edgeSensitivity={8}
            coneSpread={34}
            borderColor={error ? "rgba(242, 139, 130, 0.65)" : undefined}
            glowColor={error ? "4 86 72" : undefined}
            colors={error ? ["#ea4335", "#f28b82", "#fbbc04"] : undefined}
            className="otp-email-glow"
            style={{ position: "relative", zIndex: 1 }}
          >
            <div className="otp-email-input-shell">
              <span className="otp-email-icon" aria-hidden="true">
                <Mail size={17} strokeWidth={1.6} />
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => {
                  setEmail(e.target.value);
                  setError("");
                }}
                placeholder="name@nsec.ac.in"
                disabled={isLoading}
                autoFocus
                className={[
                  "otp-email-input",
                  error ? "has-error" : email.trim() !== "" ? "has-value" : "",
                ]
                  .filter(Boolean)
                  .join(" ")}
              />
            </div>
          </BorderGlow>
        </div>

        <button
          type="submit"
          className="otp-glow-btn"
          disabled={!email.trim() || isLoading}
        >
          <span>{isLoading ? "Sending code..." : submitLabel}</span>
          <span className="otp-btn-arrow" aria-hidden="true">
            <ArrowRight size={15} strokeWidth={1.7} />
          </span>
        </button>

        <div className="otp-verify-actions" style={{ marginTop: "10px" }}>
          {onCancel && (
            <button
              type="button"
              className="otp-subtle-link"
              onClick={onCancel}
              disabled={isLoading}
            >
              Back to code entry
            </button>
          )}
          <Link href="/login?role=participant" className="otp-back-footer-link">
            Back to Login
          </Link>
        </div>
      </form>
    </div>
  );
}

"use client";

import React, { useEffect, useRef, useState } from "react";
import Link from "next/link";
import gsap from "gsap";

const OTP_LENGTH = 6;

interface OtpStepProps {
  email: string;
  initialCooldown?: number;
  onVerify: (otp: string) => Promise<void>;
  onResend: () => Promise<string | void>;
  onChangeEmail: () => void;
  onSuccessComplete?: () => void;
}

export default function OtpStep({
  email,
  initialCooldown = 30,
  onVerify,
  onResend,
  onChangeEmail,
  onSuccessComplete,
}: OtpStepProps) {
  const [otp, setOtp] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [isLoading, setIsLoading] = useState(false);
  const [resending, setResending] = useState(false);
  const [error, setError] = useState<string>("");
  const [statusNote, setStatusNote] = useState<string>("");
  const [countdown, setCountdown] = useState(initialCooldown);
  const [outcome, setOutcome] = useState<"idle" | "success" | "error">("idle");

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);
  const rowRef = useRef<HTMLDivElement>(null);
  const overlayRef = useRef<HTMLDivElement>(null);
  const auraRef = useRef<HTMLDivElement>(null);
  const tileRef = useRef<HTMLDivElement>(null);
  const svgPathRef = useRef<SVGPathElement>(null);
  const headRef = useRef<HTMLDivElement>(null);
  const outcomeTlRef = useRef<gsap.core.Timeline | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    if (countdown <= 0 || outcome === "success") return;
    const timer = setTimeout(() => setCountdown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [countdown, outcome]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
    return () => {
      outcomeTlRef.current?.kill();
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  const playCollapseAnimation = (type: "success" | "error") => {
    const row = rowRef.current;
    const overlay = overlayRef.current;
    const aura = auraRef.current;
    const tile = tileRef.current;
    const pathEl = svgPathRef.current;
    const head = headRef.current;
    const inputs = inputRefs.current.filter(Boolean) as HTMLInputElement[];

    if (!row || !overlay || inputs.length === 0) return;

    outcomeTlRef.current?.kill();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) {
      gsap.set(row, { opacity: 0, scale: 0 });
      gsap.set(overlay, { opacity: 1, scale: 1 });
      if (aura) gsap.set(aura, { opacity: 1, scale: 1 });
      if (tile) gsap.set(tile, { opacity: 1, scale: 1 });
      if (pathEl) gsap.set(pathEl, { strokeDashoffset: 0, opacity: 1 });
      return;
    }

    const rowRect = row.getBoundingClientRect();
    const rowCenterX = rowRect.left + rowRect.width / 2;

    const tl = gsap.timeline();
    outcomeTlRef.current = tl;

    if (head) {
      tl.fromTo(
        head,
        { y: 6, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, ease: "power3.out" },
        type === "success" ? 0.95 : 0.2
      );
    }

    const targetColor = type === "success" ? "#81c995" : "#f28b82";
    const glowShadow =
      type === "success"
        ? "0 0 22px rgba(129, 201, 149, 0.72)"
        : "0 0 22px rgba(242, 139, 130, 0.72)";

    inputs.forEach((input) => {
      const slot = input.parentElement;
      const rect = (slot || input).getBoundingClientRect();
      const dx = rowCenterX - (rect.left + rect.width / 2);

      tl.to(
        input,
        {
          x: dx,
          borderRadius: "50%",
          borderColor: targetColor,
          backgroundColor: targetColor,
          color: "transparent",
          boxShadow: glowShadow,
          duration: 0.72,
          ease: "back.in(1.1)",
        },
        0
      );
    });

    tl.to(
      row,
      {
        rotation: type === "success" ? 360 : -360,
        scale: 0,
        duration: 0.88,
        ease: "power2.inOut",
      },
      0.08
    );

    tl.fromTo(
      overlay,
      { opacity: 0, scale: 0.35 },
      { opacity: 1, scale: 1, duration: 0.42, ease: "back.out(1.7)" },
      0.86
    );

    if (aura) {
      tl.fromTo(
        aura,
        { opacity: 0, scale: 0.55 },
        { opacity: 1, scale: 1, duration: 0.55, ease: "power2.out" },
        0.92
      );
    }

    if (tile) {
      tl.fromTo(
        tile,
        { scale: 0.84, opacity: 0 },
        { scale: 1, opacity: 1, duration: 0.38, ease: "power3.out" },
        0.9
      );
    }

    if (pathEl) {
      const len = Math.ceil(pathEl.getTotalLength());
      gsap.set(pathEl, { strokeDasharray: len, strokeDashoffset: len, opacity: 1 });
      tl.to(
        pathEl,
        {
          strokeDashoffset: 0,
          duration: 0.42,
          ease: "power3.out",
        },
        1.14
      );
    }
  };

  const resetInputsToIdle = () => {
    outcomeTlRef.current?.kill();
    const row = rowRef.current;
    const overlay = overlayRef.current;
    const inputs = inputRefs.current.filter(Boolean) as HTMLInputElement[];

    if (row) gsap.set(row, { clearProps: "all" });
    if (overlay) gsap.set(overlay, { opacity: 0, scale: 0.5 });
    inputs.forEach((input) => gsap.set(input, { clearProps: "all" }));
  };

  const triggerVerify = async (otpString: string) => {
    if (isLoading || outcome === "success") return;
    setError("");
    setStatusNote("");

    if (otpString.length !== OTP_LENGTH) {
      setError("Please enter the complete 6-digit verification code.");
      return;
    }

    setIsLoading(true);
    try {
      await onVerify(otpString);
      setOutcome("success");
      requestAnimationFrame(() => playCollapseAnimation("success"));

      if (onSuccessComplete) {
        successTimerRef.current = setTimeout(() => {
          onSuccessComplete();
        }, 2100);
      }
    } catch (err: unknown) {
      setIsLoading(false);
      setOutcome("error");
      setError(err instanceof Error ? err.message : "Invalid code. Please try again.");
      requestAnimationFrame(() => playCollapseAnimation("error"));
    }
  };

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...otp];
      next[index] = "";
      setOtp(next);
      setError("");
      return;
    }

    setError("");
    setStatusNote("");

    if (cleaned.length > 1) {
      const next = [...otp];
      for (let i = 0; i < OTP_LENGTH - index && i < cleaned.length; i++) {
        next[index + i] = cleaned[i];
      }
      setOtp(next);
      const nextIdx = Math.min(OTP_LENGTH - 1, index + cleaned.length);
      inputRefs.current[nextIdx]?.focus();
      if (next.every((d) => d !== "")) {
        void triggerVerify(next.join(""));
      }
      return;
    }

    const next = [...otp];
    next[index] = cleaned;
    setOtp(next);

    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }

    if (next.every((d) => d !== "")) {
      void triggerVerify(next.join(""));
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !otp[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text/plain").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;

    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setOtp(next);
    setError("");
    setStatusNote("");

    if (pasted.length < OTP_LENGTH) {
      inputRefs.current[pasted.length]?.focus();
    } else {
      inputRefs.current[OTP_LENGTH - 1]?.focus();
      void triggerVerify(next.join(""));
    }
  };

  const handleTryAgain = () => {
    resetInputsToIdle();
    setOutcome("idle");
    setOtp(Array(OTP_LENGTH).fill(""));
    setError("");
    setStatusNote("");
    setTimeout(() => {
      inputRefs.current[0]?.focus();
    }, 60);
  };

  const handleResendClick = async () => {
    if (countdown > 0 || resending || isLoading) return;
    setResending(true);
    setError("");
    setStatusNote("");
    try {
      const msg = await onResend();
      setOtp(Array(OTP_LENGTH).fill(""));
      setCountdown(30);
      setStatusNote(typeof msg === "string" && msg ? msg : "Verification code resent");
      inputRefs.current[0]?.focus();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "Couldn't resend the code. Please try again.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div className="otp-step-shell">
      <div ref={headRef} className="otp-step-head">
        {outcome !== "success" ? (
          <>
            <h1 className="otp-title">Verify your email</h1>
            <p className="otp-subtitle">
              We&apos;ve sent a 6-digit code to <br />
              <strong>{email}</strong>
            </p>
          </>
        ) : (
          <>
            <h1 className="otp-title">Verified successfully</h1>
            <p className="otp-subtitle">Your email has been verified.</p>
          </>
        )}
      </div>

      {statusNote && outcome === "idle" && (
        <div className="otp-banner ok">
          <span>✓</span>
          <span>{statusNote}</span>
        </div>
      )}

      <div className="otp-interaction-stage">
        <div ref={rowRef} className="otp-digits-row">
          {otp.map((digit, index) => {
            const showRing = outcome === "idle" && digit !== "" && !error;
            return (
              <div key={index} className="otp-digit-slot">
                {showRing && (
                  <div className="otp-digit-ring" aria-hidden="true">
                    <div className="otp-digit-ring-spin" />
                  </div>
                )}
                <input
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  id={`otp-digit-${index}`}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`OTP digit ${index + 1}`}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  disabled={isLoading || outcome !== "idle"}
                  className={[
                    "otp-digit-input",
                    error ? "err" : digit !== "" ? "filled" : "",
                  ]
                    .filter(Boolean)
                    .join(" ")}
                />
              </div>
            );
          })}
        </div>

        <div ref={overlayRef} className="otp-outcome-overlay" aria-hidden={outcome === "idle"}>
          <div
            ref={auraRef}
            className={`otp-outcome-aura ${outcome === "error" ? "err" : "ok"}`}
          />
          <div
            ref={tileRef}
            className={`otp-outcome-tile ${outcome === "error" ? "err" : "ok"}`}
          >
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none">
              <path
                ref={svgPathRef}
                d={outcome === "error" ? "M16 8L8 16M8 8L16 16" : "M6 12.5L10 16.5L18 7.5"}
                stroke={outcome === "error" ? "#f28b82" : "#81c995"}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>
        </div>
      </div>

      {outcome === "idle" && (
        <div className="otp-verify-actions">
          {isLoading ? (
            <span className="otp-verifying-hint">Verifying code...</span>
          ) : (
            <div className="otp-resend-line">
              <span>Didn&apos;t receive the code?</span>
              <button
                type="button"
                onClick={handleResendClick}
                disabled={countdown > 0 || resending}
                className="otp-text-btn"
              >
                {resending
                  ? "Sending..."
                  : countdown > 0
                    ? `Resend in ${countdown}s`
                    : "Resend"}
              </button>
            </div>
          )}

          <button
            type="button"
            onClick={onChangeEmail}
            disabled={isLoading || resending}
            className="otp-subtle-link"
          >
            Change email address
          </button>

          <Link href="/login?role=participant" className="otp-back-footer-link">
            Back to Login
          </Link>
        </div>
      )}

      {outcome === "error" && (
        <div className="otp-error-actions">
          <p className="otp-error-msg" role="alert">
            {error}
          </p>
          <div className="otp-error-btn-row">
            <button type="button" onClick={handleTryAgain} className="otp-btn-retry">
              TRY AGAIN
            </button>
            <button type="button" onClick={onChangeEmail} className="otp-btn-ghost">
              BACK
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import SpecularButton from "@/components/SpecularButton";
import { resendVerificationEmail, verifyParticipantOtp } from "@/lib/auth";
import "@/sections/auth/login.css";

const OTP_LENGTH = 6;

function VerifyOtpContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const initialEmail = searchParams.get("email") || "";

  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState<string[]>(Array(OTP_LENGTH).fill(""));
  const [submitting, setSubmitting] = useState(false);
  const [resending, setResending] = useState(false);
  const [cooldown, setCooldown] = useState(initialEmail ? 30 : 0);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  const inputRefs = useRef<Array<HTMLInputElement | null>>([]);

  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setTimeout(() => setCooldown((prev) => prev - 1), 1000);
    return () => clearTimeout(timer);
  }, [cooldown]);

  useEffect(() => {
    inputRefs.current[0]?.focus();
  }, []);

  const otpValue = digits.join("");

  const handleDigitChange = (index: number, raw: string) => {
    const cleaned = raw.replace(/\D/g, "");
    if (!cleaned) {
      const next = [...digits];
      next[index] = "";
      setDigits(next);
      return;
    }

    if (cleaned.length > 1) {
      const next = [...digits];
      for (let i = 0; i < OTP_LENGTH - index && i < cleaned.length; i++) {
        next[index + i] = cleaned[i];
      }
      setDigits(next);
      const focusIdx = Math.min(OTP_LENGTH - 1, index + cleaned.length);
      inputRefs.current[focusIdx]?.focus();
      return;
    }

    const next = [...digits];
    next[index] = cleaned;
    setDigits(next);
    if (index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace" && !digits[index] && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < OTP_LENGTH - 1) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handlePaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, OTP_LENGTH);
    if (!pasted) return;
    const next = Array(OTP_LENGTH).fill("");
    for (let i = 0; i < pasted.length; i++) {
      next[i] = pasted[i];
    }
    setDigits(next);
    const focusIdx = Math.min(OTP_LENGTH - 1, pasted.length);
    inputRefs.current[focusIdx]?.focus();
  };

  const handleVerify = async (e: React.FormEvent) => {
    e.preventDefault();
    if (submitting) return;
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your registered email address.");
      return;
    }
    if (otpValue.length !== OTP_LENGTH) {
      setError("Please enter the complete 6-digit OTP sent to your email.");
      return;
    }

    setSubmitting(true);
    try {
      const res = await verifyParticipantOtp(trimmedEmail, otpValue);
      setSuccess(res.message || "Email verified! Entering Participant Dashboard...");
      setTimeout(() => {
        router.push("/user");
      }, 450);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not verify OTP.");
      setSubmitting(false);
    }
  };

  const handleResend = async () => {
    if (resending || cooldown > 0) return;
    setError(null);
    setSuccess(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Enter your registered email address first.");
      return;
    }

    setResending(true);
    try {
      const res = await resendVerificationEmail(trimmedEmail);
      setSuccess(res.message);
      setDigits(Array(OTP_LENGTH).fill(""));
      setCooldown(30);
      inputRefs.current[0]?.focus();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to resend OTP.");
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: "28px clamp(20px, 5vw, 56px)",
        background: "#ffffff",
        color: "#100f26",
        fontFamily:
          'var(--font-gebuk), -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <header className="login-header-bar">
        <Link href="/" className="login-logo-link" title="GDG on Campus NSEC Kolkata">
          <svg width="28" height="18" viewBox="0 0 64 40" fill="none" aria-hidden="true">
            <g stroke="#100f26" strokeWidth="2.2" strokeLinejoin="round">
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#EA4335" transform="translate(17 11) rotate(-35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#4285F4" transform="translate(17 29) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#34A853" transform="translate(47 11) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#FBBC04" transform="translate(47 29) rotate(-35)" />
            </g>
          </svg>
          <span>GDG NSEC</span>
        </Link>

        <Link
          href="/login?role=participant"
          style={{
            fontSize: "13px",
            fontWeight: 600,
            color: "#453f8c",
            textDecoration: "none",
          }}
        >
          ← Back to Sign In
        </Link>
      </header>

      <main
        style={{
          width: "100%",
          maxWidth: "460px",
          margin: "24px auto",
          background: "#ffffff",
          borderRadius: "24px",
          padding: "32px 28px",
          border: "1.5px solid #e6e5f5",
          boxShadow: "0 20px 56px rgba(16, 15, 38, 0.07)",
        }}
      >
        <div className="login-badge">
          <span className="badge-dot" />
          <span>Participant Email Verification · Resend OTP</span>
        </div>

        <h1 className="login-title" style={{ marginTop: "6px" }}>
          Verify your <span className="title-accent">OTP</span>
        </h1>

        <p className="login-subtitle">
          Enter the 6-digit code we emailed to{" "}
          <strong style={{ color: "#100f26" }}>{email || "your inbox"}</strong>. It expires in 10 minutes.
        </p>

        {success && (
          <div
            style={{
              padding: "12px 16px",
              borderRadius: "12px",
              background: "#e6f4ea",
              border: "1px solid #34a853",
              color: "#137333",
              fontSize: "13px",
              fontWeight: 600,
              marginBottom: "14px",
            }}
          >
            ✓ {success}
          </div>
        )}

        {error && (
          <div
            role="alert"
            style={{
              padding: "12px 16px",
              borderRadius: "12px",
              background: "#fce8e6",
              border: "1px solid #ea4335",
              color: "#a50e0e",
              fontSize: "13px",
              fontWeight: 600,
              marginBottom: "14px",
            }}
          >
            {error}
          </div>
        )}

        <form onSubmit={handleVerify} noValidate className="login-form-el">
          <div className="login-field">
            <label className="field-label" htmlFor="otp-email">
              Email Address
            </label>
            <div className="input-wrap">
              <input
                id="otp-email"
                type="email"
                required
                placeholder="student@nsec.ac.in"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </div>
          </div>

          <div className="login-field" style={{ marginTop: "4px" }}>
            <label className="field-label" htmlFor="otp-digit-0">
              6-Digit Verification Code
            </label>
            <div
              style={{
                display: "grid",
                gridTemplateColumns: "repeat(6, minmax(0, 1fr))",
                gap: "8px",
                marginTop: "6px",
              }}
            >
              {digits.map((digit, index) => (
                <input
                  key={index}
                  id={`otp-digit-${index}`}
                  ref={(el) => {
                    inputRefs.current[index] = el;
                  }}
                  type="text"
                  inputMode="numeric"
                  autoComplete={index === 0 ? "one-time-code" : "off"}
                  maxLength={1}
                  aria-label={`OTP digit ${index + 1}`}
                  value={digit}
                  onChange={(e) => handleDigitChange(index, e.target.value)}
                  onKeyDown={(e) => handleKeyDown(index, e)}
                  onPaste={handlePaste}
                  style={{
                    height: "54px",
                    textAlign: "center",
                    fontSize: "22px",
                    fontWeight: 700,
                    fontFamily: "ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace",
                    color: "#100f26",
                    background: "#f7f7fc",
                    border: digit ? "1.8px solid #4285f4" : "1.5px solid #d4d3ee",
                    borderRadius: "14px",
                    outline: "none",
                    transition: "border-color 0.18s ease, box-shadow 0.18s ease",
                  }}
                />
              ))}
            </div>
          </div>

          <div className="login-specular-wrap" style={{ marginTop: "12px" }}>
            <SpecularButton
              type="submit"
              size="lg"
              radius={999}
              tint="#100f26"
              tintOpacity={1}
              textColor="#ffffff"
              disabled={submitting}
            >
              <span className="submit-label-text">
                {submitting ? "Verifying OTP..." : "Verify & Activate Account"}
              </span>
              <span className="submit-arrow-circle">↗</span>
            </SpecularButton>
          </div>
        </form>

        <div
          style={{
            marginTop: "18px",
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: "12px",
            fontSize: "13px",
            color: "#6c6a88",
            flexWrap: "wrap",
          }}
        >
          <span>Didn&apos;t receive the code?</span>
          <button
            type="button"
            onClick={handleResend}
            disabled={resending || cooldown > 0}
            style={{
              background: "transparent",
              border: 0,
              padding: 0,
              fontFamily: "inherit",
              fontSize: "13px",
              fontWeight: 700,
              color: resending || cooldown > 0 ? "#9a97b5" : "#4285f4",
              cursor: resending || cooldown > 0 ? "not-allowed" : "pointer",
            }}
          >
            {resending
              ? "Sending OTP..."
              : cooldown > 0
                ? `Resend OTP in ${cooldown}s`
                : "Resend OTP"}
          </button>
        </div>
      </main>

      <footer className="login-bottom-bar" style={{ textAlign: "center" }}>
        <span>© 2026 GDG on Campus NSEC · Developer Community Kolkata</span>
      </footer>
    </div>
  );
}

export default function VerifyOtpPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#ffffff" }} />}>
      <VerifyOtpContent />
    </Suspense>
  );
}

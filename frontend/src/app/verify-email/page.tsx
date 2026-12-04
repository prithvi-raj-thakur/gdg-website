"use client";

import React, { Suspense, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { resendVerificationEmail, verifyParticipantEmail } from "@/lib/auth";
import BorderGlow from "@/components/BorderGlow";

function VerifyEmailContent() {
  const searchParams = useSearchParams();
  const token = searchParams.get("token") || "";
  const verifiedOnceRef = useRef(false);

  const [status, setStatus] = useState<"loading" | "success" | "error">(
    token ? "loading" : "error"
  );
  const [message, setMessage] = useState(
    token ? "Verifying your email address..." : "Verification token is missing from the link."
  );
  const [verifiedEmail, setVerifiedEmail] = useState<string | null>(null);

  const [resendEmail, setResendEmail] = useState("");
  const [resending, setResending] = useState(false);
  const [resendMessage, setResendMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!token) return;

    if (verifiedOnceRef.current) return;
    verifiedOnceRef.current = true;

    verifyParticipantEmail(token)
      .then((res) => {
        setStatus("success");
        setMessage(res.message || "Email verified! Your participant account is now active.");
        setVerifiedEmail(res.user?.email || null);
      })
      .catch((err) => {
        setStatus("error");
        setMessage(
          err instanceof Error
            ? err.message
            : "This verification link is invalid or has expired."
        );
      });
  }, [token]);

  const handleResend = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resendEmail.trim() || resending) return;
    setResending(true);
    setResendMessage(null);
    try {
      const res = await resendVerificationEmail(resendEmail.trim());
      setResendMessage(res.message);
    } catch (err) {
      setResendMessage(
        err instanceof Error ? err.message : "Could not resend verification email."
      );
    } finally {
      setResending(false);
    }
  };

  return (
    <div
      style={{
        minHeight: "100vh",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "24px",
        background: "#f8f8fc",
        color: "#100f26",
        fontFamily: 'system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif',
      }}
    >
      <BorderGlow
        theme="light"
        backgroundColor="#ffffff"
        borderColor="#e6e5f5"
        borderRadius={24}
        glowRadius={36}
        glowIntensity={0.85}
        fillOpacity={0.28}
        edgeSensitivity={22}
        animated
        boxShadow="0 20px 50px rgba(16, 15, 38, 0.08)"
        style={{
          width: "100%",
          maxWidth: "460px",
        }}
        contentStyle={{
          padding: "36px 32px",
        }}
      >
        <div style={{ display: "flex", alignItems: "center", gap: "10px", marginBottom: "20px" }}>
          <svg width="28" height="18" viewBox="0 0 64 40" fill="none" aria-hidden="true">
            <g stroke="#100f26" strokeWidth="2.2" strokeLinejoin="round">
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#EA4335" transform="translate(17 11) rotate(-35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#4285F4" transform="translate(17 29) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#34A853" transform="translate(47 11) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#FBBC04" transform="translate(47 29) rotate(-35)" />
            </g>
          </svg>
          <span style={{ fontWeight: 700, fontSize: "17px" }}>GDG on Campus NSEC</span>
        </div>

        <h1 style={{ fontSize: "24px", fontWeight: 700, margin: "0 0 10px" }}>
          {status === "loading" && "Verifying Email..."}
          {status === "success" && "Email Verified"}
          {status === "error" && "Verification Issue"}
        </h1>

        <p
          style={{
            margin: "0 0 22px",
            fontSize: "14.5px",
            lineHeight: 1.6,
            color: status === "error" ? "#a50e0e" : "#4f4d6d",
          }}
        >
          {message}
        </p>

        {verifiedEmail && (
          <p style={{ margin: "0 0 22px", fontSize: "13px", color: "#137333", fontWeight: 600 }}>
            Verified account: {verifiedEmail}
          </p>
        )}

        {status === "success" && (
          <div style={{ display: "flex", flexDirection: "column", gap: "10px" }}>
            <Link
              href="/user"
              style={{
                display: "inline-flex",
                alignItems: "center",
                justifyContent: "center",
                padding: "13px 20px",
                borderRadius: "999px",
                background: "#100f26",
                color: "#ffffff",
                fontWeight: 600,
                fontSize: "14px",
                textDecoration: "none",
              }}
            >
              Go to Participant Dashboard →
            </Link>
            <Link
              href="/login?role=participant"
              style={{
                textAlign: "center",
                fontSize: "13px",
                color: "#453f8c",
                fontWeight: 600,
                textDecoration: "none",
                marginTop: "6px",
              }}
            >
              Back to Sign In
            </Link>
          </div>
        )}

        {status === "error" && (
          <div>
            <form onSubmit={handleResend} style={{ display: "flex", flexDirection: "column", gap: "10px", marginBottom: "18px" }}>
              <label htmlFor="resend-email" style={{ fontSize: "12.5px", fontWeight: 600 }}>
                Need a fresh verification link?
              </label>
              <BorderGlow
                theme="light"
                backgroundColor="#f8f8fc"
                borderColor="#d4d3ee"
                borderRadius={12}
                glowRadius={22}
                glowIntensity={0.75}
                fillOpacity={0.26}
                edgeSensitivity={8}
                coneSpread={34}
              >
                <input
                  id="resend-email"
                  type="email"
                  required
                  placeholder="Enter your registered email"
                  value={resendEmail}
                  onChange={(e) => setResendEmail(e.target.value)}
                  style={{
                    width: "100%",
                    padding: "11px 14px",
                    borderRadius: "12px",
                    border: "none",
                    background: "transparent",
                    fontSize: "14px",
                    outline: "none",
                  }}
                />
              </BorderGlow>
              <button
                type="submit"
                disabled={resending}
                style={{
                  padding: "12px 18px",
                  borderRadius: "999px",
                  border: 0,
                  background: "#100f26",
                  color: "#ffffff",
                  fontWeight: 600,
                  fontSize: "14px",
                  cursor: resending ? "not-allowed" : "pointer",
                }}
              >
                {resending ? "Sending..." : "Resend Verification Email"}
              </button>
              {resendMessage && (
                <p style={{ margin: "4px 0 0", fontSize: "13px", color: "#453f8c", fontWeight: 600 }}>
                  {resendMessage}
                </p>
              )}
            </form>
            <Link
              href="/login?role=participant"
              style={{
                display: "inline-block",
                fontSize: "13px",
                color: "#453f8c",
                fontWeight: 600,
                textDecoration: "none",
              }}
            >
              ← Return to Participant Sign In
            </Link>
          </div>
        )}
      </BorderGlow>
    </div>
  );
}

export default function VerifyEmailPage() {
  return (
    <Suspense fallback={<div style={{ minHeight: "100vh", background: "#f8f8fc" }} />}>
      <VerifyEmailContent />
    </Suspense>
  );
}

"use client";

import React, { Suspense, useEffect, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  verifyCertificateByCode,
  type CertificateVerificationItem,
} from "@/lib/auth";

function formatDate(iso?: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function VerifyCertificateContent() {
  const params = useSearchParams();
  const initialCode = params.get("code") || "";

  const [codeInput, setCodeInput] = useState(initialCode);
  const [loading, setLoading] = useState(Boolean(initialCode));
  const [result, setResult] = useState<CertificateVerificationItem | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!initialCode) return;
    let cancelled = false;
    verifyCertificateByCode(initialCode)
      .then((res) => {
        if (!cancelled) {
          setResult(res);
          setError(null);
        }
      })
      .catch((err) => {
        if (!cancelled) {
          setResult(null);
          setError(
            err instanceof Error
              ? err.message
              : "No verified certificate matched this code."
          );
        }
      })
      .finally(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [initialCode]);

  const handleVerifySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = codeInput.trim();
    if (!trimmed) {
      setError("Please enter a certificate code to verify.");
      setResult(null);
      return;
    }
    setLoading(true);
    setError(null);
    try {
      const res = await verifyCertificateByCode(trimmed);
      setResult(res);
    } catch (err) {
      setResult(null);
      setError(
        err instanceof Error
          ? err.message
          : "No verified certificate matched this code."
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <main
      style={{
        minHeight: "100vh",
        background: "radial-gradient(circle at top, #131b2e 0%, #070b14 65%)",
        color: "#f8fafc",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "32px 16px",
        fontFamily: "var(--font-geist-sans), system-ui, sans-serif",
      }}
    >
      <div
        style={{
          width: "100%",
          maxWidth: 560,
          background: "rgba(15, 23, 42, 0.85)",
          border: "1px solid rgba(148, 163, 184, 0.2)",
          borderRadius: 20,
          padding: 28,
          boxShadow: "0 24px 60px rgba(0, 0, 0, 0.45)",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "center",
            justifyContent: "space-between",
            gap: 12,
            marginBottom: 20,
          }}
        >
          <div>
            <div
              style={{
                fontSize: 12,
                letterSpacing: "0.08em",
                textTransform: "uppercase",
                color: "#60a5fa",
                fontWeight: 700,
              }}
            >
              GDG on Campus NSEC
            </div>
            <h1 style={{ fontSize: 22, fontWeight: 700, margin: "4px 0 0" }}>
              Certificate Verification
            </h1>
          </div>
          <Link
            href="/"
            style={{
              fontSize: 13,
              color: "#94a3b8",
              textDecoration: "none",
              border: "1px solid rgba(148, 163, 184, 0.25)",
              borderRadius: 10,
              padding: "6px 12px",
            }}
          >
            Home
          </Link>
        </div>

        <form
          onSubmit={handleVerifySubmit}
          style={{ display: "flex", gap: 8, marginBottom: 22 }}
        >
          <input
            type="text"
            value={codeInput}
            placeholder="Enter Certificate ID (e.g. GDG-ABCD1234)"
            onChange={(e) => setCodeInput(e.target.value)}
            style={{
              flex: 1,
              padding: "10px 14px",
              borderRadius: 12,
              border: "1px solid rgba(148, 163, 184, 0.28)",
              background: "rgba(2, 6, 23, 0.65)",
              color: "#f8fafc",
              fontSize: 14,
              outline: "none",
            }}
          />
          <button
            type="submit"
            disabled={loading}
            style={{
              padding: "10px 18px",
              borderRadius: 12,
              border: 0,
              background: "#2563eb",
              color: "#ffffff",
              fontWeight: 600,
              fontSize: 14,
              cursor: "pointer",
            }}
          >
            {loading ? "Checking..." : "Verify"}
          </button>
        </form>

        {loading ? (
          <div style={{ padding: "24px 0", textAlign: "center", color: "#94a3b8" }}>
            Verifying credential against GDG records...
          </div>
        ) : error ? (
          <div
            style={{
              padding: 18,
              borderRadius: 14,
              background: "rgba(239, 68, 68, 0.12)",
              border: "1px solid rgba(239, 68, 68, 0.35)",
              color: "#fecaca",
              fontSize: 14,
            }}
          >
            <strong>Verification Failed:</strong> {error}
          </div>
        ) : result ? (
          <div
            style={{
              padding: 20,
              borderRadius: 16,
              background: "rgba(34, 197, 94, 0.08)",
              border: "1px solid rgba(34, 197, 94, 0.35)",
            }}
          >
            <div
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 8,
                padding: "4px 12px",
                borderRadius: 999,
                background: "rgba(34, 197, 94, 0.18)",
                color: "#4ade80",
                fontSize: 12,
                fontWeight: 700,
                marginBottom: 14,
              }}
            >
              ✓ Officially Verified Credential
            </div>

            <div style={{ fontSize: 13, color: "#94a3b8", marginBottom: 4 }}>
              Awarded To
            </div>
            <div style={{ fontSize: 24, fontWeight: 700, marginBottom: 12 }}>
              {result.recipientName}
            </div>

            {(result.recipientDepartment || result.recipientYear) && (
              <div style={{ fontSize: 13.5, color: "#cbd5e1", marginBottom: 14 }}>
                {[result.recipientDepartment, result.recipientYear]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
            )}

            <div
              style={{
                display: "grid",
                gridTemplateColumns: "1fr 1fr",
                gap: 12,
                paddingTop: 14,
                borderTop: "1px solid rgba(148, 163, 184, 0.18)",
                fontSize: 13.5,
              }}
            >
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11.5 }}>EVENT</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>{result.eventTitle}</div>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11.5 }}>CERTIFICATE TYPE</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {result.certificateType || "Participation"}
                </div>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11.5 }}>CHAPTER / TRACK</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {[result.coreTeamDomain, result.eventCategory]
                    .filter(Boolean)
                    .join(" · ") || "GDG on Campus NSEC"}
                </div>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11.5 }}>EVENT DATE</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {formatDate(result.eventDate)}
                </div>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11.5 }}>ISSUED ON</div>
                <div style={{ fontWeight: 600, marginTop: 2 }}>
                  {formatDate(result.issuedAt)}
                </div>
              </div>
              <div>
                <div style={{ color: "#94a3b8", fontSize: 11.5 }}>CERTIFICATE ID</div>
                <div
                  style={{
                    fontWeight: 700,
                    marginTop: 2,
                    fontFamily: "ui-monospace, monospace",
                    color: "#93c5fd",
                  }}
                >
                  {result.certificateCode}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div style={{ fontSize: 14, color: "#94a3b8" }}>
            Scan the QR code on a GDG on Campus NSEC certificate or enter its Certificate ID above.
          </div>
        )}
      </div>
    </main>
  );
}

export default function VerifyCertificatePage() {
  return (
    <Suspense
      fallback={
        <main
          style={{
            minHeight: "100vh",
            background: "#070b14",
            color: "#94a3b8",
            display: "grid",
            placeItems: "center",
          }}
        >
          Loading verification...
        </main>
      }
    >
      <VerifyCertificateContent />
    </Suspense>
  );
}

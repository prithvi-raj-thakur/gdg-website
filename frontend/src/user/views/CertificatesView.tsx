"use client";

import React, { useMemo, useState } from "react";
import type { CertificateItem } from "@/lib/auth";
import {
  downloadCertificatePdf,
  downloadCertificatePng,
  type CertificateRenderInput,
} from "@/lib/certificateRenderer";
import { CertificatePreviewCanvas } from "@/components/CertificatePreviewCanvas";
import { GdgLoader } from "@/components/GdgLoader";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface CertificatesViewProps {
  active: boolean;
  certificates?: CertificateItem[];
  loading?: boolean;
  onToast: (msg: string) => void;
}

function formatIssuedDate(iso?: string): string {
  if (!iso) return "—";
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return iso;
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function toRenderInput(cert: CertificateItem): CertificateRenderInput {
  return {
    certificateCode: cert.certificateCode,
    certificateType: cert.certificateType,
    recipientName: cert.recipientName,
    eventTitle: cert.eventTitle,
    eventCategory: cert.eventCategory,
    coreTeamDomain: cert.coreTeamDomain,
    eventDate: cert.eventDate,
    issuedAt: cert.issuedAt,
    templateImage: cert.templateImage,
    nameX: cert.nameX,
    nameY: cert.nameY,
    nameColor: cert.nameColor,
    fontScale: cert.fontScale,
    qrPosition: cert.qrPosition,
  };
}

export function CertificatesView({
  active,
  certificates = [],
  loading = false,
  onToast,
}: CertificatesViewProps) {
  const [downloadingKey, setDownloadingKey] = useState<string | null>(null);

  const renderInputs = useMemo(
    () =>
      certificates.map((c) => ({
        item: c,
        render: toRenderInput(c),
      })),
    [certificates]
  );

  const handleDownloadPdf = async (cert: CertificateItem, render: CertificateRenderInput) => {
    const key = `pdf-${cert.id}`;
    setDownloadingKey(key);
    try {
      await downloadCertificatePdf(render);
      onToast("Certificate PDF downloaded");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not export PDF.");
    } finally {
      setDownloadingKey(null);
    }
  };

  const handleDownloadPng = async (cert: CertificateItem, render: CertificateRenderInput) => {
    const key = `png-${cert.id}`;
    setDownloadingKey(key);
    try {
      await downloadCertificatePng(render);
      onToast("Certificate PNG downloaded");
    } catch (err) {
      onToast(err instanceof Error ? err.message : "Could not export PNG.");
    } finally {
      setDownloadingKey(null);
    }
  };

  return (
    <section className={`view${active ? " on" : ""}`} data-view="certificates">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Your Certificates" />
          </h1>
          <p>Showcase your achievements with official QR-verified GDG certificates.</p>
        </div>
      </div>

      <div className="grid" id="certGrid">
        {loading && !certificates.length ? (
          <Card className="c12" dataK="generic">
            <GdgLoader label="Loading your certificates..." minHeight={180} />
          </Card>
        ) : renderInputs.length ? (
          renderInputs.map(({ item, render }) => (
            <Card key={item.id} className="c6 r6 ccard" dataK="generic">
              <div
                data-s
                style={{
                  borderRadius: 12,
                  overflow: "hidden",
                  border: "1px solid var(--line-2)",
                  background: "var(--surface-2)",
                }}
              >
                <CertificatePreviewCanvas certificate={render} />
              </div>

              <div
                data-s
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 10,
                  marginTop: 12,
                  flexWrap: "wrap",
                }}
              >
                <div>
                  <h4 style={{ margin: 0, fontSize: 16, fontWeight: 600 }}>
                    {item.eventTitle}
                  </h4>
                  <div
                    className="mono"
                    style={{
                      fontSize: 11.5,
                      color: "var(--muted)",
                      marginTop: 3,
                    }}
                  >
                    ID: {item.certificateCode} · Issued {formatIssuedDate(item.issuedAt)}
                  </div>
                </div>
                <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
                  <span className="pill ok">{item.certificateType || "Participation"}</span>
                  {item.coreTeamDomain ? (
                    <span className="pill">{item.coreTeamDomain}</span>
                  ) : null}
                </div>
              </div>

              <div className="cert-act" data-s style={{ flexWrap: "wrap" }}>
                <button
                  type="button"
                  className="btn p sm"
                  disabled={downloadingKey === `pdf-${item.id}`}
                  onClick={() => void handleDownloadPdf(item, render)}
                >
                  <Icon name="dl" />
                  {downloadingKey === `pdf-${item.id}` ? "Preparing PDF..." : "Download PDF"}
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  disabled={downloadingKey === `png-${item.id}`}
                  onClick={() => void handleDownloadPng(item, render)}
                >
                  <Icon name="dl" />
                  {downloadingKey === `png-${item.id}` ? "Preparing..." : "Download PNG"}
                </button>
                <a
                  href={`/verify-certificate?code=${encodeURIComponent(item.certificateCode)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn ghost sm"
                >
                  Verify QR
                </a>
              </div>
            </Card>
          ))
        ) : (
          <Card className="c12" dataK="generic">
            <div className="empty" style={{ padding: "40px 20px" }}>
              No certificates issued yet. Attend verified GDG events and workshops to unlock QR-verified certificates.
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}

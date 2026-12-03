"use client";

import React from "react";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { CertCloudLogo, Icon } from "../components/SvgSymbols";

export interface CertificateItem {
  title: string;
  issuedAt: string;
  downloadUrl?: string;
}

interface CertificatesViewProps {
  active: boolean;
  certificates?: CertificateItem[];
  onToast: (msg: string) => void;
}

export function CertificatesView({
  active,
  certificates = [],
  onToast,
}: CertificatesViewProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="certificates">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Your Certificates" />
          </h1>
          <p>Showcase your achievements with official GDG certificates.</p>
        </div>
      </div>

      <div className="grid" id="certGrid">
        {certificates.length ? (
          certificates.map((c) => (
            <Card key={`${c.title}-${c.issuedAt}`} className="c4 r6 ccard" dataK="generic">
              <div className="certp" data-s>
                <div className="in">
                  <div className="row">
                    <span className="mono">Certificate</span>
                    <CertCloudLogo />
                  </div>
                  <h4>{c.title}</h4>
                  <div className="iss">Issued on: {c.issuedAt}</div>
                </div>
              </div>
              <div className="cert-act" data-s>
                <a
                  href={c.downloadUrl || "#"}
                  className="btn ghost sm block"
                  onClick={(e) => {
                    if (!c.downloadUrl) {
                      e.preventDefault();
                      onToast("Certificate download not available yet");
                    }
                  }}
                >
                  <Icon name="dl" />
                  Download PDF
                </a>
              </div>
            </Card>
          ))
        ) : (
          <Card className="c12" dataK="generic">
            <div className="empty" style={{ padding: "40px 20px" }}>
              No certificates issued yet. Attend verified GDG events and workshops to unlock certificates.
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}

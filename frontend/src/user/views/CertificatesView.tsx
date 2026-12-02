"use client";

import React from "react";
import { CERTS } from "../data";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { CertCloudLogo, Icon } from "../components/SvgSymbols";

interface CertificatesViewProps {
  active: boolean;
  onToast: (msg: string) => void;
}

export function CertificatesView({ active, onToast }: CertificatesViewProps) {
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
        {CERTS.map((c) => (
          <Card key={c.t} className="c4 r6 ccard" dataK="generic">
            <div className="certp" data-s>
              <div className="in">
                <div className="row">
                  <span className="mono">Certificate</span>
                  <CertCloudLogo />
                </div>
                <h4>{c.t}</h4>
                <div className="iss">Issued on: {c.d}</div>
              </div>
            </div>
            <div className="cert-act" data-s>
              <a
                href="#"
                className="btn ghost sm block"
                data-toast="Connect a certificate file to enable PDF download"
                onClick={(e) => {
                  e.preventDefault();
                  onToast("Connect a certificate file to enable PDF download");
                }}
              >
                <Icon name="dl" />
                Download PDF
              </a>
            </div>
          </Card>
        ))}
      </div>
    </section>
  );
}

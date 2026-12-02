"use client";

import React, { useState } from "react";
import type { Certificate, Template } from "../types";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon, LogoMini } from "../components/SvgSymbols";

interface CertificatesViewProps {
  active: boolean;
  certTab: string;
  certs: Certificate[];
  tpls: Template[];
  onTabChange: (tab: string) => void;
  onBulkGenerate: () => void;
  onDownloadCert: (cert: Certificate) => void;
  onProcessDrop: (kind: "bulk" | "tpl", files: File[]) => void;
  onPickDrop: (kind: "bulk" | "tpl") => void;
}

export function CertificatesView({
  active,
  certTab,
  certs,
  tpls,
  onTabChange,
  onBulkGenerate,
  onDownloadCert,
  onProcessDrop,
  onPickDrop,
}: CertificatesViewProps) {
  const [overKind, setOverKind] = useState<"bulk" | "tpl" | null>(null);

  return (
    <section className={`view${active ? " on" : ""}`} data-view="certificates">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Certificates" />
          </h1>
          <p>Manage and issue certificates.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="bulkGen" onClick={onBulkGenerate}>
            <Icon name="upload" />
            Bulk Generate
          </button>
        </div>
      </div>

      <SlidingTabs
        name="certs"
        className="tabs-row"
        active={certTab}
        onChange={onTabChange}
        tabs={[
          { value: "issued", label: "Issued Certificates" },
          { value: "tpl", label: "Templates" },
        ]}
      />

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div id="certBody">
            {certTab === "issued" ? (
              <div className="cgrid">
                {certs.map((c) => (
                  <div key={c.id} className="certc row-i">
                    <div className="paper">
                      <LogoMini />
                      <small>GDG on Campus NSEC</small>
                      <small>Certificate of Participation</small>
                      <b>{c.t}</b>
                    </div>
                    <div className="meta">
                      <div>
                        <h4>{c.t}</h4>
                        <p>Issued: {c.d}</p>
                      </div>
                      <button
                        type="button"
                        className="ibtn sm"
                        data-a="dl"
                        data-id={c.id}
                        aria-label="Download"
                        onClick={() => onDownloadCert(c)}
                      >
                        <Icon name="dl" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <>
                <div
                  className={`drop row-i${overKind === "tpl" ? " over" : ""}`}
                  data-drop="tpl"
                  onClick={() => onPickDrop("tpl")}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setOverKind("tpl");
                  }}
                  onDragLeave={() => setOverKind(null)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setOverKind(null);
                    onProcessDrop("tpl", Array.from(e.dataTransfer.files));
                  }}
                >
                  <span className="tile t-ind">
                    <Icon name="upload" />
                  </span>
                  <b>Upload Template</b>
                  <span style={{ fontSize: "12.5px" }}>Drag &amp; drop or choose file (PNG, PDF)</span>
                </div>
                <div className="h4s mono" style={{ marginTop: "22px" }}>
                  Templates
                </div>
                <div className="rowl">
                  {tpls.map((t) => (
                    <div key={t.id} className="row-i">
                      <span className="tile t-purple">
                        <Icon name="cert" />
                      </span>
                      <div className="tx">
                        <b>{t.n}</b>
                        <span>{t.s}</span>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Bulk Issue</h3>
          </div>
          <p data-s style={{ color: "var(--text-2)", marginBottom: "16px" }}>
            Upload participant list to generate certificates in bulk.
          </p>
          <div
            className={`drop${overKind === "bulk" ? " over" : ""}`}
            data-s
            data-drop="bulk"
            onClick={() => onPickDrop("bulk")}
            onDragOver={(e) => {
              e.preventDefault();
              setOverKind("bulk");
            }}
            onDragLeave={() => setOverKind(null)}
            onDrop={(e) => {
              e.preventDefault();
              setOverKind(null);
              onProcessDrop("bulk", Array.from(e.dataTransfer.files));
            }}
          >
            <span className="tile t-ind">
              <Icon name="upload" />
            </span>
            <b>Upload Excel</b>
            <span style={{ fontSize: "12.5px" }}>.csv or .xlsx · drag &amp; drop or click</span>
          </div>
        </Card>
      </div>
    </section>
  );
}

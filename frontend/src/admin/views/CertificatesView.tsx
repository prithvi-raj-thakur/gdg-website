"use client";

import React from "react";
import type {
  CoreTeamCertificateLeaderboardItem,
  IssuedCertificateTemplateItem,
} from "@/lib/auth";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon, LogoMini } from "../components/SvgSymbols";

interface CertificatesViewProps {
  active: boolean;
  issuedTemplates: IssuedCertificateTemplateItem[];
  leaderboard: CoreTeamCertificateLeaderboardItem[];
}

function formatIssuedDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "—";
  return date.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function CertificatesView({
  active,
  issuedTemplates,
  leaderboard,
}: CertificatesViewProps) {
  const maxIssued = leaderboard[0]?.certificatesIssued || 1;

  return (
    <section className={`view${active ? " on" : ""}`} data-view="certificates">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Certificates" />
          </h1>
          <p>View issued certificate templates and Core Team certificate rankings.</p>
        </div>
      </div>

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div className="head">
            <h3>Issued Certificate Templates</h3>
            <span className="pill p-blue">{issuedTemplates.length}</span>
          </div>
          <div id="certBody">
            {issuedTemplates.length > 0 ? (
              <div className="cgrid">
                {issuedTemplates.map((tpl) => (
                  <div
                    key={`${tpl.eventId}-${tpl.certificateType}`}
                    className="certc row-i"
                  >
                    <div
                      className="paper"
                      style={{
                        position: "relative",
                        overflow: "hidden",
                        padding: tpl.templateImage ? 0 : undefined,
                      }}
                    >
                      {tpl.templateImage ? (
                        <img
                          src={tpl.templateImage}
                          alt={`${tpl.eventTitle} ${tpl.certificateType} template`}
                          style={{
                            width: "100%",
                            height: "100%",
                            objectFit: "cover",
                            display: "block",
                          }}
                        />
                      ) : (
                        <>
                          <LogoMini />
                          <small>GDG on Campus NSEC</small>
                          <small>Certificate of {tpl.certificateType}</small>
                          <b>{tpl.eventTitle}</b>
                        </>
                      )}
                      <span
                        className="pill p-blue"
                        style={{
                          position: "absolute",
                          top: 8,
                          right: 8,
                          fontSize: 10.5,
                          backdropFilter: "blur(6px)",
                        }}
                      >
                        {tpl.certificateType}
                      </span>
                    </div>
                    <div className="meta">
                      <div>
                        <h4>{tpl.eventTitle}</h4>
                        <p>
                          {tpl.coreTeamDomain} · {tpl.issuedCount} issued ·{" "}
                          {formatIssuedDate(tpl.lastIssuedAt)}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            ) : (
              <div
                style={{
                  padding: "36px 20px",
                  textAlign: "center",
                  color: "var(--text-2)",
                  fontSize: 13.5,
                }}
              >
                No certificate templates have been issued by Core Team yet.
              </div>
            )}
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Core Team Leaderboard</h3>
            <span className="mono" style={{ fontSize: 11.5, color: "var(--text-3)" }}>
              By certificates issued
            </span>
          </div>
          {leaderboard.length > 0 ? (
            <div className="cboard">
              {leaderboard.map((item, idx) => {
                const rank = idx + 1;
                const pct = Math.max(8, Math.round((item.certificatesIssued / maxIssued) * 100));
                return (
                  <div key={item.domain} className="cbar row-i">
                    <span className={`rk${rank <= 3 ? ` r${rank}` : ""}`}>{rank}</span>
                    <div className="av">{item.domain.slice(0, 1).toUpperCase()}</div>
                    <div className="tx">
                      <b>{item.domain}</b>
                      <small>
                        {item.eventsCount} {item.eventsCount === 1 ? "event" : "events"}
                      </small>
                    </div>
                    <div className="pbar">
                      <span className="pfill" style={{ width: `${pct}%` }} />
                    </div>
                    <span className="xp">
                      {item.certificatesIssued}{" "}
                      {item.certificatesIssued === 1 ? "cert" : "certs"}
                    </span>
                  </div>
                );
              })}
            </div>
          ) : (
            <div
              style={{
                padding: "28px 16px",
                textAlign: "center",
                color: "var(--text-2)",
                fontSize: 13,
              }}
            >
              <Icon name="cert" />
              <p style={{ marginTop: 8 }}>No certificates issued yet.</p>
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}

"use client";

import React from "react";
import { Icon } from "../components/SvgSymbols";

interface ProfileSectionProps {
  active: boolean;
  fullName: string;
  initialChar: string;
  domainName: string;
  onNewEvent: (e: React.MouseEvent<HTMLElement>) => void;
}

export function ProfileSection({
  active,
  fullName,
  initialChar,
  domainName,
  onNewEvent,
}: ProfileSectionProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="profile">
      <div className="page-head sm">
        <div>
          <h1>Core Team Profile</h1>
          <p>Your verified core team identity.</p>
        </div>
      </div>

      <div className="grid">
        <div className="card c8" data-k="list">
          <div className="row-i" style={{ gap: 18, marginBottom: 22 }}>
            <span
              className="av lg"
              style={{
                background: "#0e1424",
                color: "#fff",
                border: "1px solid rgba(255,255,255,.14)",
              }}
            >
              {initialChar}
            </span>
            <div className="tx">
              <b style={{ fontSize: 22, letterSpacing: "-.03em" }}>{fullName}</b>
              <span style={{ fontSize: 14 }}>Core Team · {domainName}</span>
            </div>
            <span className="st Verified">Verified</span>
          </div>

          <div className="prof-grid">
            <div className="kv">
              <span>Domain</span>
              <b>{domainName}</b>
            </div>
            <div className="kv">
              <span>Chapter</span>
              <b>GDG on Campus NSEC</b>
            </div>
            <div className="kv">
              <span>Role</span>
              <b>Core Team Member</b>
            </div>
            <div className="kv">
              <span>Status</span>
              <b>Verified</b>
            </div>
          </div>
        </div>

        <div className="card c4" data-k="list">
          <div className="head">
            <h3>Quick Actions</h3>
          </div>
          <button
            type="button"
            className="btn block"
            style={{ width: "100%" }}
            onClick={onNewEvent}
          >
            <Icon name="plus" />
            Create Event
          </button>
        </div>
      </div>
    </section>
  );
}

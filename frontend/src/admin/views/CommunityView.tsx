"use client";

import React, { useEffect, useState } from "react";
import type { CoreTeamRequestItem } from "@/lib/auth";
import { hue, nf } from "../utils";
import { Card } from "../components/Card";
import { FanGauge } from "../components/FanGauge";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface CommunityViewProps {
  active: boolean;
  coreTeamRequests: CoreTeamRequestItem[];
  busyRequestId?: string | null;
  query: string;
  domainFilter: string;
  sortKey: "n" | "e" | "r" | "j" | "s";
  sortDir: 1 | -1;
  onQueryChange: (q: string) => void;
  onDomainMenu: (anchor: HTMLButtonElement, domains: string[]) => void;
  onSort: (k: "n" | "e" | "r" | "j" | "s") => void;
  onExportMembers: () => void;
  onApproveRequest: (userId: string) => void;
  onRejectRequest: (userId: string) => void;
  onDeleteMember: (userId: string) => void;
}

export function CommunityView({
  active,
  coreTeamRequests,
  busyRequestId = null,
  query,
  domainFilter,
  sortKey,
  sortDir,
  onQueryChange,
  onDomainMenu,
  onSort,
  onExportMembers,
  onApproveRequest,
  onRejectRequest,
  onDeleteMember,
}: CommunityViewProps) {
  const [requestsPopupOpen, setRequestsPopupOpen] = useState(false);
  const [confirmDeleteMember, setConfirmDeleteMember] =
    useState<CoreTeamRequestItem | null>(null);

  useEffect(() => {
    if (!requestsPopupOpen && !confirmDeleteMember) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setRequestsPopupOpen(false);
        setConfirmDeleteMember(null);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [requestsPopupOpen, confirmDeleteMember]);

  const verifiedMembers = coreTeamRequests.filter((r) => r.status === "APPROVED");
  const pendingRequests = coreTeamRequests.filter((r) => r.status === "PENDING");
  const rejectedRequests = coreTeamRequests.filter((r) => r.status === "REJECTED");
  const verifiedPct = coreTeamRequests.length
    ? Math.round((verifiedMembers.length / coreTeamRequests.length) * 100)
    : 0;

  const domains = Array.from(
    new Set(verifiedMembers.map((m) => m.domain || "General"))
  ).sort();

  const q = query.trim().toLowerCase();
  const rows = verifiedMembers
    .filter((m) => {
      const dom = m.domain || "General";
      const matchesDomain = domainFilter === "all" || dom === domainFilter;
      const matchesQuery =
        !q || `${m.fullName} ${m.email} ${dom}`.toLowerCase().includes(q);
      return matchesDomain && matchesQuery;
    })
    .sort((a, b) => {
      let x: string | number = "";
      let y: string | number = "";
      if (sortKey === "n") {
        x = a.fullName.toLowerCase();
        y = b.fullName.toLowerCase();
      } else if (sortKey === "e") {
        x = a.email.toLowerCase();
        y = b.email.toLowerCase();
      } else if (sortKey === "r") {
        x = (a.domain || "General").toLowerCase();
        y = (b.domain || "General").toLowerCase();
      } else if (sortKey === "j") {
        x = new Date(a.createdAt).getTime();
        y = new Date(b.createdAt).getTime();
      } else {
        x = a.status;
        y = b.status;
      }
      return (x > y ? 1 : x < y ? -1 : 0) * sortDir;
    });

  const th = (k: "n" | "e" | "r" | "j" | "s", l: string) => (
    <button type="button" data-a="sort" data-k={k} onClick={() => onSort(k)}>
      {l}
      {sortKey === k ? (sortDir > 0 ? " ↑" : " ↓") : ""}
    </button>
  );

  return (
    <section className={`view${active ? " on" : ""}`} data-view="community">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Verified Core Team" />
          </h1>
          <p>Showing only verified Core Team members approved by Admin.</p>
        </div>
        <div className="ph-actions">
          <button
            type="button"
            className="btn ghost"
            data-a="exportMembers"
            onClick={onExportMembers}
          >
            <Icon name="dl" />
            Export
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => setRequestsPopupOpen(true)}
          >
            Pending Requests ({pendingRequests.length})
          </button>
        </div>
      </div>

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div className="toolbar" data-s>
            <label className="sbox">
              <Icon name="search" />
              <input
                id="mq"
                placeholder="Search verified core team members…"
                autoComplete="off"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="select"
              data-a="roleSel"
              onClick={(e) => onDomainMenu(e.currentTarget, domains)}
            >
              <span id="roleLbl">
                {domainFilter === "all" ? "All Domains" : domainFilter}
              </span>
              <Icon name="down" />
            </button>
          </div>
          <div id="mtable">
            <div className="tbl-wrap">
              <div
                className="tbl"
                style={{ "--cols": "1.9fr 2fr 1.4fr 1.1fr .9fr 96px" } as React.CSSProperties}
              >
                <div className="th mono">
                  {th("n", "Name")}
                  {th("e", "Email")}
                  {th("r", "Domain")}
                  {th("j", "Joined On")}
                  {th("s", "Status")}
                  <span>Action</span>
                </div>
                {rows.length ? (
                  rows.map((m) => {
                    const h = hue(m.fullName);
                    const dom = m.domain || "General";
                    const joined = new Date(m.createdAt).toLocaleDateString(
                      "en-US",
                      {
                        month: "short",
                        day: "numeric",
                        year: "numeric",
                      }
                    );
                    const isBusy = busyRequestId === m.id;
                    return (
                      <div key={m.id} className="tr row-i">
                        <span className="cell-n">
                          <span
                            className="av sm"
                            style={{
                              background: `var(--${h}-bg)`,
                              color: `var(--${h})`,
                            }}
                          >
                            {m.fullName.charAt(0).toUpperCase()}
                          </span>
                          <span className="n">{m.fullName}</span>
                        </span>
                        <span className="cell-m">{m.email}</span>
                        <span>
                          <span className="st Moderator">{dom}</span>
                        </span>
                        <span className="cell-m">{joined}</span>
                        <span>
                          <span className="st approved">Verified</span>
                        </span>
                        <span>
                          <button
                            type="button"
                            className="btn sm bad"
                            disabled={isBusy}
                            onClick={() => setConfirmDeleteMember(m)}
                          >
                            Delete
                          </button>
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty">
                    No verified Core Team members yet. Click &quot;Pending Requests&quot; to accept applicants.
                  </div>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Core Team Stats</h3>
          </div>
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: "18px",
              flexWrap: "wrap",
              justifyContent: "space-between",
            }}
          >
            <div style={{ flex: 1, minWidth: "130px" }}>
              <div className="mstat row-i">
                <div>
                  <span className="lbl">Verified Members</span>
                  <b className="num">{nf(verifiedMembers.length)}</b>
                </div>
              </div>
              <div className="mstat row-i">
                <div>
                  <span className="lbl">Pending Verification</span>
                  <b className="num">{nf(pendingRequests.length)}</b>
                </div>
              </div>
            </div>
            <FanGauge id="memRing" pct={verifiedPct} className="sm pop" />
          </div>
        </Card>
      </div>

      {/* Pending Requests Popup Modal */}
      {requestsPopupOpen && (
        <div
          className="mback on"
          role="dialog"
          aria-modal="true"
          aria-label="Pending Core Team Requests"
          onClick={(e) => {
            if (e.target === e.currentTarget) setRequestsPopupOpen(false);
          }}
        >
          <div className="modal" style={{ maxWidth: 620, width: "92vw" }}>
            <div className="mh">
              <div>
                <h3>Pending Core Team Requests</h3>
                <p>
                  Accept or reject Core Team verification requests directly from here.
                </p>
              </div>
              <button
                type="button"
                className="ibtn sm"
                aria-label="Close"
                onClick={() => setRequestsPopupOpen(false)}
              >
                <Icon name="x" />
              </button>
            </div>

            <div style={{ display: "grid", gap: 10, maxHeight: "55vh", overflowY: "auto", padding: "6px 0" }}>
              {pendingRequests.length ? (
                pendingRequests.map((req) => {
                  const isBusy = busyRequestId === req.id;
                  const h = hue(req.fullName);
                  return (
                    <div
                      key={req.id}
                      style={{
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "space-between",
                        gap: 12,
                        flexWrap: "wrap",
                        padding: "12px 14px",
                        borderRadius: 12,
                        border: "1px solid var(--line)",
                        background: "var(--surface-2)",
                      }}
                    >
                      <div style={{ display: "flex", alignItems: "center", gap: 10, minWidth: 0 }}>
                        <span
                          className="av sm"
                          style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}
                        >
                          {req.fullName.charAt(0).toUpperCase()}
                        </span>
                        <div style={{ minWidth: 0 }}>
                          <div style={{ fontWeight: 600, fontSize: 14 }}>
                            {req.fullName} ·{" "}
                            <span style={{ color: "var(--accent)" }}>
                              {req.domain || "General"}
                            </span>
                          </div>
                          <div className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                            {req.email}
                          </div>
                        </div>
                      </div>
                      <div style={{ display: "inline-flex", gap: 8 }}>
                        <button
                          type="button"
                          className="btn sm ok"
                          disabled={isBusy}
                          onClick={() => onApproveRequest(req.id)}
                        >
                          Accept
                        </button>
                        <button
                          type="button"
                          className="btn sm bad"
                          disabled={isBusy}
                          onClick={() => onRejectRequest(req.id)}
                        >
                          Reject
                        </button>
                      </div>
                    </div>
                  );
                })
              ) : (
                <div className="empty" style={{ padding: "22px 12px" }}>
                  No pending Core Team requests right now.
                </div>
              )}

              {rejectedRequests.length > 0 && (
                <div style={{ marginTop: 10, paddingTop: 10, borderTop: "1px solid var(--line)" }}>
                  <div className="mono" style={{ fontSize: 11, color: "var(--muted)", marginBottom: 8 }}>
                    Previously Rejected ({rejectedRequests.length})
                  </div>
                  <div style={{ display: "grid", gap: 8 }}>
                    {rejectedRequests.map((req) => {
                      const isBusy = busyRequestId === req.id;
                      return (
                        <div
                          key={req.id}
                          style={{
                            display: "flex",
                            alignItems: "center",
                            justifyContent: "space-between",
                            gap: 10,
                            padding: "10px 12px",
                            borderRadius: 10,
                            border: "1px solid var(--line)",
                            opacity: 0.85,
                          }}
                        >
                          <div>
                            <div style={{ fontWeight: 600, fontSize: 13 }}>
                              {req.fullName} ({req.domain || "General"})
                            </div>
                            <div className="mono" style={{ fontSize: 11.5, color: "var(--muted)" }}>
                              {req.email}
                            </div>
                          </div>
                          <div style={{ display: "inline-flex", gap: 6 }}>
                            <button
                              type="button"
                              className="btn sm ok"
                              disabled={isBusy}
                              onClick={() => onApproveRequest(req.id)}
                            >
                              Accept
                            </button>
                            <button
                              type="button"
                              className="btn sm bad"
                              disabled={isBusy}
                              onClick={() => onDeleteMember(req.id)}
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>

            <div className="mfoot">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setRequestsPopupOpen(false)}
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Core Team Confirmation Popup */}
      {confirmDeleteMember && (
        <div
          className="mback on"
          role="dialog"
          aria-modal="true"
          aria-label="Confirm Delete Core Team Member"
          onClick={(e) => {
            if (e.target === e.currentTarget) setConfirmDeleteMember(null);
          }}
        >
          <div className="modal" style={{ maxWidth: 440, width: "92vw" }}>
            <div className="mh">
              <div>
                <h3>Delete Core Team Member?</h3>
                <p>
                  This will remove <b>{confirmDeleteMember.fullName}</b> ({confirmDeleteMember.email}) from NeonDB.
                </p>
              </div>
              <button
                type="button"
                className="ibtn sm"
                aria-label="Close"
                onClick={() => setConfirmDeleteMember(null)}
              >
                <Icon name="x" />
              </button>
            </div>
            <div className="mfoot">
              <button
                type="button"
                className="btn ghost"
                onClick={() => setConfirmDeleteMember(null)}
              >
                Cancel
              </button>
              <button
                type="button"
                className="btn bad"
                disabled={busyRequestId === confirmDeleteMember.id}
                onClick={() => {
                  const id = confirmDeleteMember.id;
                  setConfirmDeleteMember(null);
                  onDeleteMember(id);
                }}
              >
                Yes, Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}

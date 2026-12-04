"use client";

import React from "react";
import type { CoreTeamRequestItem } from "@/lib/auth";
import type { Member } from "../types";
import { hue } from "../utils";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";
import { GdgLoader } from "@/components/GdgLoader";

interface TeamViewProps {
  active: boolean;
  isAdmin: boolean;
  coreTeamRequests: CoreTeamRequestItem[];
  coreTeamLoading?: boolean;
  busyRequestId?: string | null;
  members: Member[];
  onRefreshRequests: () => void;
  onApproveRequest: (userId: string) => void;
  onRejectRequest: (userId: string) => void;
  onInvite: () => void;
  onMemberMenu: (anchor: HTMLButtonElement, member: Member) => void;
}

export function TeamView({
  active,
  isAdmin,
  coreTeamRequests,
  coreTeamLoading,
  busyRequestId,
  members,
  onRefreshRequests,
  onApproveRequest,
  onRejectRequest,
  onInvite,
  onMemberMenu,
}: TeamViewProps) {
  const team = members.filter((m) => m.r !== "Member");
  const pendingCount = coreTeamRequests.filter((r) => r.status === "PENDING").length;

  return (
    <section className={`view${active ? " on" : ""}`} data-view="team">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Team Management" />
          </h1>
          <p>Verify Core Team requests and manage chapter organizers.</p>
        </div>
        <div className="ph-actions">
          {isAdmin && (
            <button type="button" className="btn ghost" onClick={onRefreshRequests}>
              Refresh Requests
            </button>
          )}
          <button type="button" className="btn" data-a="invite" onClick={onInvite}>
            <Icon name="plus" />
            Invite to Team
          </button>
        </div>
      </div>

      <div className="grid">
        {isAdmin ? (
          <Card className="c12" dataK="generic">
            <div className="head">
              <h3>
                Core Team Verification Requests
                {pendingCount > 0 ? ` (${pendingCount} Pending)` : ""}
              </h3>
            </div>
            <div className="tbl-wrap">
              <div
                className="tbl"
                style={{ "--cols": "1.8fr 1.4fr 2fr 1fr 190px" } as React.CSSProperties}
              >
                <div className="th mono">
                  <span>Name</span>
                  <span>Domain</span>
                  <span>Email</span>
                  <span>Status</span>
                  <span>Action</span>
                </div>
                {coreTeamLoading && !coreTeamRequests.length ? (
                  <GdgLoader label="Loading Core Team requests..." minHeight={160} />
                ) : coreTeamRequests.length ? (
                  coreTeamRequests.map((req) => {
                    const h = hue(req.fullName);
                    const statusClass =
                      req.status === "APPROVED"
                        ? "approved"
                        : req.status === "REJECTED"
                          ? "rejected"
                          : "pending";
                    const statusLabel =
                      req.status === "APPROVED"
                        ? "Verified"
                        : req.status === "REJECTED"
                          ? "Rejected"
                          : "Not Verified";
                    const isBusy = busyRequestId === req.id;

                    return (
                      <div key={req.id} className="tr row-i">
                        <span className="cell-n">
                          <span
                            className="av sm"
                            style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}
                          >
                            {req.fullName.charAt(0).toUpperCase()}
                          </span>
                          <span className="n">{req.fullName}</span>
                        </span>
                        <span>{req.domain || "General"}</span>
                        <span className="cell-m">{req.email}</span>
                        <span>
                          <span className={`st ${statusClass}`}>{statusLabel}</span>
                        </span>
                        <span style={{ display: "inline-flex", gap: 6, alignItems: "center" }}>
                          {req.status !== "APPROVED" && (
                            <button
                              type="button"
                              className="btn sm ok"
                              disabled={isBusy}
                              onClick={() => onApproveRequest(req.id)}
                            >
                              Accept
                            </button>
                          )}
                          {req.status !== "REJECTED" && (
                            <button
                              type="button"
                              className="btn sm bad"
                              disabled={isBusy}
                              onClick={() => onRejectRequest(req.id)}
                            >
                              Reject
                            </button>
                          )}
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty">
                    No Core Team registrations yet. When someone applies on the Core Team tab, they will appear here for verification.
                  </div>
                )}
              </div>
            </div>
          </Card>
        ) : (
          <Card className="c12" dataK="generic">
            <div className="empty">
              Signed in as verified Core Team. Only Admin can review, accept, or reject Core Team requests.
            </div>
          </Card>
        )}

        <Card className="c12" dataK="generic">
          <div className="head">
            <h3>Chapter Console Roster</h3>
          </div>
          <div id="teamBody">
            <div className="tbl-wrap">
              <div className="tbl" style={{ "--cols": "2.2fr 2.3fr 1fr 36px" } as React.CSSProperties}>
                <div className="th mono">
                  <span>Name</span>
                  <span>Email</span>
                  <span>Role</span>
                  <span />
                </div>
                {team.length ? (
                  team.map((m) => {
                    const h = hue(m.n);
                    return (
                      <div key={m.id} className="tr row-i">
                        <span className="cell-n">
                          <span className="av sm" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                            {m.n.charAt(0)}
                          </span>
                          <span className="n">{m.n}</span>
                        </span>
                        <span className="cell-m">{m.e}</span>
                        <span>
                          <span className={`st ${m.r}`}>{m.r}</span>
                        </span>
                        <button
                          type="button"
                          className="ibtn sm"
                          data-a="mmenu"
                          data-id={m.id}
                          aria-label="Actions"
                          onClick={(e) => onMemberMenu(e.currentTarget, m)}
                        >
                          <Icon name="more" />
                        </button>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty">No team members.</div>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

"use client";

import React from "react";
import type { Member } from "../types";
import { hue } from "../utils";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface TeamViewProps {
  active: boolean;
  members: Member[];
  onInvite: () => void;
  onMemberMenu: (anchor: HTMLButtonElement, member: Member) => void;
}

export function TeamView({ active, members, onInvite, onMemberMenu }: TeamViewProps) {
  const team = members.filter((m) => m.r !== "Member");

  return (
    <section className={`view${active ? " on" : ""}`} data-view="team">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Team Management" />
          </h1>
          <p>Admins and moderators who run the community.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="invite" onClick={onInvite}>
            <Icon name="plus" />
            Invite to Team
          </button>
        </div>
      </div>

      <div className="grid">
        <Card className="c12" dataK="generic">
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

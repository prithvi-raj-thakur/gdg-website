"use client";

import React from "react";
import type { Badge, Member } from "../types";
import { hue, nf } from "../utils";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface AchievementsViewProps {
  active: boolean;
  achTab: string;
  badges: Badge[];
  members: Member[];
  onTabChange: (tab: string) => void;
  onNewBadge: () => void;
  onEditBadge: (b: Badge) => void;
  onAdjustXp: (memberId: string, delta: number) => void;
}

export function AchievementsView({
  active,
  achTab,
  badges,
  members,
  onTabChange,
  onNewBadge,
  onEditBadge,
  onAdjustXp,
}: AchievementsViewProps) {
  const sortedMembers = members.slice().sort((a, b) => b.xp - a.xp);
  const maxXp = sortedMembers[0]?.xp || 1;

  return (
    <section className={`view${active ? " on" : ""}`} data-view="achievements">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Achievements" />
          </h1>
          <p>Create and manage badges &amp; XP.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="newBadge" onClick={onNewBadge}>
            <Icon name="plus" />
            New Badge
          </button>
        </div>
      </div>

      <SlidingTabs
        name="ach"
        className="tabs-row"
        active={achTab}
        onChange={onTabChange}
        tabs={[
          { value: "badges", label: "Badges" },
          { value: "xp", label: "XP Management" },
          { value: "lb", label: "Leaderboard" },
        ]}
      />

      <div className="grid">
        <Card className="c12" dataK="generic">
          <div id="achBody">
            {achTab === "badges" ? (
              <div className="cgrid">
                {badges.map((x) => (
                  <div
                    key={x.id}
                    className="bcard row-i"
                    data-a="editBadge"
                    data-id={x.id}
                    onClick={() => onEditBadge(x)}
                  >
                    <span className={`tile t-${x.c}`}>
                      <Icon name={x.ic} />
                    </span>
                    <h4>{x.n}</h4>
                    <p>{nf(x.xp)} XP</p>
                  </div>
                ))}
              </div>
            ) : achTab === "xp" ? (
              <div className="tbl-wrap">
                <div className="tbl" style={{ "--cols": "2fr 1fr 1.2fr" } as React.CSSProperties}>
                  <div className="th mono">
                    <span>Member</span>
                    <span>XP</span>
                    <span>Adjust</span>
                  </div>
                  {sortedMembers.map((m) => {
                    const h = hue(m.n);
                    return (
                      <div key={m.id} className="tr row-i">
                        <span className="cell-n">
                          <span className="av sm" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                            {m.n.charAt(0)}
                          </span>
                          <span className="n">{m.n}</span>
                        </span>
                        <span className="xp num" id={`xp-${m.id}`}>
                          {nf(m.xp)} XP
                        </span>
                        <span style={{ display: "flex", gap: "8px" }}>
                          <button
                            type="button"
                            className="xpbtn"
                            data-a="xp"
                            data-id={m.id}
                            data-d="-100"
                            aria-label="Remove 100 XP"
                            onClick={() => onAdjustXp(m.id, -100)}
                          >
                            −
                          </button>
                          <button
                            type="button"
                            className="xpbtn"
                            data-a="xp"
                            data-id={m.id}
                            data-d="100"
                            aria-label="Add 100 XP"
                            onClick={() => onAdjustXp(m.id, 100)}
                          >
                            +
                          </button>
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            ) : (
              <div className="rowl">
                {sortedMembers.map((m, i) => {
                  const h = hue(m.n);
                  return (
                    <div key={m.id} className="row-i">
                      <span className={`rank${i < 3 ? ` r${i + 1}` : ""}`}>{i + 1}</span>
                      <span className="av sm" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                        {m.n.charAt(0)}
                      </span>
                      <div className="tx">
                        <b style={{ fontWeight: 550, fontSize: "14px" }}>{m.n}</b>
                      </div>
                      <span className="pbar" style={{ maxWidth: "220px" }}>
                        <i className="pfill" style={{ width: `${Math.round((m.xp / maxXp) * 100)}%` }} />
                      </span>
                      <span className="xp num">{nf(m.xp)} XP</span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}

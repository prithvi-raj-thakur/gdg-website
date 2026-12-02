"use client";

import React from "react";
import type { Member } from "../types";
import { hue, pdate } from "../utils";
import { Card } from "../components/Card";
import { FanGauge } from "../components/FanGauge";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface CommunityViewProps {
  active: boolean;
  members: Member[];
  query: string;
  roleFilter: string;
  sortKey: "n" | "e" | "r" | "j" | "s";
  sortDir: 1 | -1;
  onQueryChange: (q: string) => void;
  onRoleMenu: (anchor: HTMLButtonElement) => void;
  onSort: (k: "n" | "e" | "r" | "j" | "s") => void;
  onMemberMenu: (anchor: HTMLButtonElement, member: Member) => void;
  onExportMembers: () => void;
  onInvite: () => void;
}

export function CommunityView({
  active,
  members,
  query,
  roleFilter,
  sortKey,
  sortDir,
  onQueryChange,
  onRoleMenu,
  onSort,
  onMemberMenu,
  onExportMembers,
  onInvite,
}: CommunityViewProps) {
  const q = query.toLowerCase();
  const rows = members
    .filter((m) => (roleFilter === "all" || m.r === roleFilter) && (!q || (m.n + m.e).toLowerCase().includes(q)))
    .sort((a, b) => {
      const x = sortKey === "j" ? pdate(a.j) : a[sortKey] || "";
      const y = sortKey === "j" ? pdate(b.j) : b[sortKey] || "";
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
            <SplitWords text="Members" />
          </h1>
          <p>Manage your community members.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn ghost" data-a="exportMembers" onClick={onExportMembers}>
            <Icon name="dl" />
            Export
          </button>
          <button type="button" className="btn" data-a="invite" onClick={onInvite}>
            <Icon name="plus" />
            Invite Members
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
                placeholder="Search members…"
                autoComplete="off"
                value={query}
                onChange={(e) => onQueryChange(e.target.value)}
              />
            </label>
            <button type="button" className="select" data-a="roleSel" onClick={(e) => onRoleMenu(e.currentTarget)}>
              <span id="roleLbl">{roleFilter === "all" ? "All Roles" : roleFilter}</span>
              <Icon name="down" />
            </button>
          </div>
          <div id="mtable">
            <div className="tbl-wrap">
              <div className="tbl" style={{ "--cols": "2.2fr 2.3fr .9fr 1.2fr .9fr 36px" } as React.CSSProperties}>
                <div className="th mono">
                  {th("n", "Name")}
                  {th("e", "Email")}
                  {th("r", "Role")}
                  {th("j", "Joined On")}
                  {th("s", "Status")}
                  <span />
                </div>
                {rows.length ? (
                  rows.map((m) => {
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
                        <span className="cell-m">{m.j}</span>
                        <span>
                          <span className={`st ${m.s}`}>{m.s}</span>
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
                  <div className="empty">No members match.</div>
                )}
              </div>
            </div>
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Member Stats</h3>
          </div>
          <div style={{ display: "flex", alignItems: "center", gap: "18px", flexWrap: "wrap", justifyContent: "space-between" }}>
            <div style={{ flex: 1, minWidth: "130px" }}>
              <div className="mstat row-i">
                <div>
                  <span className="lbl">Total Members</span>
                  <b className="num" data-count="12500" data-fmt="k">
                    12.5K
                  </b>
                </div>
              </div>
              <div className="mstat row-i">
                <div>
                  <span className="lbl">Active Members</span>
                  <b className="num" data-count="11800" data-fmt="k">
                    11.8K
                  </b>
                </div>
              </div>
            </div>
            <FanGauge id="memRing" pct={94} className="sm pop" />
          </div>
        </Card>
      </div>
    </section>
  );
}

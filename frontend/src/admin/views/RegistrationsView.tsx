"use client";

import React from "react";
import { REGS } from "../data";
import { hue } from "../utils";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface RegistrationsViewProps {
  active: boolean;
  regTab: string;
  onTabChange: (tab: string) => void;
  onExportRegs: () => void;
}

export function RegistrationsView({ active, regTab, onTabChange, onExportRegs }: RegistrationsViewProps) {
  const rows = REGS.filter((r) => regTab === "all" || r[3] === regTab);

  return (
    <section className={`view${active ? " on" : ""}`} data-view="registrations">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Registrations" />
          </h1>
          <p>Track who registered, attended or missed each event.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn ghost" data-a="exportRegs" onClick={onExportRegs}>
            <Icon name="dl" />
            Export
          </button>
        </div>
      </div>

      <SlidingTabs
        name="regs"
        className="tabs-row"
        active={regTab}
        onChange={onTabChange}
        tabs={[
          { value: "all", label: "All" },
          { value: "Registered", label: "Registered" },
          { value: "Attended", label: "Attended" },
          { value: "NoShow", label: "No Show" },
        ]}
      />

      <div className="grid">
        <Card className="c12" dataK="generic">
          <div id="regtable">
            <div className="tbl-wrap">
              <div className="tbl" style={{ "--cols": "2fr 2.2fr 1.3fr 1fr" } as React.CSSProperties}>
                <div className="th mono">
                  <span>Member</span>
                  <span>Event</span>
                  <span>Registered On</span>
                  <span>Status</span>
                </div>
                {rows.length ? (
                  rows.map((r, i) => {
                    const h = hue(r[0]);
                    return (
                      <div key={i} className="tr row-i">
                        <span className="cell-n">
                          <span className="av sm" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                            {r[0].charAt(0)}
                          </span>
                          <span className="n">{r[0]}</span>
                        </span>
                        <span className="cell-m">{r[1]}</span>
                        <span className="cell-m">{r[2]}</span>
                        <span>
                          <span className={`st ${r[3]}`}>{r[3] === "NoShow" ? "No Show" : r[3]}</span>
                        </span>
                      </div>
                    );
                  })
                ) : (
                  <div className="empty">Nothing here.</div>
                )}
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

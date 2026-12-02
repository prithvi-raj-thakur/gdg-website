"use client";

import React from "react";
import { LB } from "../data";
import { hue, nf } from "../utils";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface LeaderboardViewProps {
  active: boolean;
  lbTab: "month" | "year" | "all";
  onTabChange: (tab: "month" | "year" | "all") => void;
}

export function LeaderboardView({ active, lbTab, onTabChange }: LeaderboardViewProps) {
  const rows = LB[lbTab];
  const top = rows.slice(0, 3);
  const rest = rows.slice(3);

  const renderPod = (r: [string, number], rank: number) => {
    const you = r[0] === "You";
    const h = hue(r[0]);
    return (
      <div key={`${rank}-${r[0]}`} className={`pod p${rank}`}>
        {rank === 1 && (
          <span className="crown">
            <Icon name="crown" />
          </span>
        )}
        <span
          className="av"
          style={
            you
              ? { background: "var(--text)", color: "var(--bg)" }
              : { background: `var(--${h}-bg)`, color: `var(--${h})` }
          }
        >
          {r[0].charAt(0)}
        </span>
        <div className="nm">{r[0]}</div>
        <div className="px num">
          <span data-count={r[1]} data-comma="1">
            {nf(r[1])}
          </span>{" "}
          XP
        </div>
        <div className="ped">{rank}</div>
      </div>
    );
  };

  return (
    <section className={`view${active ? " on" : ""}`} data-view="leaderboard">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Leaderboard" />
          </h1>
          <p>See where you stand among fellow GDG members!</p>
        </div>
        <div className="ph-actions">
          <SlidingTabs
            name="lb"
            active={lbTab}
            onChange={(v) => onTabChange(v as "month" | "year" | "all")}
            tabs={[
              { value: "month", label: "This Month" },
              { value: "year", label: "This Year" },
              { value: "all", label: "All Time" },
            ]}
          />
        </div>
      </div>

      <div className="grid">
        <Card className="c5" dataK="podium">
          <div className="podium" id="podium">
            {renderPod(top[1], 2)}
            {renderPod(top[0], 1)}
            {renderPod(top[2], 3)}
          </div>
        </Card>

        <Card className="c7" dataK="ltable">
          <div id="ltable">
            <div className="ltr-h mono">
              <span>#</span>
              <span>Name</span>
              <span>XP</span>
            </div>
            {rest.map((r, i) => {
              const you = r[0] === "You";
              const h = hue(r[0]);
              return (
                <div key={r[0]} className={`ltr${you ? " you" : ""}`}>
                  <span className="rk">{i + 4}</span>
                  <span className="who">
                    <span
                      className="av"
                      style={
                        you
                          ? { background: "var(--accent)", color: "#fff" }
                          : { background: `var(--${h}-bg)`, color: `var(--${h})` }
                      }
                    >
                      {r[0].charAt(0)}
                    </span>
                    <span className="nm">{r[0]}</span>
                  </span>
                  <span className="xp num">
                    <span data-count={r[1]} data-comma="1">
                      {nf(r[1])}
                    </span>{" "}
                    XP
                  </span>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </section>
  );
}

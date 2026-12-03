"use client";

import React from "react";
import type { BuilderItem } from "../types";
import { hue, nf } from "../utils";

interface LeaderboardSectionProps {
  active: boolean;
  builders: BuilderItem[];
}

export function LeaderboardSection({ active, builders }: LeaderboardSectionProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="leaderboard">
      <div className="page-head sm">
        <div>
          <h1>Leaderboard</h1>
          <p>Top campus builders ranked by XP.</p>
        </div>
      </div>

      <div className="grid">
        <div className="card c12" data-k="list">
          <div id="lbList">
            {builders.map((b, i) => {
              const h = hue(b.n);
              return (
                <div key={`${b.n}-${i}`} className="row-i brow">
                  <span className="rk">#{i + 1}</span>
                  <span
                    className="av sm"
                    style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}
                  >
                    {b.n.charAt(0).toUpperCase()}
                  </span>
                  <div className="tx">
                    <b>{b.n}</b>
                    <span className="lv">
                      Lv.{b.lv ?? 1} · {b.levelName || "Curious Spark"}
                    </span>
                  </div>
                  <span className="xpv">{nf(b.xp)} XP</span>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </section>
  );
}

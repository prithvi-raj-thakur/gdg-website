"use client";

import React from "react";
import { BADGES, CATN } from "../data";
import type { UserRoute } from "../types";
import { nf } from "../utils";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface AchievementsViewProps {
  active: boolean;
  xp: number;
  bgTab: string;
  onTabChange: (tab: string) => void;
  onNavigate: (route: UserRoute) => void;
  onToast: (msg: string) => void;
}

export function AchievementsView({
  active,
  xp,
  bgTab,
  onTabChange,
  onNavigate,
  onToast,
}: AchievementsViewProps) {
  const list = BADGES.filter((b) => bgTab === "all" || b.cat === bgTab);

  return (
    <section className={`view${active ? " on" : ""}`} data-view="achievements">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Achievements" />
          </h1>
          <p>Your journey, your milestones!</p>
        </div>
        <div className="chips-row">
          <Card className="sc" dataK="generic">
            <span className="tile t-yellow pop">
              <Icon name="trophy" />
            </span>
            <div data-s>
              <b className="num" data-count="12">
                12
              </b>
              <span className="mono">Total Achievements</span>
            </div>
          </Card>
          <Card className="sc" dataK="generic">
            <span className="tile t-blue pop">
              <Icon name="star" />
            </span>
            <div data-s>
              <b className="num" data-xp data-comma="1" data-count={xp}>
                {nf(xp)}
              </b>
              <span className="mono">Total XP</span>
            </div>
          </Card>
          <Card className="sc" dataK="generic">
            <span className="tile t-red pop">
              <Icon name="flame" />
            </span>
            <div data-s>
              <b className="num" data-count="8">
                8
              </b>
              <span className="mono">Streak</span>
            </div>
          </Card>
        </div>
      </div>

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div className="a-hero">
            <svg className="trophy pop" viewBox="0 0 120 130">
              <path d="M34 14h52v34a26 26 0 01-52 0z" fill="url(#gold)" />
              <path
                d="M34 22H16v8c0 12 8 20 20 22M86 22h18v8c0 12-8 20-20 22"
                fill="none"
                stroke="url(#gold)"
                strokeWidth="7"
                strokeLinecap="round"
              />
              <rect x="54" y="72" width="12" height="20" fill="url(#gold)" />
              <rect x="38" y="92" width="44" height="12" rx="3" fill="url(#gold)" />
              <rect x="30" y="104" width="60" height="12" rx="3" fill="#c98a00" />
            </svg>
            <div style={{ flex: 1, minWidth: 0 }}>
              <h2 data-s>Growth Explorer</h2>
              <p data-s>Attend 5 events and take part in 3 workshops.</p>
              <div className="prow" data-s>
                <div className="pbar">
                  <i className="pfill" style={{ width: "80%" }} />
                </div>
                <span className="num">4 / 5</span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="nm-card">
            <span className="mono" data-s>
              Next Milestone
            </span>
            <h3 data-s>Top Contributor</h3>
            <p data-s>Contribute to open source and earn 50 XP.</p>
            <button
              type="button"
              className="go pop"
              data-go="profile"
              aria-label="Open profile"
              onClick={() => onNavigate("profile")}
            >
              <Icon name="arrow" />
            </button>
          </div>
        </Card>

        <Card className="c12" dataK="achgrid">
          <div className="head">
            <h3>All Achievements</h3>
          </div>
          <SlidingTabs
            name="badges"
            active={bgTab}
            onChange={onTabChange}
            tabs={[
              { value: "all", label: "All Badges (12)" },
              { value: "event", label: "Event Badges (5)" },
              { value: "skill", label: "Skill Badges (4)" },
              { value: "special", label: "Special (3)" },
            ]}
          />
          <div className="bgrid" id="bgrid">
            {list.map((b) => {
              const sub = b.date || CATN[b.cat];
              return (
                <div
                  key={b.n}
                  className="abadge"
                  onClick={() => onToast(`${b.n} · ${sub}`)}
                >
                  <span className={`tile t-${b.c}`}>
                    <Icon name={b.ic} />
                  </span>
                  <h4>{b.n}</h4>
                  <p>{sub}</p>
                </div>
              );
            })}
          </div>
        </Card>
      </div>
    </section>
  );
}

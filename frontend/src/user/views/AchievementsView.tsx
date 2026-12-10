"use client";

import React from "react";
import type { AchievementsResponse } from "@/lib/auth";
import { CATN } from "../data";
import { resolveLevelProgress } from "../levels";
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
  data: AchievementsResponse | null;
  onTabChange: (tab: string) => void;
  onNavigate: (route: UserRoute) => void;
  onToast: (msg: string) => void;
}

export function AchievementsView({
  active,
  xp,
  bgTab,
  data,
  onTabChange,
  onNavigate,
  onToast,
}: AchievementsViewProps) {
  const effectiveXp = data?.totalXp ?? xp;
  const progress = resolveLevelProgress(effectiveXp);
  const allBadges = data?.badges ?? [];
  const transactions = data?.transactions ?? [];

  const list = allBadges.filter(
    (b) => bgTab === "all" || b.category.toLowerCase() === bgTab
  );

  const eventCount = allBadges.filter((b) => b.category.toLowerCase() === "event").length;
  const skillCount = allBadges.filter((b) => b.category.toLowerCase() === "skill").length;
  const specialCount = allBadges.filter((b) => b.category.toLowerCase() === "special").length;

  const pctWidth = `${Math.round(progress.pct * 100)}%`;

  return (
    <section className={`view${active ? " on" : ""}`} data-view="achievements">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Achievements" />
          </h1>
          <p>Your real XP, 7-level progression, and custom badges.</p>
        </div>
        <div className="chips-row">
          <Card className="sc" dataK="generic">
            <span className="tile t-yellow pop">
              <Icon name="trophy" />
            </span>
            <div data-s>
              <b className="num">{data?.earnedBadgesCount ?? 0}</b>
              <span className="mono">Earned Badges</span>
            </div>
          </Card>
          <Card className="sc" dataK="generic">
            <span className="tile t-blue pop">
              <Icon name="star" />
            </span>
            <div data-s>
              <b className="num" data-xp>
                {nf(effectiveXp)}
              </b>
              <span className="mono">Total XP</span>
            </div>
          </Card>
          <Card className="sc" dataK="generic">
            <span className="tile t-red pop">
              <Icon name="cal" />
            </span>
            <div data-s>
              <b className="num">{data?.eventsAttendedCount ?? 0}</b>
              <span className="mono">Events Attended</span>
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
              <h2 data-s>
                Level {progress.level} · {progress.name}
              </h2>
              <p data-s>{progress.tagline}</p>
              <div className="prow" data-s>
                <div className="pbar">
                  <i className="pfill" style={{ width: pctWidth }} />
                </div>
                <span className="num">
                  {progress.nextLevelXp != null
                    ? `${nf(progress.totalXp)} / ${nf(progress.nextLevelXp)}`
                    : `${nf(progress.totalXp)} XP`}
                </span>
              </div>
            </div>
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="nm-card">
            <span className="mono" data-s>
              {progress.nextLevel != null ? "Next Level" : "Max Level"}
            </span>
            <h3 data-s>
              {progress.nextLevel != null
                ? `Level ${progress.nextLevel} · ${progress.nextLevelName}`
                : "Campus Legend"}
            </h3>
            <p data-s>
              {progress.nextLevel != null
                ? `Earn ${nf(progress.xpToNext)} more XP via GitHub OAuth (+20), social links (+5 each), events, and badges.`
                : "You have reached Level 7 — the highest rank on campus!"}
            </p>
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
            <h3>Badges</h3>
          </div>
          <SlidingTabs
            name="badges"
            active={bgTab}
            onChange={onTabChange}
            tabs={[
              { value: "all", label: `All Badges (${allBadges.length})` },
              { value: "event", label: `Event Badges (${eventCount})` },
              { value: "skill", label: `Skill Badges (${skillCount})` },
              { value: "special", label: `Special (${specialCount})` },
            ]}
          />
          <div className="bgrid" id="bgrid">
            {list.length ? (
              list.map((b) => {
                const catKey = (
                  b.category.toLowerCase() in CATN ? b.category.toLowerCase() : "special"
                ) as keyof typeof CATN;
                const sub = b.earned && b.awardedAt
                  ? `Earned · ${new Date(b.awardedAt).toLocaleDateString("en-US", {
                      day: "numeric",
                      month: "short",
                      year: "numeric",
                    })}`
                  : `${CATN[catKey]} · +${b.xpReward} XP`;
                return (
                  <div
                    key={b.id}
                    className="abadge"
                    style={b.earned ? undefined : { opacity: 0.55 }}
                    onClick={() =>
                      onToast(`${b.name} · ${sub}${b.description ? ` — ${b.description}` : ""}`)
                    }
                  >
                    {b.imageUrl ? (
                      <span
                        className="tile"
                        style={{
                          padding: 0,
                          overflow: "hidden",
                          background: "var(--surface-2)",
                        }}
                      >
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={b.imageUrl}
                          alt={b.name}
                          style={{ width: "100%", height: "100%", objectFit: "cover" }}
                        />
                      </span>
                    ) : (
                      <span className={`tile t-${b.color || "blue"}`}>
                        <Icon name={b.icon || "star"} />
                      </span>
                    )}
                    <h4>{b.name}</h4>
                    <p>{sub}</p>
                  </div>
                );
              })
            ) : (
              <div className="empty" style={{ gridColumn: "1 / -1" }}>
                No badges assigned yet. Badges awarded by Core Team will appear here.
              </div>
            )}
          </div>
        </Card>

        <Card className="c12" dataK="generic">
          <div className="head">
            <h3>XP History</h3>
          </div>
          {transactions.length ? (
            <div style={{ display: "grid", gap: 8 }}>
              {transactions.slice(0, 12).map((tx) => (
                <div
                  key={tx.id}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: 12,
                    padding: "10px 14px",
                    borderRadius: 12,
                    border: "1px solid var(--line)",
                    background: "var(--surface-2, rgba(255,255,255,0.02))",
                  }}
                >
                  <div>
                    <div style={{ fontWeight: 500 }}>{tx.description}</div>
                    <div className="mono" style={{ fontSize: 12, color: "var(--muted)" }}>
                      {new Date(tx.createdAt).toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  </div>
                  <span className="num" style={{ fontWeight: 700, color: "var(--blue)" }}>
                    +{nf(tx.amount)} XP
                  </span>
                </div>
              ))}
            </div>
          ) : (
            <div className="empty">
              No XP transactions yet. Connect GitHub (+20 XP) or add social links (+5 XP each) in your profile to start earning!
            </div>
          )}
        </Card>
      </div>
    </section>
  );
}

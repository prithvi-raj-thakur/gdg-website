"use client";

import React from "react";
import type {
  LeaderboardEntry,
  LeaderboardResponse,
  XpTransactionItem,
} from "@/lib/auth";
import { LEVELS, resolveLevelProgress } from "../levels";
import { hue, nf } from "../utils";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface LeaderboardViewProps {
  active: boolean;
  lbTab: "month" | "year" | "all";
  data: LeaderboardResponse | null;
  xp: number;
  transactions: XpTransactionItem[];
  loading?: boolean;
  onTabChange: (tab: "month" | "year" | "all") => void;
}

export function LeaderboardView({
  active,
  lbTab,
  data,
  xp,
  transactions,
  loading,
  onTabChange,
}: LeaderboardViewProps) {
  const entries = data?.entries ?? [];
  const top = entries.slice(0, 3);
  const rest = entries.slice(3);
  const levelProgress = resolveLevelProgress(xp);

  const renderPod = (entry: LeaderboardEntry | undefined, slotRank: number) => {
    if (!entry) return null;
    const h = hue(entry.fullName);
    const label = entry.isCurrentUser ? `${entry.fullName} (You)` : entry.fullName;
    return (
      <div key={entry.userId} className={`pod p${slotRank}`}>
        {slotRank === 1 && (
          <span className="crown">
            <Icon name="crown" />
          </span>
        )}
        <span
          className="av"
          style={
            entry.isCurrentUser
              ? { background: "var(--text)", color: "var(--bg)" }
              : { background: `var(--${h}-bg)`, color: `var(--${h})` }
          }
        >
          {entry.fullName.charAt(0).toUpperCase()}
        </span>
        <div className="nm" title={label}>
          {label}
        </div>
        <div className="px num">
          <span>{nf(entry.xp)}</span> XP
        </div>
        <div className="ped">{slotRank}</div>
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
          <p>
            See where you stand among fellow GDG members!
            {data?.currentUserRank != null
              ? ` Your rank: #${data.currentUserRank} (${nf(data.currentUserXp)} XP)`
              : ""}
          </p>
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
          {loading && !entries.length ? (
            <div className="empty">Loading rankings...</div>
          ) : entries.length ? (
            <div className="podium" id="podium">
              {renderPod(top[1], 2)}
              {renderPod(top[0], 1)}
              {renderPod(top[2], 3)}
            </div>
          ) : (
            <div className="empty">No participants on the leaderboard yet.</div>
          )}
        </Card>

        <Card className="c7" dataK="ltable">
          <div className="lb-insights" id="ltable">
            <div>
              <div className="lb-subhead">
                <h3>Level Timeline</h3>
                <span className="mono">Lv.{levelProgress.level} / 7</span>
              </div>
              <div className="lv-timeline">
                {LEVELS.map((lvl) => {
                  const isCurrent = lvl.level === levelProgress.level;
                  const isDone = lvl.level < levelProgress.level;
                  const rangeLabel =
                    lvl.nextLevelXp != null
                      ? `${nf(lvl.minXp)}–${nf(lvl.nextLevelXp - 1)} XP`
                      : `${nf(lvl.minXp)}+ XP`;

                  return (
                    <React.Fragment key={lvl.level}>
                      <div
                        className={`lv-item${isCurrent ? " cur" : isDone ? " done" : " lock"}`}
                      >
                        <span className="lv-dot">
                          {isDone ? <Icon name="check" /> : lvl.level}
                        </span>
                        <div className="lv-meta">
                          <div className="lv-name">{lvl.name}</div>
                          <div className="lv-range">{rangeLabel}</div>
                        </div>
                        <span
                          className="mono"
                          style={{
                            fontSize: 11,
                            color: isCurrent
                              ? "var(--accent)"
                              : isDone
                                ? "#34a853"
                                : "var(--muted)",
                          }}
                        >
                          {isCurrent ? "Active" : isDone ? "Done" : "Locked"}
                        </span>
                      </div>

                      {isCurrent && (
                        <div className="lv-here">
                          <div className="lv-here-top">
                            <span className="lv-here-tag">
                              <i />
                              You are here
                            </span>
                            <span className="num mono" style={{ color: "var(--text-2)" }}>
                              {levelProgress.nextLevelXp != null
                                ? `${nf(levelProgress.totalXp)} / ${nf(levelProgress.nextLevelXp)} XP`
                                : `${nf(levelProgress.totalXp)} XP · Max`}
                            </span>
                          </div>
                          <div className="lv-here-bar">
                            <i style={{ width: `${Math.round(levelProgress.pct * 100)}%` }} />
                          </div>
                          <div className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>
                            {levelProgress.nextLevel != null
                              ? `${nf(levelProgress.xpToNext)} XP needed for Level ${levelProgress.nextLevel} (${levelProgress.nextLevelName})`
                              : "All 7 levels unlocked!"}
                          </div>
                        </div>
                      )}
                    </React.Fragment>
                  );
                })}
              </div>
            </div>

            <div>
              <div className="lb-subhead">
                <h3>XP Logs</h3>
                <span className="mono">{nf(levelProgress.totalXp)} XP Total</span>
              </div>
              {transactions.length ? (
                <div className="xp-log-list">
                  {transactions.map((tx) => (
                    <div key={tx.id} className="xp-log-row">
                      <div className="xp-log-main">
                        <div className="xp-log-title" title={tx.description}>
                          {tx.description}
                        </div>
                        <div className="xp-log-date">
                          {new Date(tx.createdAt).toLocaleDateString("en-US", {
                            day: "numeric",
                            month: "short",
                            year: "numeric",
                          })}
                        </div>
                      </div>
                      <span className="xp-log-amt">+{nf(tx.amount)} XP</span>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="empty">
                  No XP logs yet. Connect GitHub (+20 XP) or add social links (+5 XP each) in your Profile.
                </div>
              )}
            </div>
          </div>
        </Card>

        {rest.length > 0 && (
          <Card className="c12" dataK="generic">
            <div className="head">
              <h3>All Member Rankings (#4+)</h3>
            </div>
            <div className="ltr-h mono">
              <span>#</span>
              <span>Name</span>
              <span>XP</span>
            </div>
            {rest.map((entry) => {
              const h = hue(entry.fullName);
              const displayName = entry.isCurrentUser
                ? `${entry.fullName} (You)`
                : entry.fullName;
              return (
                <div
                  key={entry.userId}
                  className={`ltr${entry.isCurrentUser ? " you" : ""}`}
                >
                  <span className="rk">{entry.rank}</span>
                  <span className="who">
                    <span
                      className="av"
                      style={
                        entry.isCurrentUser
                          ? { background: "var(--accent)", color: "#fff" }
                          : {
                              background: `var(--${h}-bg)`,
                              color: `var(--${h})`,
                            }
                      }
                    >
                      {entry.fullName.charAt(0).toUpperCase()}
                    </span>
                    <span className="nm">
                      {displayName}
                      <span
                        className="mono"
                        style={{
                          marginLeft: 8,
                          fontSize: 11,
                          color: "var(--muted)",
                        }}
                      >
                        Lv.{entry.level} · {entry.levelName}
                      </span>
                    </span>
                  </span>
                  <span className="xp num">
                    <span>{nf(entry.xp)}</span> XP
                  </span>
                </div>
              );
            })}
          </Card>
        )}
      </div>
    </section>
  );
}

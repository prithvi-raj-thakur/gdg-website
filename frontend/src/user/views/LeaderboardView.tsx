"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import {
  Award,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Crown,
  Flame,
  GitBranch,
  Link2,
  Lock,
  Sparkles,
  Trophy,
  Users,
} from "lucide-react";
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
import { UserAvatar } from "../components/UserAvatar";
import { GdgLoader } from "@/components/GdgLoader";

interface LeaderboardViewProps {
  active: boolean;
  lbTab: "month" | "year" | "all";
  data: LeaderboardResponse | null;
  xp: number;
  transactions: XpTransactionItem[];
  loading?: boolean;
  onTabChange: (tab: "month" | "year" | "all") => void;
}

const TX_META: Record<
  XpTransactionItem["sourceType"],
  { label: string; tone: "blue" | "green" | "yellow" | "red"; Icon: typeof GitBranch }
> = {
  GITHUB_OAUTH: { label: "GitHub", tone: "blue", Icon: GitBranch },
  SOCIAL_LINK: { label: "Profile", tone: "green", Icon: Link2 },
  EVENT_ATTENDANCE: { label: "Event", tone: "yellow", Icon: CalendarCheck },
  BADGE: { label: "Badge", tone: "red", Icon: Award },
};

function formatTxDate(iso: string): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return "";
  return dt.toLocaleDateString("en-US", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });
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
  const rootRef = useRef<HTMLElement>(null);
  const [showAllLogs, setShowAllLogs] = useState(false);

  const entries = data?.entries ?? [];
  const top = entries.slice(0, 3);
  const rest = entries.slice(3);
  const topXp = Math.max(1, entries[0]?.xp ?? 1);
  const levelProgress = resolveLevelProgress(xp);

  const visibleTransactions = showAllLogs ? transactions : transactions.slice(0, 6);
  const hasMoreLogs = transactions.length > 6;

  // Smooth GSAP reveal when leaderboard becomes active or period tab switches
  useLayoutEffect(() => {
    if (!active) return;
    const root = rootRef.current;
    if (!root) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    const ctx = gsap.context(() => {
      const podCards = root.querySelectorAll(".lb-pod-card");
      if (podCards.length) {
        gsap.fromTo(
          podCards,
          { y: 22, opacity: 0, scale: 0.96 },
          {
            y: 0,
            opacity: 1,
            scale: 1,
            duration: 0.65,
            stagger: 0.08,
            ease: "expo.out",
            clearProps: "transform,opacity",
          }
        );
      }

      const lvBars = root.querySelectorAll(".lb-lv-bar-fill, .lb-row-bar-fill");
      if (lvBars.length) {
        gsap.fromTo(
          lvBars,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "0% 50%",
            duration: 0.85,
            stagger: 0.03,
            ease: "power3.out",
            clearProps: "transform",
          }
        );
      }
    }, root);

    return () => ctx.revert();
  }, [active, lbTab, entries.length]);

  const renderPodiumCard = (entry: LeaderboardEntry | undefined, slotRank: 1 | 2 | 3) => {
    if (!entry) return null;
    const h = hue(entry.fullName);
    const metaSub = [entry.department, entry.collegeYear].filter(Boolean).join(" · ");

    return (
      <div
        key={entry.userId}
        className={`lb-pod-card p${slotRank}${entry.isCurrentUser ? " is-you" : ""}`}
      >
        <div className="lb-pod-glow" aria-hidden="true" />

        <div className="lb-pod-top">
          <span className={`lb-rank-pill r${slotRank}`}>
            {slotRank === 1 ? <Crown size={13} /> : <Trophy size={12} />}
            <span>#{slotRank}</span>
          </span>
          {entry.isCurrentUser && <span className="lb-you-chip">You</span>}
        </div>

        <div className="lb-pod-av-wrap">
          {slotRank === 1 && (
            <span className="lb-pod-crown" aria-hidden="true">
              <Crown size={20} strokeWidth={2} />
            </span>
          )}
          <div
            className={`lb-pod-av r${slotRank}`}
            style={
              entry.isCurrentUser
                ? undefined
                : { background: `var(--${h}-bg)`, color: `var(--${h})` }
            }
          >
            <UserAvatar name={entry.fullName} avatarUrl={entry.avatarUrl} />
          </div>
        </div>

        <div className="lb-pod-name" title={entry.fullName}>
          {entry.fullName}
        </div>
        <div className="lb-pod-sub">
          {metaSub || `Lv.${entry.level} ${entry.levelName}`}
        </div>

        <div className="lb-pod-stats">
          <div className="lb-pod-xp num">
            <strong>{nf(entry.xp)}</strong>
            <span>XP</span>
          </div>
          <span className="lb-pod-lvl mono">
            Lv.{entry.level} · {entry.levelName}
          </span>
        </div>

        <div className={`lb-pod-ped r${slotRank}`} aria-hidden="true">
          <span>0{slotRank}</span>
        </div>
      </div>
    );
  };

  const trackProgressPct = Math.min(
    100,
    Math.max(0, ((levelProgress.level - 1 + levelProgress.pct) / Math.max(1, LEVELS.length - 1)) * 100)
  );

  return (
    <section
      ref={rootRef}
      className={`view lb-view${active ? " on" : ""}`}
      data-view="leaderboard"
    >
      <div className="page-head sm lb-page-head">
        <div>
          <h1>
            <SplitWords text="Leaderboard" />
          </h1>
          <p className="lb-subtitle">
            Track top contributors, level milestones, and live XP momentum across GDG on Campus NSEC.
          </p>
          <div className="lb-hero-pills">
            {data?.currentUserRank != null && (
              <span className="lb-stat-pill accent">
                <Flame size={13} />
                <span>
                  Your Rank <b>#{data.currentUserRank}</b>
                </span>
              </span>
            )}
            <span className="lb-stat-pill">
              <Sparkles size={13} />
              <span>
                <b>{nf(data?.currentUserXp ?? xp)}</b> XP ({lbTab === "month" ? "This Month" : lbTab === "year" ? "This Year" : "All Time"})
              </span>
            </span>
            {data?.totalParticipants != null && (
              <span className="lb-stat-pill">
                <Users size={13} />
                <span>
                  <b>{nf(data.totalParticipants)}</b> Members
                </span>
              </span>
            )}
          </div>
        </div>

        <div className="ph-actions">
          <SlidingTabs
            name="lb"
            className="lb-tabs"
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

      <div className="grid lb-grid">
        {/* Leaderboard Hero: Top 3 Podium */}
        <Card className="c12 lb-hero-card" dataK="podium">
          <div className="lb-hero-wash" aria-hidden="true" />
          <div className="lb-section-head">
            <div>
              <span className="mono lb-kicker">Top Performers</span>
              <h2>Champions Podium</h2>
            </div>
            <span className="lb-period-chip mono">
              {lbTab === "month"
                ? "Monthly Sprint"
                : lbTab === "year"
                  ? "Annual Standings"
                  : "All-Time Hall of Fame"}
            </span>
          </div>

          {loading && !entries.length ? (
            <GdgLoader label="Loading rankings..." minHeight={220} />
          ) : entries.length ? (
            <div className="lb-podium" id="podium">
              {renderPodiumCard(top[1], 2)}
              {renderPodiumCard(top[0], 1)}
              {renderPodiumCard(top[2], 3)}
            </div>
          ) : (
            <div className="empty">No participants on the leaderboard yet.</div>
          )}
        </Card>

        {/* Level Progression */}
        <Card className="c6 lb-panel-card" dataK="generic">
          <div className="lb-section-head">
            <div>
              <span className="mono lb-kicker">Progression System</span>
              <h2>Level Timeline</h2>
            </div>
            <span className="lb-level-badge mono">
              Lv.{levelProgress.level} / {LEVELS.length}
            </span>
          </div>

          <div className="lb-lv-stepper">
            <div className="lb-lv-rail" aria-hidden="true">
              <div
                className="lb-lv-rail-fill"
                style={{ height: `${trackProgressPct}%` }}
              />
            </div>

            {LEVELS.map((lvl) => {
              const isCurrent = lvl.level === levelProgress.level;
              const isDone = lvl.level < levelProgress.level;
              const rangeLabel =
                lvl.nextLevelXp != null
                  ? `${nf(lvl.minXp)}–${nf(lvl.nextLevelXp - 1)} XP`
                  : `${nf(lvl.minXp)}+ XP`;

              return (
                <div
                  key={lvl.level}
                  className={`lb-lv-step${isCurrent ? " cur" : isDone ? " done" : " lock"}`}
                >
                  <div className="lb-lv-node" aria-hidden="true">
                    {isDone ? (
                      <Check size={13} strokeWidth={2.5} />
                    ) : isCurrent ? (
                      <span>{lvl.level}</span>
                    ) : (
                      <Lock size={12} />
                    )}
                  </div>

                  <div className="lb-lv-body">
                    <div className="lb-lv-row">
                      <div className="lb-lv-title-wrap">
                        <span className="lb-lv-title">{lvl.name}</span>
                        <span className="lb-lv-range mono">{rangeLabel}</span>
                      </div>
                      <span
                        className={`lb-lv-status mono${
                          isCurrent ? " cur" : isDone ? " done" : " lock"
                        }`}
                      >
                        {isCurrent ? "Current" : isDone ? "Unlocked" : "Locked"}
                      </span>
                    </div>

                    {isCurrent && (
                      <div className="lb-lv-active-box">
                        <div className="lb-lv-tagline">{lvl.tagline}</div>
                        <div className="lb-lv-progress-meta">
                          <span className="lb-here-pill">
                            <i />
                            You are here
                          </span>
                          <span className="num mono">
                            {levelProgress.nextLevelXp != null
                              ? `${nf(levelProgress.totalXp)} / ${nf(levelProgress.nextLevelXp)} XP`
                              : `${nf(levelProgress.totalXp)} XP · Max`}
                          </span>
                        </div>
                        <div className="lb-lv-bar">
                          <i
                            className="lb-lv-bar-fill"
                            style={{ width: `${Math.round(levelProgress.pct * 100)}%` }}
                          />
                        </div>
                        <div className="lb-lv-next mono">
                          {levelProgress.nextLevel != null
                            ? `${nf(levelProgress.xpToNext)} XP to Level ${levelProgress.nextLevel} (${levelProgress.nextLevelName})`
                            : "All 7 levels unlocked!"}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </Card>

        {/* XP Activity Feed */}
        <Card className="c6 lb-panel-card" dataK="generic">
          <div className="lb-section-head">
            <div>
              <span className="mono lb-kicker">Activity Feed</span>
              <h2>XP Logs</h2>
            </div>
            <span className="lb-xp-total-pill mono num">
              {nf(levelProgress.totalXp)} XP Total
            </span>
          </div>

          {transactions.length ? (
            <>
              <div className="lb-xp-feed">
                {visibleTransactions.map((tx) => {
                  const meta = TX_META[tx.sourceType] ?? TX_META.BADGE;
                  const TxIcon = meta.Icon;
                  return (
                    <div key={tx.id} className="lb-xp-item">
                      <span className={`lb-xp-ic ${meta.tone}`} aria-hidden="true">
                        <TxIcon size={16} strokeWidth={1.9} />
                      </span>
                      <div className="lb-xp-content">
                        <div className="lb-xp-desc" title={tx.description}>
                          {tx.description}
                        </div>
                        <div className="lb-xp-meta">
                          <span className={`lb-xp-cat ${meta.tone} mono`}>
                            {meta.label}
                          </span>
                          <span className="lb-xp-date mono">
                            {formatTxDate(tx.createdAt)}
                          </span>
                        </div>
                      </div>
                      <span className="lb-xp-gain num">+{nf(tx.amount)} XP</span>
                    </div>
                  );
                })}
              </div>

              {hasMoreLogs && (
                <button
                  type="button"
                  className="lb-xp-toggle"
                  onClick={() => setShowAllLogs((v) => !v)}
                >
                  <span>
                    {showAllLogs
                      ? "Show recent activity"
                      : `View all ${transactions.length} XP activities`}
                  </span>
                  {showAllLogs ? <ChevronUp size={15} /> : <ChevronDown size={15} />}
                </button>
              )}
            </>
          ) : (
            <div className="empty lb-xp-empty">
              No XP activity yet. Connect GitHub (+20 XP), add social links (+5 XP each), or attend GDG events to earn XP.
            </div>
          )}
        </Card>

        {/* Member Rankings Table */}
        {rest.length > 0 && (
          <Card className="c12 lb-table-card" dataK="ltable">
            <div className="lb-section-head">
              <div>
                <span className="mono lb-kicker">Full Standings</span>
                <h2>Member Rankings</h2>
              </div>
              <span className="mono" style={{ color: "var(--muted)" }}>
                Showing #{rest[0]?.rank}–#{rest[rest.length - 1]?.rank}
              </span>
            </div>

            <div className="lb-tbl" id="ltable">
              <div className="lb-tbl-h mono">
                <span>Rank</span>
                <span>Member</span>
                <span>Level</span>
                <span>Progress</span>
                <span style={{ textAlign: "right" }}>XP</span>
              </div>

              <div className="lb-tbl-body">
                {rest.map((entry) => {
                  const h = hue(entry.fullName);
                  const subMeta = [entry.department, entry.collegeYear]
                    .filter(Boolean)
                    .join(" · ");
                  const pct = Math.min(100, Math.max(4, Math.round((entry.xp / topXp) * 100)));

                  return (
                    <div
                      key={entry.userId}
                      className={`ltr lb-tbl-row${entry.isCurrentUser ? " you" : ""}`}
                    >
                      <span className="lb-tbl-rk mono num">#{entry.rank}</span>

                      <div className="lb-tbl-member">
                        <div
                          className="lb-tbl-av"
                          style={
                            entry.isCurrentUser
                              ? undefined
                              : { background: `var(--${h}-bg)`, color: `var(--${h})` }
                          }
                        >
                          <UserAvatar name={entry.fullName} avatarUrl={entry.avatarUrl} />
                        </div>
                        <div className="lb-tbl-ident">
                          <div className="lb-tbl-name">
                            <span>{entry.fullName}</span>
                            {entry.isCurrentUser && (
                              <span className="lb-you-chip">You</span>
                            )}
                          </div>
                          {subMeta && (
                            <div className="lb-tbl-sub mono">{subMeta}</div>
                          )}
                        </div>
                      </div>

                      <div className="lb-tbl-lvl">
                        <span className="lb-lvl-pill mono">
                          Lv.{entry.level} · {entry.levelName}
                        </span>
                      </div>

                      <div className="lb-tbl-prog">
                        <div className="lb-row-bar">
                          <i
                            className="lb-row-bar-fill"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>

                      <div className="lb-tbl-xp num">
                        <strong>{nf(entry.xp)}</strong>
                        <span>XP</span>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          </Card>
        )}
      </div>
    </section>
  );
}

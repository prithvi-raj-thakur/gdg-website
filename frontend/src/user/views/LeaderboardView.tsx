"use client";

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import {
  Award,
  Calendar,
  CalendarCheck,
  Check,
  ChevronDown,
  ChevronUp,
  Circle,
  Crown,
  GitBranch,
  Link2,
  LocateFixed,
} from "lucide-react";
import type {
  LeaderboardEntry,
  LeaderboardResponse,
  XpTransactionItem,
} from "@/lib/auth";
import { LEVELS, resolveLevelProgress } from "../levels";
import { nf } from "../utils";
import { Card } from "../components/Card";
import { GdgLoader } from "@/components/GdgLoader";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { UserAvatar } from "../components/UserAvatar";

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
  { label: string; Icon: typeof GitBranch }
> = {
  GITHUB_OAUTH: { label: "GitHub", Icon: GitBranch },
  SOCIAL_LINK: { label: "Profile", Icon: Link2 },
  EVENT_ATTENDANCE: { label: "Event", Icon: CalendarCheck },
  BADGE: { label: "Badge", Icon: Award },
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

function formatPeriodLabel(tab: "month" | "year" | "all"): string {
  const now = new Date();
  if (tab === "month") {
    return now.toLocaleDateString("en-US", { month: "long", year: "numeric" });
  }
  if (tab === "year") {
    return String(now.getFullYear());
  }
  return "All Time";
}

interface DayBucket {
  key: string;
  label: string;
  xp: number;
  pct: number;
}

function buildSevenDayBuckets(transactions: XpTransactionItem[]): {
  days: DayBucket[];
  total7d: number;
} {
  const today = new Date();
  today.setHours(0, 0, 0, 0);

  const buckets: Array<{ key: string; label: string; xp: number }> = [];
  const map = new Map<string, number>();

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
      d.getDate()
    ).padStart(2, "0")}`;
    const label = d.toLocaleDateString("en-US", { month: "short", day: "numeric" });
    buckets.push({ key, label, xp: 0 });
    map.set(key, buckets.length - 1);
  }

  let total7d = 0;
  for (const tx of transactions) {
    const dt = new Date(tx.createdAt);
    if (Number.isNaN(dt.getTime())) continue;
    const key = `${dt.getFullYear()}-${String(dt.getMonth() + 1).padStart(2, "0")}-${String(
      dt.getDate()
    ).padStart(2, "0")}`;
    const idx = map.get(key);
    if (idx !== undefined) {
      buckets[idx].xp += tx.amount;
      total7d += tx.amount;
    }
  }

  const maxDayXp = Math.max(1, ...buckets.map((b) => b.xp));
  const days: DayBucket[] = buckets.map((b) => ({
    ...b,
    pct: b.xp > 0 ? Math.max(12, Math.round((b.xp / maxDayXp) * 100)) : 0,
  }));

  return { days, total7d };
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
  const myRowRef = useRef<HTMLTableRowElement>(null);
  const crownFloatRef = useRef<gsap.core.Tween | null>(null);
  const switchingRef = useRef(false);
  const [showAllLogs, setShowAllLogs] = useState(false);
  const [levelsOpen, setLevelsOpen] = useState(false);
  const [logsOpen, setLogsOpen] = useState(true);

  const entries = data?.entries ?? [];
  const top = entries.slice(0, 3);
  const rest = entries.slice(3);
  const levelProgress = resolveLevelProgress(xp);
  const { days: chartDays, total7d } = useMemo(
    () => buildSevenDayBuckets(transactions),
    [transactions]
  );

  const visibleTransactions = showAllLogs ? transactions : transactions.slice(0, 6);
  const hasMoreLogs = transactions.length > 6;

  // Full GSAP choreography: bars rise bottom->up -> avatars -> names/XP -> crown (and vice versa on tab switch)
  useLayoutEffect(() => {
    if (!active) return;
    switchingRef.current = false;
    const root = rootRef.current;
    if (!root) return;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (reduce) return;

    crownFloatRef.current?.kill();

    let ctx: gsap.Context | null = null;
    const rafId = requestAnimationFrame(() => {
      ctx = gsap.context(() => {
        const tl = gsap.timeline({ defaults: { ease: "expo.out" } });

      // 1. Bars (pedestals) gentle rise without hiding
      const pedestals = root.querySelectorAll(".lb-pedestal");
      if (pedestals.length) {
        gsap.set(pedestals, { clearProps: "transform,opacity" });
        tl.fromTo(
          pedestals,
          { scaleY: 0.85 },
          {
            scaleY: 1,
            transformOrigin: "50% 100%",
            duration: 0.45,
            stagger: { each: 0.05, from: "edges" },
            clearProps: "transform",
          },
          0
        );
      }

      // 2. Avatars (images) subtle settle without opacity: 0
      const podAvs = root.querySelectorAll(".lb-pod-av");
      if (podAvs.length) {
        gsap.set(podAvs, { clearProps: "transform,opacity" });
        tl.fromTo(
          podAvs,
          { y: -10, scale: 0.92 },
          {
            y: 0,
            scale: 1,
            duration: 0.45,
            stagger: 0.05,
            ease: "back.out(1.4)",
            clearProps: "transform",
          },
          0.05
        );
      }

      // 3. Names & XP counters reveal with avatars
      const podIdents = root.querySelectorAll(".lb-pod-identity");
      if (podIdents.length) {
        gsap.set(podIdents, { clearProps: "transform,opacity" });
        tl.fromTo(
          podIdents,
          { y: 8 },
          {
            y: 0,
            duration: 0.45,
            stagger: 0.05,
            clearProps: "transform",
          },
          0.1
        );
      }

      root.querySelectorAll<HTMLElement>("[data-pod-xp]").forEach((el) => {
        const target = Number(el.dataset.podXp) || 0;
        const counter = { v: 0 };
        gsap.to(counter, {
          v: target,
          duration: 0.9,
          delay: 0.62,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = nf(Math.round(counter.v));
          },
        });
      });

      // 4. Crown drops onto #1 last, then floats gently
      const crown = root.querySelector(".lb-pod-crown");
      if (crown) {
        gsap.set(crown, { clearProps: "transform,opacity" });
        tl.fromTo(
          crown,
          { y: -10, scale: 0.85, rotation: -12 },
          {
            y: 0,
            scale: 1,
            rotation: 0,
            duration: 0.55,
            ease: "back.out(1.8)",
            clearProps: "transform",
            onComplete: () => {
              crownFloatRef.current = gsap.to(crown, {
                y: -3.5,
                duration: 1.8,
                repeat: -1,
                yoyo: true,
                ease: "sine.inOut",
              });
            },
          },
          0.15
        );
      }

      // 5. Member ranking rows slide in
      const rows = root.querySelectorAll(".lb-tbl-row");
      if (rows.length) {
        tl.fromTo(
          rows,
          { x: -14, opacity: 0 },
          {
            x: 0,
            opacity: 1,
            duration: 0.55,
            stagger: 0.04,
            ease: "power3.out",
            clearProps: "transform,opacity",
          },
          0.2
        );
      }

      // 6. 7-day XP activity bars grow upward
      const chartBars = root.querySelectorAll(".lb-chart-bar");
      if (chartBars.length) {
        tl.fromTo(
          chartBars,
          { scaleY: 0 },
          {
            scaleY: 1,
            transformOrigin: "50% 100%",
            duration: 0.8,
            stagger: 0.06,
            ease: "expo.out",
            clearProps: "transform",
          },
          0.25
        );
      }

      // 7. Level progress bar fill
      const lvFill = root.querySelector(".lb-lv-bar-fill");
      if (lvFill) {
        tl.fromTo(
          lvFill,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "0% 50%",
            duration: 0.9,
            ease: "expo.out",
            clearProps: "transform",
          },
          0.3
        );
      }
      }, root);
    });

    return () => {
      cancelAnimationFrame(rafId);
      crownFloatRef.current?.kill();
      ctx?.revert();
    };
  }, [active, lbTab, entries.length]);

  // Reverse exit choreography ("vice versa": crown -> avatars/names -> bars sink) before switching period
  const handlePeriodSwitch = (nextTab: "month" | "year" | "all") => {
    if (nextTab === lbTab || switchingRef.current) return;
    const root = rootRef.current;
    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    if (!root || reduce || !entries.length) {
      onTabChange(nextTab);
      return;
    }

    switchingRef.current = true;
    crownFloatRef.current?.kill();

    const crown = root.querySelector(".lb-pod-crown");
    const podIdents = root.querySelectorAll(".lb-pod-identity");
    const podAvs = root.querySelectorAll(".lb-pod-av");
    const pedestals = root.querySelectorAll(".lb-pedestal");

    const exitTl = gsap.timeline({
      onComplete: () => {
        switchingRef.current = false;
        onTabChange(nextTab);
      },
    });

    if (crown) {
      exitTl.to(
        crown,
        { y: -16, scale: 0, rotation: 24, opacity: 0, duration: 0.2, ease: "power2.in" },
        0
      );
    }
    if (podIdents.length) {
      exitTl.to(
        podIdents,
        { y: -8, opacity: 0, duration: 0.2, stagger: 0.03, ease: "power2.in" },
        0.06
      );
    }
    if (podAvs.length) {
      exitTl.to(
        podAvs,
        { y: -16, scale: 0.6, opacity: 0, duration: 0.24, stagger: 0.04, ease: "power2.in" },
        0.08
      );
    }
    if (pedestals.length) {
      exitTl.to(
        pedestals,
        {
          scaleY: 0,
          opacity: 0.2,
          transformOrigin: "50% 100%",
          duration: 0.28,
          stagger: { each: 0.04, from: "center" },
          ease: "power3.in",
        },
        0.16
      );
    }
  };

  // Animate disclosure items smoothly when opened
  useEffect(() => {
    if (!levelsOpen) return;
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const steps = root.querySelectorAll(".lb-lv-step");
    if (steps.length) {
      gsap.fromTo(
        steps,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.04, ease: "power3.out", clearProps: "transform,opacity" }
      );
    }
  }, [levelsOpen]);

  useEffect(() => {
    if (!logsOpen) return;
    const root = rootRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const items = root.querySelectorAll(".lb-xp-item");
    if (items.length) {
      gsap.fromTo(
        items,
        { y: 10, opacity: 0 },
        { y: 0, opacity: 1, duration: 0.45, stagger: 0.035, ease: "power3.out", clearProps: "transform,opacity" }
      );
    }
  }, [logsOpen, showAllLogs]);

  const handleFindMyRank = () => {
    const row = myRowRef.current;
    if (!row) return;
    row.scrollIntoView({ behavior: "smooth", block: "center" });
    row.focus({ preventScroll: true });
    if (!window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      gsap.fromTo(
        row,
        { scale: 0.985, boxShadow: "0 0 0 2px var(--lb-accent)" },
        {
          scale: 1,
          boxShadow: "0 0 0 0px transparent",
          duration: 1.1,
          ease: "power2.out",
          clearProps: "transform,boxShadow",
        }
      );
    }
  };

  const renderPodiumPlace = (entry: LeaderboardEntry | undefined, slotRank: 1 | 2 | 3) => {
    if (!entry) return null;
    const displayName = entry.isCurrentUser ? `${entry.fullName} (You)` : entry.fullName;

    return (
      <li
        key={entry.userId}
        className={`lb-pod-place p${slotRank}`}
        onMouseEnter={(e) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const person = e.currentTarget.querySelector(".lb-pod-person");
          if (person) gsap.to(person, { y: -5, duration: 0.3, ease: "power2.out" });
        }}
        onMouseLeave={(e) => {
          if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
          const person = e.currentTarget.querySelector(".lb-pod-person");
          if (person) gsap.to(person, { y: 0, duration: 0.35, ease: "power2.out" });
        }}
      >
        <div className="lb-pod-person">
          <div className="lb-pod-av">
            {slotRank === 1 && (
              <span className="lb-pod-crown" aria-hidden="true">
                <Crown size={15} strokeWidth={2} />
              </span>
            )}
            <UserAvatar name={entry.fullName} avatarUrl={entry.avatarUrl} />
          </div>

          <div className="lb-pod-identity">
            <div className="lb-pod-name" title={displayName}>
              {displayName}
            </div>
            <div className="lb-pod-xp num">
              <strong data-pod-xp={entry.xp}>{nf(entry.xp)}</strong> <span>XP</span>
            </div>
          </div>
        </div>

        <div className="lb-pedestal" aria-hidden="true">
          <span className="lb-pedestal-top" />
          <span className="lb-pedestal-rank num">{slotRank}</span>
        </div>
      </li>
    );
  };

  const myRowInRest = rest.some((e) => e.isCurrentUser);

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
          <p>
            See where you stand among fellow GDG members.
            {data?.currentUserRank != null
              ? ` Current rank: #${data.currentUserRank} (${nf(data.currentUserXp)} XP)`
              : ""}
          </p>
        </div>

        <div className="ph-actions">
          <SlidingTabs
            name="lb"
            active={lbTab}
            onChange={(v) => handlePeriodSwitch(v as "month" | "year" | "all")}
            tabs={[
              { value: "month", label: "This Month" },
              { value: "year", label: "This Year" },
              { value: "all", label: "All Time" },
            ]}
          />
        </div>
      </div>

      <div className="lb-dashboard-grid">
        {/* Standings Card: Isometric Top-Three Podium + Member Rankings */}
        <Card className="lb-standings" dataK="podium">
          <section className="lb-podium-card" aria-labelledby="lb-podium-title">
            <div className="lb-section-head lb-standings-head">
              <h2 id="lb-podium-title">Top Three</h2>
              <span className="lb-period-detail">
                <Calendar size={14} strokeWidth={1.9} />
                <time>{formatPeriodLabel(lbTab)}</time>
                {data?.totalParticipants != null && (
                  <span>· {nf(data.totalParticipants)} members</span>
                )}
              </span>
            </div>

            {loading && !entries.length ? (
              <GdgLoader label="Loading rankings..." minHeight={240} />
            ) : entries.length ? (
              <ol className="lb-podium" id="podium" data-count={top.length}>
                {top.length >= 2 && renderPodiumPlace(top[1], 2)}
                {renderPodiumPlace(top[0], 1)}
                {top.length >= 3 && renderPodiumPlace(top[2], 3)}
              </ol>
            ) : (
              <div className="lb-rankings-state">
                No participants on the leaderboard yet.
              </div>
            )}
          </section>

          {rest.length > 0 && (
            <section className="lb-table-card" aria-labelledby="lb-rankings-title">
              <div className="lb-section-head">
                <h2 id="lb-rankings-title">Rankings</h2>
                {myRowInRest && data?.currentUserRank != null && (
                  <button
                    type="button"
                    className="lb-find-rank"
                    onClick={handleFindMyRank}
                  >
                    <LocateFixed size={13} />
                    <span>
                      Find my rank <strong>#{data.currentUserRank}</strong>
                    </span>
                  </button>
                )}
              </div>

              <table className="lb-tbl" id="ltable">
                <thead className="lb-tbl-h mono">
                  <tr>
                    <th scope="col" className="lb-tbl-rank-col">Rank</th>
                    <th scope="col">Member</th>
                    <th scope="col" style={{ textAlign: "right", width: "96px" }}>XP</th>
                  </tr>
                </thead>
                <tbody>
                  {rest.map((entry) => {
                    const label = entry.isCurrentUser
                      ? `${entry.fullName} (You)`
                      : entry.fullName;
                    return (
                      <tr
                        key={entry.userId}
                        ref={entry.isCurrentUser ? myRowRef : undefined}
                        tabIndex={entry.isCurrentUser ? -1 : undefined}
                        className={`lb-tbl-row${entry.isCurrentUser ? " you" : ""}`}
                      >
                        <td>
                          <span className="lb-tbl-rk mono num" data-rank={entry.rank}>
                            #{entry.rank}
                          </span>
                        </td>
                        <td>
                          <div className="lb-tbl-name">{label}</div>
                          <div className="lb-xp-meta">
                            <span className="lb-xp-cat mono">
                              Lv.{entry.level} · {entry.levelName}
                            </span>
                          </div>
                        </td>
                        <td style={{ textAlign: "right" }}>
                          <span className="lb-tbl-rk num">{nf(entry.xp)} XP</span>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </section>
          )}
        </Card>

        {/* Insights Card: Level Progression + 7-Day XP Chart & Activity Logs */}
        <Card className="lb-insights" dataK="generic">
          <section aria-labelledby="lb-level-title">
            <div className="lb-section-head">
              <h2 id="lb-level-title">Level Progression</h2>
              <span className="lb-level-count mono num">
                Lv.{levelProgress.level} / {LEVELS.length}
              </span>
            </div>

            <div className="lb-level-summary">
              <div className="lb-level-name">{levelProgress.name}</div>
              <div className="lb-lv-progress-meta">
                <span>
                  <strong className="num">{nf(levelProgress.totalXp)}</strong>
                  {levelProgress.nextLevelXp != null
                    ? ` / ${nf(levelProgress.nextLevelXp)} XP`
                    : " XP · Max Level"}
                </span>
                <span>
                  {levelProgress.nextLevel != null
                    ? `${nf(levelProgress.xpToNext)} XP to Lv.${levelProgress.nextLevel}`
                    : "All levels unlocked"}
                </span>
              </div>
              <div className="lb-lv-bar" aria-hidden="true">
                <i
                  className="lb-lv-bar-fill"
                  style={{ width: `${Math.round(levelProgress.pct * 100)}%` }}
                />
              </div>
            </div>

            <details
              className="lb-disclosure"
              open={levelsOpen}
              onToggle={(e) => setLevelsOpen(e.currentTarget.open)}
            >
              <summary>
                <span>Level Timeline ({LEVELS.length} milestones)</span>
                <ChevronDown size={15} />
              </summary>
              <ol className="lb-lv-stepper">
                {LEVELS.map((lvl) => {
                  const isCurrent = lvl.level === levelProgress.level;
                  const isDone = lvl.level < levelProgress.level;
                  const rangeLabel =
                    lvl.nextLevelXp != null
                      ? `${nf(lvl.minXp)}–${nf(lvl.nextLevelXp - 1)} XP`
                      : `${nf(lvl.minXp)}+ XP`;

                  return (
                    <li
                      key={lvl.level}
                      className="lb-lv-step"
                      aria-current={isCurrent ? "step" : undefined}
                    >
                      <span className="lb-lv-node" aria-hidden="true">
                        {isDone ? (
                          <Check size={14} strokeWidth={2.4} />
                        ) : (
                          <Circle size={12} strokeWidth={isCurrent ? 2.6 : 1.8} />
                        )}
                      </span>
                      <div>
                        <strong>
                          Lv.{lvl.level} · {lvl.name}
                        </strong>
                        <span className="lb-lv-range mono">{rangeLabel}</span>
                      </div>
                      <span className="lb-lv-status mono">
                        {isCurrent ? "Current" : isDone ? "Unlocked" : "Locked"}
                      </span>
                    </li>
                  );
                })}
              </ol>
            </details>
          </section>

          <section className="lb-activity-panel" aria-labelledby="lb-xp-title">
            <div className="lb-section-head lb-chart-head">
              <div>
                <h2 id="lb-xp-title">XP Activity</h2>
                <p>Last 7 days earned momentum</p>
              </div>
              <div className="lb-chart-total num">
                +{nf(total7d)} <span>XP</span>
              </div>
            </div>

            <div className="lb-chart-inset">
              <ol className="lb-chart-days">
                {chartDays.map((day) => (
                  <li key={day.key}>
                    <div className="lb-chart-track">
                      {day.xp > 0 ? (
                        <div
                          className="lb-chart-bar"
                          style={{ height: `${day.pct}%` }}
                          title={`${day.label}: +${nf(day.xp)} XP`}
                        >
                          <span className="num">+{nf(day.xp)}</span>
                        </div>
                      ) : (
                        <div className="lb-chart-zero" title={`${day.label}: 0 XP`}>
                          <span className="lb-sr-only">0 XP</span>
                        </div>
                      )}
                    </div>
                    <span className="lb-chart-date mono">{day.label}</span>
                  </li>
                ))}
              </ol>
            </div>

            <details
              className="lb-disclosure"
              open={logsOpen}
              onToggle={(e) => setLogsOpen(e.currentTarget.open)}
            >
              <summary>
                <span>
                  XP Logs ({transactions.length}{" "}
                  {transactions.length === 1 ? "entry" : "entries"})
                </span>
                <ChevronDown size={15} />
              </summary>

              {transactions.length ? (
                <>
                  <ul className="lb-xp-feed">
                    {visibleTransactions.map((tx) => {
                      const meta = TX_META[tx.sourceType] ?? TX_META.BADGE;
                      const TxIcon = meta.Icon;
                      return (
                        <li key={tx.id} className="lb-xp-item">
                          <span className="lb-xp-ic" aria-hidden="true">
                            <TxIcon size={15} strokeWidth={1.9} />
                          </span>
                          <div>
                            <div className="lb-xp-desc">{tx.description}</div>
                            <div className="lb-xp-meta">
                              <span className="lb-xp-cat mono">{meta.label}</span>
                              <span className="lb-xp-date mono">
                                {formatTxDate(tx.createdAt)}
                              </span>
                            </div>
                          </div>
                          <span className="lb-xp-gain num">+{nf(tx.amount)} XP</span>
                        </li>
                      );
                    })}
                  </ul>

                  {hasMoreLogs && (
                    <button
                      type="button"
                      className="lb-xp-toggle"
                      onClick={() => setShowAllLogs((v) => !v)}
                    >
                      <span>
                        {showAllLogs
                          ? "Show recent activity"
                          : `View all ${transactions.length} XP entries`}
                      </span>
                      {showAllLogs ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                    </button>
                  )}
                </>
              ) : (
                <div className="lb-xp-empty">
                  No XP logs yet. Connect GitHub (+20 XP) or add social links (+5 XP each) in your Profile.
                </div>
              )}
            </details>
          </section>
        </Card>
      </div>
    </section>
  );
}

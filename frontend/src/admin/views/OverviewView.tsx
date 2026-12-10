"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type {
  AdminOverviewStats,
  AdminStatsPeriod,
  CoreTeamRequestItem,
} from "@/lib/auth";
import { GL, HUES, RANGES } from "../data";
import type { Activity, AdminEvent, AdminRoute } from "../types";
import { kf, nf, pdate } from "../utils";
import { Card } from "../components/Card";
import { FanGauge } from "../components/FanGauge";
import { GrowthChart } from "../components/GrowthChart";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";
import { hue } from "../utils";

interface OverviewViewProps {
  active: boolean;
  theme: "light" | "dark";
  range: AdminStatsPeriod;
  overviewStats?: AdminOverviewStats | null;
  growthKey: "month" | "year" | "lifetime";
  donKey: "month" | "year" | "lifetime";
  events: AdminEvent[];
  acts: Activity[];
  growthSignal: number;
  donutSignal: number;
  pendingCoreRequests?: CoreTeamRequestItem[];
  busyRequestId?: string | null;
  onApproveCoreRequest?: (userId: string) => void;
  onRejectCoreRequest?: (userId: string) => void;
  onRangeMenu: (anchor: HTMLButtonElement) => void;
  onExportReport: () => void;
  onGrowthMenu: (anchor: HTMLButtonElement) => void;
  onDonutMenu: (anchor: HTMLButtonElement) => void;
  onNavigate: (route: AdminRoute) => void;
  onBellClick: (anchor: HTMLElement) => void;
}

export function OverviewView({
  active,
  theme,
  range,
  overviewStats = null,
  growthKey,
  donKey,
  events,
  acts,
  growthSignal,
  donutSignal,
  pendingCoreRequests = [],
  busyRequestId = null,
  onApproveCoreRequest,
  onRejectCoreRequest,
  onRangeMenu,
  onExportReport,
  onGrowthMenu,
  onDonutMenu,
  onNavigate,
  onBellClick,
}: OverviewViewProps) {
  const promoLogoRef = useRef<HTMLDivElement>(null);
  const hour = new Date().getHours();
  const greetWord = hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";

  const statValues = {
    comm: overviewStats?.totalCommunity ?? 0,
    commPct: overviewStats?.communityGrowthPct ?? 0,
    events: overviewStats?.eventsConducted ?? 0,
    eventsPct: overviewStats?.eventsGrowthPct ?? 0,
    regs: overviewStats?.totalRegistrations ?? 0,
    regsPct: overviewStats?.registrationsGrowthPct ?? 0,
    certs: overviewStats?.certificatesIssued ?? 0,
    certsPct: overviewStats?.certificatesGrowthPct ?? 0,
  };

  const renderGrowthPill = (pct: number) => {
    if (pct < 0) {
      return (
        <span
          className="pill"
          style={{
            background: "rgba(239, 68, 68, 0.14)",
            color: "#f87171",
            borderColor: "rgba(239, 68, 68, 0.3)",
          }}
        >
          <span style={{ display: "inline-flex", transform: "rotate(180deg)" }}>
            <Icon name="up" />
          </span>
          {pct}%
        </span>
      );
    }
    if (pct === 0) {
      return (
        <span className="pill" style={{ opacity: 0.78 }}>
          0%
        </span>
      );
    }
    return (
      <span className="pill">
        <Icon name="up" />
        +{pct}%
      </span>
    );
  };

  const upcoming = events
    .filter((e) => e.st !== "Past")
    .sort((a, b) => pdate(a.date) - pdate(b.date))
    .slice(0, 3);

  const liveTopContributors = overviewStats?.topContributors?.length
    ? overviewStats.topContributors.slice(0, 5).map((c) => ({
        id: c.id,
        n: c.fullName,
        xp: c.xp,
        dept: c.department || "",
      }))
    : [];
  const maxXp = liveTopContributors[0]?.xp || 1;

  const activeGrowthSeries =
    growthKey === "month"
      ? overviewStats?.thisMonthGrowth ?? null
      : growthKey === "lifetime"
        ? overviewStats?.lifetimeGrowth ?? null
        : overviewStats?.thisYearGrowth ?? null;

  const participation =
    donKey === "year"
      ? overviewStats?.thisYearParticipation ?? { attended: 0, registered: 0, noShow: 0 }
      : donKey === "lifetime"
        ? overviewStats?.lifetimeParticipation ?? { attended: 0, registered: 0, noShow: 0 }
        : overviewStats?.thisMonthParticipation ?? { attended: 0, registered: 0, noShow: 0 };
  const attRate =
    participation.registered > 0
      ? Math.round((participation.attended / participation.registered) * 100)
      : 0;
  const donutLabel =
    donKey === "year"
      ? "This Year"
      : donKey === "lifetime"
        ? "Lifetime"
        : "This Month";

  // Subtle pointer parallax on the promo logo
  useEffect(() => {
    const promo = promoLogoRef.current;
    if (!promo) return;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;
    const logos = promo.querySelectorAll(".lg");
    if (!logos.length) return;
    const px = gsap.quickTo(logos, "x", { duration: 1, ease: "power3.out" });
    const py = gsap.quickTo(logos, "y", { duration: 1, ease: "power3.out" });
    const onMove = (e: PointerEvent) => {
      const r = promo.getBoundingClientRect();
      px(((e.clientX - r.left) / r.width - 0.5) * -30);
      py(((e.clientY - r.top) / r.height - 0.5) * -20);
    };
    const onLeave = () => {
      px(0);
      py(0);
    };
    promo.addEventListener("pointermove", onMove);
    promo.addEventListener("pointerleave", onLeave);
    return () => {
      promo.removeEventListener("pointermove", onMove);
      promo.removeEventListener("pointerleave", onLeave);
    };
  }, []);

  return (
    <section className={`view${active ? " on" : ""}`} data-view="overview">
      <div className="page-head">
        <div>
          <h1 id="greet">
            <SplitWords text={`Good ${greetWord},`} />{" "}
            <b>
              <SplitWords text="Admin!" />
            </b>{" "}
            <span className="wave">👋</span>
          </h1>
          <p>Here&apos;s what&apos;s happening with GDG on Campus NSEC today.</p>
        </div>
        <div className="ph-actions">
          <button
            type="button"
            className="select"
            id="rangeBtn"
            data-a="range"
            onClick={(e) => onRangeMenu(e.currentTarget)}
          >
            <Icon name="cal" />
            <span>{RANGES[range] || "Last 1 Month"}</span>
            <Icon name="down" />
          </button>
          <button type="button" className="btn" data-a="exportReport" onClick={onExportReport}>
            <Icon name="dl" />
            Export Report
          </button>
        </div>
      </div>

      <div className="grid">
        {pendingCoreRequests.length > 0 && (
          <Card className="c12" dataK="generic">
            <div className="head">
              <h3>Core Team Verification Messages ({pendingCoreRequests.length})</h3>
              <button
                type="button"
                className="link"
                style={{ background: "none", border: 0, cursor: "pointer" }}
                onClick={() => onNavigate("community")}
              >
                Open Core Team <Icon name="chev-r" />
              </button>
            </div>
            <div style={{ display: "grid", gap: 10 }}>
              {pendingCoreRequests.map((req) => {
                const isBusy = busyRequestId === req.id;
                return (
                  <div
                    key={req.id}
                    style={{
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "space-between",
                      gap: 14,
                      flexWrap: "wrap",
                      padding: "12px 16px",
                      borderRadius: 12,
                      border: "1px solid var(--accent-line)",
                      background: "var(--accent-soft)",
                    }}
                  >
                    <div>
                      <div style={{ fontWeight: 600, fontSize: 14 }}>
                        {req.fullName} requested Core Team access ·{" "}
                        <span style={{ color: "var(--accent)" }}>
                          {req.domain || "General"}
                        </span>
                      </div>
                      <div className="mono" style={{ fontSize: 12, color: "var(--muted)", marginTop: 2 }}>
                        {req.email} · Status: Not verified yet
                      </div>
                    </div>
                    <div style={{ display: "inline-flex", gap: 8 }}>
                      <button
                        type="button"
                        className="btn sm ok"
                        disabled={isBusy}
                        onClick={() => onApproveCoreRequest?.(req.id)}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn sm bad"
                        disabled={isBusy}
                        onClick={() => onRejectCoreRequest?.(req.id)}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        <Card className="stat c3 s4" dataK="stat">
          <span className="tile t-ind pop">
            <Icon name="users" />
          </span>
          <div className="v">
            <b className="num" data-stat="comm" data-fmt="k" data-count={statValues.comm}>
              {kf(statValues.comm)}
            </b>
            <span className="lbl">Total Community</span>
          </div>
          {renderGrowthPill(statValues.commPct)}
        </Card>

        <Card className="stat c3 s4" dataK="stat">
          <span className="tile t-blue pop">
            <Icon name="cal" />
          </span>
          <div className="v">
            <b className="num" data-stat="events" data-fmt="k" data-count={statValues.events}>
              {kf(statValues.events)}
            </b>
            <span className="lbl">Events Conducted</span>
          </div>
          {renderGrowthPill(statValues.eventsPct)}
        </Card>

        <Card className="stat c3 s4" dataK="stat">
          <span className="tile t-purple pop">
            <Icon name="reg" />
          </span>
          <div className="v">
            <b className="num" data-stat="regs" data-fmt="k" data-count={statValues.regs}>
              {kf(statValues.regs)}
            </b>
            <span className="lbl">Total Registrations</span>
          </div>
          {renderGrowthPill(statValues.regsPct)}
        </Card>

        <Card className="stat c3 s4" dataK="stat">
          <span className="tile t-yellow pop">
            <Icon name="cert" />
          </span>
          <div className="v">
            <b className="num" data-stat="certs" data-fmt="k" data-count={statValues.certs}>
              {kf(statValues.certs)}
            </b>
            <span className="lbl">Certificates Issued</span>
          </div>
          {renderGrowthPill(statValues.certsPct)}
        </Card>

        <Card className="c5 g" dataK="growth">
          <div className="head">
            <h3>Community Growth</h3>
            <div className="hr">
              <button
                type="button"
                className="select xs"
                data-a="growthSel"
                onClick={(e) => onGrowthMenu(e.currentTarget)}
              >
                <span id="growthLbl">{GL[growthKey]}</span>
                <Icon name="down" />
              </button>
            </div>
          </div>
          <div className="legend">
            <span>
              <i style={{ background: "#4285f4" }} />
              Members
            </span>
            <span>
              <i style={{ background: "#9a7bff" }} />
              Registrations
            </span>
          </div>
          <GrowthChart
            growthKey={growthKey}
            theme={theme}
            animateSignal={growthSignal}
            series={activeGrowthSeries}
          />
        </Card>

        <Card className="c4 g" dataK="donut">
          <div className="head">
            <h3>Event Participation</h3>
            <button
              type="button"
              className="select xs"
              data-a="donutSel"
              onClick={(e) => onDonutMenu(e.currentTarget)}
            >
              <span id="donutLbl">{donutLabel}</span>
              <Icon name="down" />
            </button>
          </div>
          <div className="donut-wrap">
            <div style={{ display: "grid", justifyItems: "center" }}>
              <FanGauge id="donutRing" pct={attRate} animateSignal={donutSignal} />
              <div className="cap">Attendance Rate</div>
            </div>
            <div className="lg-col" id="donutLg">
              <div className="lg-row row-i">
                <i style={{ background: "var(--accent)" }} />
                Attended
                <b className="num">
                  {nf(participation.attended)}
                </b>
              </div>
              <div className="lg-row row-i">
                <i style={{ background: "var(--accent-line)" }} />
                Registered
                <b className="num">
                  {nf(participation.registered)}
                </b>
              </div>
              <div className="lg-row row-i">
                <i style={{ background: "#fbbc04" }} />
                No Show
                <b className="num">
                  {nf(participation.noShow)}
                </b>
              </div>
            </div>
          </div>
        </Card>

        <Card className="c3 g" dataK="generic">
          <div className="head">
            <h3>Core Team Board</h3>
            <a
              className="link"
              data-go="community"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("community");
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div className="rowl">
            {overviewStats?.coreTeamLeaderboard?.length ? (
              (() => {
                const board = overviewStats.coreTeamLeaderboard;
                const maxReg = Math.max(1, board[0]?.totalRegistrations ?? 1);
                return board.map((team, i) => {
                  const h = hue(team.domain);
                  const pct =
                    team.totalRegistrations > 0
                      ? Math.max(8, Math.round((team.totalRegistrations / maxReg) * 100))
                      : 0;
                  return (
                    <div key={team.domain} className="row-i">
                      <span className={`rank r${i + 1}`}>{i + 1}</span>
                      <span
                        className="av sm"
                        style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}
                      >
                        {team.domain.charAt(0).toUpperCase()}
                      </span>
                      <div className="tx" style={{ minWidth: 0 }}>
                        <b
                          style={{
                            fontWeight: 550,
                            fontSize: "13px",
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            display: "block",
                          }}
                        >
                          {team.domain}
                        </b>
                        <span style={{ fontSize: 11.5, color: "var(--muted)" }}>
                          {team.eventsCount} {team.eventsCount === 1 ? "event" : "events"}
                        </span>
                      </div>
                      <span className="pbar" style={{ maxWidth: "56px" }}>
                        <i className="pfill" style={{ width: `${pct}%` }} />
                      </span>
                      <span className="xp num">{nf(team.totalRegistrations)} reg</span>
                    </div>
                  );
                });
              })()
            ) : (
              <div className="empty">No Core Team events registered yet.</div>
            )}
          </div>
        </Card>

        <Card className="c4 g" dataK="generic">
          <div className="head">
            <h3>Upcoming Events</h3>
            <a
              className="link"
              data-go="events"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("events");
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div className="rowl" id="ovUpc">
            {upcoming.length ? (
              upcoming.map((e, i) => (
                <div key={e.id} className="row-i">
                  <span className={`tile t-${HUES[(i * 2) % 5]}`}>
                    <Icon name={i ? "cloud" : "code"} />
                  </span>
                  <div className="tx">
                    <b>{e.t}</b>
                    <span>{e.sub}</span>
                    <span>
                      {e.date} • {e.time}
                    </span>
                  </div>
                  <span className="st Upcoming">Upcoming</span>
                </div>
              ))
            ) : (
              <div className="empty">No upcoming events.</div>
            )}
          </div>
        </Card>

        <Card className="c4 g" dataK="generic">
          <div className="head">
            <h3>Top Contributors</h3>
            <a
              className="link"
              data-go="achievements"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("achievements");
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div className="rowl" id="ovTop">
            {liveTopContributors.length ? (
              liveTopContributors.map((m, i) => {
                const h = hue(m.n);
                return (
                  <div key={m.id} className="row-i">
                    <span className={`rank r${i + 1}`}>{i + 1}</span>
                    <span className="av sm" style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}>
                      {m.n.charAt(0).toUpperCase()}
                    </span>
                    <div className="tx">
                      <b style={{ fontWeight: 550, fontSize: "13.5px" }}>{m.n}</b>
                      {m.dept ? (
                        <span style={{ fontSize: 11.5, color: "var(--muted)" }}>{m.dept}</span>
                      ) : null}
                    </div>
                    <span className="pbar" style={{ maxWidth: "90px" }}>
                      <i
                        className="pfill"
                        style={{ width: `${Math.max(4, Math.round((m.xp / maxXp) * 100))}%` }}
                      />
                    </span>
                    <span className="xp num">{nf(m.xp)} XP</span>
                  </div>
                );
              })
            ) : (
              <div className="empty">No student XP recorded yet.</div>
            )}
          </div>
        </Card>

        <Card className="c4 g" dataK="generic">
          <div className="head">
            <h3>Recent Activities</h3>
            <a
              className="link"
              data-a="bell"
              onClick={(e) => {
                e.preventDefault();
                onBellClick(document.getElementById("bell") || e.currentTarget);
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div className="rowl" id="ovAct">
            {acts.slice(0, 4).map((a) => (
              <div key={a.id} className="row-i act-i">
                <span className={`tile t-${a.c}`}>
                  <Icon name={a.ic} />
                </span>
                <div className="tx">
                  <b style={{ fontWeight: 500, fontSize: "13px" }}>{a.t}</b>
                </div>
                <span className="ago">{a.ago}</span>
              </div>
            ))}
          </div>
        </Card>

        <div className="card promo c12" data-k="promo" ref={promoLogoRef}>
          <div className="in">
            <div>
              <small data-s>GDG on Campus NSEC</small>
              <h2 data-s>Stronger Together</h2>
              <p data-s>Build. Learn. Grow.</p>
              <div data-s style={{ marginTop: "16px" }}>
                <button type="button" className="btn white" data-go="community" onClick={() => onNavigate("community")}>
                  View Community <Icon name="arrow" />
                </button>
              </div>
            </div>
            <svg className="lg lg-d" viewBox="0 0 100 60">
              <use href="#gdg-w" />
            </svg>
            <svg className="lg lg-l" viewBox="0 0 100 60">
              <use href="#gdg" />
            </svg>
          </div>
          <span className="spot" />
        </div>
      </div>
    </section>
  );
}

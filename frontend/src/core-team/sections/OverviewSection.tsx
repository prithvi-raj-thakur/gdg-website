"use client";

import React, { useMemo, useState } from "react";
import type { DomainInsightsResponse } from "@/lib/auth";
import { EventRow } from "../components/EventRow";
import { Icon } from "../components/SvgSymbols";
import type { BuilderItem, CoreEvent, CoreRoute } from "../types";
import { eventStatus, hue, nf } from "../utils";

interface OverviewSectionProps {
  active: boolean;
  firstName: string;
  domainName: string;
  greetWord: string;
  builders: BuilderItem[];
  upcomingEvents: CoreEvent[];
  allEvents: CoreEvent[];
  domainInsights?: DomainInsightsResponse | null;
  onNavigate: (route: CoreRoute) => void;
  onNewEvent: (e: React.MouseEvent<HTMLElement>) => void;
  onViewEvent?: (ev: CoreEvent) => void;
}

export function OverviewSection({
  active,
  firstName,
  domainName,
  greetWord,
  builders,
  upcomingEvents,
  allEvents,
  domainInsights,
  onNavigate,
  onNewEvent,
  onViewEvent,
}: OverviewSectionProps) {
  const [chartMode, setChartMode] = useState<"daily" | "cumulative">("daily");
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);

  const totalRegistrations =
    domainInsights?.totalRegistrations ??
    allEvents.reduce((sum, ev) => sum + (ev.registeredCount ?? 0), 0);
  const completedEvents = useMemo(
    () => allEvents.filter((ev) => eventStatus(ev) === "Past"),
    [allEvents]
  );
  const pastRegistrations =
    domainInsights?.pastTotalRegistrations ??
    completedEvents.reduce((sum, ev) => sum + (ev.registeredCount ?? 0), 0);
  const pastAttended =
    domainInsights?.pastTotalAttended ??
    completedEvents.reduce((sum, ev) => sum + (ev.attendedCount ?? 0), 0);
  const participationPct =
    pastRegistrations > 0
      ? Math.min(100, Math.round((pastAttended / pastRegistrations) * 100))
      : 0;
  const semiArcLen = Math.PI * 72;
  const semiOffset = semiArcLen * (1 - participationPct / 100);

  const timeline = useMemo(
    () => domainInsights?.registrationTimeline ?? [],
    [domainInsights]
  );

  const topEvents = useMemo(() => {
    if (domainInsights?.topEvents && domainInsights.topEvents.length > 0) {
      return domainInsights.topEvents.slice(0, 5);
    }
    return [...allEvents]
      .sort((a, b) => (b.registeredCount ?? 0) - (a.registeredCount ?? 0))
      .slice(0, 5)
      .map((ev) => ({
        eventId: ev.id,
        title: ev.name,
        category: ev.category || "Workshop",
        registeredCount: ev.registeredCount ?? 0,
        attendedCount: ev.attendedCount ?? 0,
      }));
  }, [domainInsights, allEvents]);

  const topStudents = domainInsights?.topStudents ?? [];

  const maxEventReg = Math.max(1, ...topEvents.map((e) => e.registeredCount));
  const maxStudentReg = Math.max(
    1,
    ...topStudents.map((s) => s.registeredEventsCount)
  );

  const chartGeometry = useMemo(() => {
    const W = 760;
    const H = 210;
    const padL = 38;
    const padR = 22;
    const padT = 22;
    const padB = 34;
    const plotW = W - padL - padR;
    const plotH = H - padT - padB;

    if (!timeline.length) {
      return { W, H, padL, padR, padT, padB, maxVal: 1, points: [], linePath: "", areaPath: "" };
    }

    const values = timeline.map((p) =>
      chartMode === "cumulative" ? p.cumulative : p.count
    );
    const maxVal = Math.max(1, ...values);

    const points = timeline.map((p, idx) => {
      const val = chartMode === "cumulative" ? p.cumulative : p.count;
      const x =
        timeline.length === 1
          ? padL + plotW / 2
          : padL + (idx / (timeline.length - 1)) * plotW;
      const y = padT + plotH - (val / maxVal) * plotH;
      return {
        x,
        y,
        val,
        date: p.date,
        label: p.label,
      };
    });

    let linePath = "";
    points.forEach((pt, idx) => {
      if (idx === 0) {
        linePath = `M ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      } else {
        const prev = points[idx - 1];
        const midX = ((prev.x + pt.x) / 2).toFixed(1);
        linePath += ` C ${midX} ${prev.y.toFixed(1)}, ${midX} ${pt.y.toFixed(1)}, ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`;
      }
    });

    const baselineY = padT + plotH;
    const areaPath =
      points.length > 0
        ? `${linePath} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`
        : "";

    return { W, H, padL, padR, padT, padB, maxVal, points, linePath, areaPath };
  }, [timeline, chartMode]);

  const activePoint =
    hoveredIdx !== null && chartGeometry.points[hoveredIdx]
      ? chartGeometry.points[hoveredIdx]
      : chartGeometry.points[chartGeometry.points.length - 1] ?? null;

  return (
    <section className={`view${active ? " on" : ""}`} data-view="overview">
      <div className="page-head">
        <div>
          <h1 id="greet">
            Good {greetWord}, <b>{firstName}!</b> <span className="wave">👋</span>
          </h1>
          <p>{domainName} · Verified Core Team Workspace for GDG on Campus NSEC</p>
        </div>
        <div className="ph-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => onNavigate("leaderboard")}
          >
            Leaderboard
          </button>
          <button type="button" className="btn" onClick={() => onNavigate("events")}>
            <Icon name="cal" />
            View Events
          </button>
        </div>
      </div>

      <div className="grid">
        <div className="card stat c3 s4" data-k="stat">
          <span className="tile t-ind">
            <Icon name="shield" />
          </span>
          <b className="t">{domainName}</b>
          <span className="lbl">Assigned Domain</span>
          <span className="st Verified">Verified</span>
        </div>

        <div className="card stat c3 s4" data-k="stat">
          <span className="tile t-blue">
            <Icon name="users" />
          </span>
          <b className="num" data-count={totalRegistrations}>
            {nf(totalRegistrations)}
          </b>
          <span className="lbl">Registrations</span>
        </div>

        <div className="card stat c3 s4" data-k="stat">
          <svg
            viewBox="0 0 180 100"
            width="156"
            height="86"
            role="img"
            aria-label={`${participationPct}% attended (${pastAttended} of ${pastRegistrations})`}
            style={{ overflow: "visible", display: "block" }}
          >
            <defs>
              <linearGradient id="ov-part-grad" x1="0%" y1="0%" x2="100%" y2="0%">
                <stop offset="0%" stopColor="#4285F4" />
                <stop offset="100%" stopColor="#34A853" />
              </linearGradient>
            </defs>
            <path
              d="M 18 86 A 72 72 0 0 1 162 86"
              fill="none"
              stroke="var(--line-2)"
              strokeWidth="12"
              strokeLinecap="round"
            />
            <path
              d="M 18 86 A 72 72 0 0 1 162 86"
              fill="none"
              stroke="url(#ov-part-grad)"
              strokeWidth="12"
              strokeLinecap="round"
              strokeDasharray={semiArcLen}
              strokeDashoffset={semiOffset}
              style={{ transition: "stroke-dashoffset 0.8s cubic-bezier(0.22, 1, 0.36, 1)" }}
            />
            <text
              x="90"
              y="72"
              textAnchor="middle"
              fill="var(--text)"
              fontSize="24"
              fontWeight="700"
              style={{ letterSpacing: "-0.03em" }}
            >
              {participationPct}%
            </text>
            <text
              x="90"
              y="92"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="11.5"
              fontWeight="600"
            >
              {nf(pastAttended)}/{nf(pastRegistrations)} participated
            </text>
          </svg>
          <span className="lbl">Participants</span>
        </div>

        <div className="card stat c3 s4" data-k="stat">
          <span className="tile t-yellow">
            <Icon name="trophy" />
          </span>
          <b className="num" id="stTot" data-count={allEvents.length}>
            {allEvents.length}
          </b>
          <span className="lbl">Total Events</span>
        </div>

        <div className="card c8" data-k="list">
          <div className="head">
            <h3>Upcoming Chapter Events</h3>
            <a
              href="#/events"
              className="link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("events");
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div id="ovEvents">
            {upcomingEvents.length ? (
              upcomingEvents.slice(0, 3).map((ev) => (
                <EventRow
                  key={ev.id}
                  ev={ev}
                  index={Math.max(0, allEvents.indexOf(ev))}
                  onView={onViewEvent}
                />
              ))
            ) : (
              <div className="empty" style={{ padding: "44px 20px" }}>
                No community events scheduled yet.
                <br />
                <button type="button" className="btn" onClick={onNewEvent}>
                  <Icon name="plus" />
                  Create Event
                </button>
              </div>
            )}
          </div>
        </div>

        <div className="card c4" data-k="list">
          <div className="head">
            <h3>Top Campus Builders</h3>
            <a
              href="#/leaderboard"
              className="link"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("leaderboard");
              }}
            >
              Full Board <Icon name="chev-r" />
            </a>
          </div>
          <div id="ovTop">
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
                    <b style={{ fontSize: 13.5 }}>{b.n}</b>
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

        <div className="card c12" data-k="list">
          <div className="head" style={{ flexWrap: "wrap", gap: 10 }}>
            <div>
              <h3>Registrations Over Time</h3>
              <span style={{ fontSize: 12.5, color: "var(--muted)" }}>
                Registration trend across all {domainName} events
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 8, flexWrap: "wrap" }}>
              {activePoint && (
                <span className="pill ok">
                  {activePoint.label}: {nf(activePoint.val)} reg.
                </span>
              )}
              <button
                type="button"
                className={chartMode === "daily" ? "btn p sm" : "btn ghost sm"}
                onClick={() => setChartMode("daily")}
              >
                Daily
              </button>
              <button
                type="button"
                className={chartMode === "cumulative" ? "btn p sm" : "btn ghost sm"}
                onClick={() => setChartMode("cumulative")}
              >
                Cumulative
              </button>
            </div>
          </div>

          {chartGeometry.points.length ? (
            <div style={{ width: "100%", overflowX: "auto" }}>
              <svg
                viewBox={`0 0 ${chartGeometry.W} ${chartGeometry.H}`}
                style={{ width: "100%", minWidth: 520, height: "auto", display: "block" }}
                role="img"
                aria-label="Registrations over time chart"
              >
                <defs>
                  <linearGradient id="reg-area-grad" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#4285F4" stopOpacity="0.38" />
                    <stop offset="100%" stopColor="#4285F4" stopOpacity="0.02" />
                  </linearGradient>
                </defs>

                {[0, 0.5, 1].map((tick) => {
                  const y =
                    chartGeometry.padT +
                    (chartGeometry.H - chartGeometry.padT - chartGeometry.padB) * (1 - tick);
                  const val = Math.round(chartGeometry.maxVal * tick);
                  return (
                    <g key={tick}>
                      <line
                        x1={chartGeometry.padL}
                        y1={y}
                        x2={chartGeometry.W - chartGeometry.padR}
                        y2={y}
                        stroke="var(--line)"
                        strokeDasharray="4 4"
                      />
                      <text
                        x={chartGeometry.padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        fill="var(--muted)"
                        fontSize="11"
                      >
                        {val}
                      </text>
                    </g>
                  );
                })}

                {chartGeometry.areaPath && (
                  <path d={chartGeometry.areaPath} fill="url(#reg-area-grad)" />
                )}
                {chartGeometry.linePath && (
                  <path
                    d={chartGeometry.linePath}
                    fill="none"
                    stroke="#60a5fa"
                    strokeWidth="2.8"
                    strokeLinecap="round"
                  />
                )}

                {chartGeometry.points.map((pt, idx) => {
                  const isFocused = hoveredIdx === idx;
                  const showLabel =
                    chartGeometry.points.length <= 10 ||
                    idx === 0 ||
                    idx === chartGeometry.points.length - 1 ||
                    idx % Math.ceil(chartGeometry.points.length / 7) === 0;

                  return (
                    <g
                      key={pt.date}
                      style={{ cursor: "pointer" }}
                      onMouseEnter={() => setHoveredIdx(idx)}
                      onMouseLeave={() => setHoveredIdx(null)}
                    >
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={isFocused ? 6.5 : 4.2}
                        fill={isFocused ? "#34A853" : "#60a5fa"}
                        stroke="var(--surface)"
                        strokeWidth="2"
                      />
                      {isFocused && (
                        <text
                          x={pt.x}
                          y={Math.max(14, pt.y - 11)}
                          textAnchor="middle"
                          fill="var(--text)"
                          fontSize="11.5"
                          fontWeight="700"
                        >
                          {pt.val}
                        </text>
                      )}
                      {showLabel && (
                        <text
                          x={pt.x}
                          y={chartGeometry.H - 10}
                          textAnchor="middle"
                          fill="var(--muted)"
                          fontSize="11"
                        >
                          {pt.label}
                        </text>
                      )}
                    </g>
                  );
                })}
              </svg>
            </div>
          ) : (
            <div className="empty" style={{ padding: "32px 16px" }}>
              No registrations recorded yet for {domainName} events.
            </div>
          )}
        </div>

        <div className="card c6" data-k="list">
          <div className="head">
            <h3>Top 5 Best Events</h3>
            <span className="pill">By Registrations</span>
          </div>
          {topEvents.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {topEvents.map((ev, idx) => {
                const pct = Math.max(
                  6,
                  Math.round((ev.registeredCount / maxEventReg) * 100)
                );
                const matchedCoreEv = allEvents.find((e) => e.id === ev.eventId);
                return (
                  <div
                    key={ev.eventId}
                    className="row-i brow"
                    style={{
                      flexDirection: "column",
                      alignItems: "stretch",
                      gap: 7,
                      cursor: matchedCoreEv && onViewEvent ? "pointer" : "default",
                    }}
                    onClick={() => {
                      if (matchedCoreEv && onViewEvent) onViewEvent(matchedCoreEv);
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="rk">#{idx + 1}</span>
                      <div className="tx" style={{ flex: 1, minWidth: 0 }}>
                        <b
                          style={{
                            fontSize: 13.5,
                            overflow: "hidden",
                            textOverflow: "ellipsis",
                            whiteSpace: "nowrap",
                            display: "block",
                          }}
                        >
                          {ev.title}
                        </b>
                        <span className="lv">
                          {ev.category} · {nf(ev.attendedCount)} attended
                        </span>
                      </div>
                      <span className="xpv">{nf(ev.registeredCount)} reg.</span>
                    </div>
                    <div
                      style={{
                        height: 6,
                        borderRadius: 999,
                        background: "var(--surface-2)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${ev.registeredCount > 0 ? pct : 0}%`,
                          height: "100%",
                          borderRadius: 999,
                          background: "linear-gradient(90deg, #4285F4, #34A853)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty" style={{ padding: "32px 16px" }}>
              No events created in {domainName} yet.
            </div>
          )}
        </div>

        <div className="card c6" data-k="list">
          <div className="head">
            <h3>Top 5 Active Students</h3>
            <span className="pill">{domainName}</span>
          </div>
          {topStudents.length ? (
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              {topStudents.map((stu, idx) => {
                const h = hue(stu.fullName);
                const pct = Math.max(
                  8,
                  Math.round((stu.registeredEventsCount / maxStudentReg) * 100)
                );
                return (
                  <div
                    key={stu.userId}
                    className="row-i brow"
                    style={{
                      flexDirection: "column",
                      alignItems: "stretch",
                      gap: 7,
                    }}
                  >
                    <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                      <span className="rk">#{idx + 1}</span>
                      <span
                        className="av sm"
                        style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}
                      >
                        {stu.fullName.charAt(0).toUpperCase()}
                      </span>
                      <div className="tx" style={{ flex: 1, minWidth: 0 }}>
                        <b style={{ fontSize: 13.5 }}>{stu.fullName}</b>
                        <span className="lv">
                          {[stu.department, stu.collegeYear].filter(Boolean).join(" · ") ||
                            "GDG Member"}{" "}
                          · {nf(stu.attendedEventsCount)} attended
                        </span>
                      </div>
                      <span className="xpv">
                        {stu.registeredEventsCount}{" "}
                        {stu.registeredEventsCount === 1 ? "event" : "events"}
                      </span>
                    </div>
                    <div
                      style={{
                        height: 6,
                        borderRadius: 999,
                        background: "var(--surface-2)",
                        overflow: "hidden",
                      }}
                    >
                      <div
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          borderRadius: 999,
                          background: "linear-gradient(90deg, #8b5cf6, #4285F4)",
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="empty" style={{ padding: "32px 16px" }}>
              No student registrations in {domainName} yet.
            </div>
          )}
        </div>

        <div className="card promo c12" data-k="promo">
          <div className="in">
            <div>
              <small data-s>Core Team Quest</small>
              <h2 data-s>Host your next event</h2>
              <p data-s>
                Launch a workshop or talk in 5 quick steps and reward attendees with XP.
              </p>
              <button
                type="button"
                className="btn white"
                data-s
                onClick={onNewEvent}
              >
                <Icon name="plus" />
                Create Event
              </button>
            </div>
            <svg className="lg" viewBox="0 0 100 60">
              <use href="#gdg-w" />
            </svg>
          </div>
        </div>
      </div>
    </section>
  );
}

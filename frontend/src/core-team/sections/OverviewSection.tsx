"use client";

import React, { useEffect, useMemo, useRef, useState } from "react";
import gsap from "gsap";
import type { DomainInsightsResponse } from "@/lib/auth";
import { EventRow } from "../components/EventRow";
import { Icon } from "../components/SvgSymbols";
import type { BuilderItem, CoreEvent, CoreRoute } from "../types";
import { hue, nf } from "../utils";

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
  const overviewRef = useRef<HTMLElement | null>(null);

  const totalRegistrations =
    domainInsights?.totalRegistrations ??
    allEvents.reduce((sum, ev) => sum + (ev.registeredCount ?? 0), 0);
  const totalAttended =
    domainInsights?.totalAttended ??
    allEvents.reduce((sum, ev) => sum + (ev.attendedCount ?? 0), 0);
  const participationPct =
    totalRegistrations > 0
      ? Math.min(100, Math.round((totalAttended / totalRegistrations) * 100))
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
    const W = 380;
    const H = 240;
    const padL = 28;
    const padR = 14;
    const padT = 28;
    const padB = 30;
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

  useEffect(() => {
    const root = overviewRef.current;
    if (!root) return;
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    const ctx = gsap.context(() => {
      const bars = root.querySelectorAll(".ov-bar");
      if (bars.length) {
        gsap.fromTo(
          bars,
          { opacity: 0 },
          {
            opacity: 1,
            duration: 0.45,
            stagger: 0.04,
            ease: "power2.out",
            clearProps: "opacity",
          }
        );
      }
      const segs = root.querySelectorAll(".ov-seg");
      if (segs.length) {
        gsap.fromTo(
          segs,
          { opacity: 0.15 },
          {
            opacity: 1,
            duration: 0.35,
            stagger: 0.025,
            ease: "power2.out",
            clearProps: "opacity",
          }
        );
      }
      const vals = root.querySelectorAll(".ov-bar-val");
      if (vals.length) {
        gsap.fromTo(
          vals,
          { opacity: 0, y: 6 },
          {
            opacity: 1,
            y: 0,
            duration: 0.5,
            stagger: 0.045,
            delay: 0.15,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      }
      const progs = root.querySelectorAll(".ov-prog-fill");
      if (progs.length) {
        gsap.fromTo(
          progs,
          { scaleX: 0 },
          {
            scaleX: 1,
            transformOrigin: "0% 50%",
            duration: 0.75,
            stagger: 0.06,
            ease: "expo.out",
            clearProps: "transform",
          }
        );
      }
    }, root);

    return () => ctx.revert();
  }, [active, chartMode, chartGeometry.points.length, topEvents.length, topStudents.length]);

  return (
    <section ref={overviewRef} className={`view${active ? " on" : ""}`} data-view="overview">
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
            viewBox="0 0 180 108"
            width="164"
            height="96"
            role="img"
            aria-label={`${participationPct}% attended (${totalAttended} of ${totalRegistrations})`}
            style={{ overflow: "visible", display: "block" }}
          >
            {Array.from({ length: 22 }, (_, idx) => {
              const totalSegs = 22;
              const activeSegs = Math.round((participationPct / 100) * totalSegs);
              const isActive = idx < activeSegs;
              const angleDeg = -195 + (idx / (totalSegs - 1)) * 210;
              const rad = (angleDeg * Math.PI) / 180;
              const cx = 90;
              const cy = 84;
              const rIn = 52;
              const rOut = 72;
              const x1 = cx + Math.cos(rad) * rIn;
              const y1 = cy + Math.sin(rad) * rIn;
              const x2 = cx + Math.cos(rad) * rOut;
              const y2 = cy + Math.sin(rad) * rOut;
              return (
                <line
                  key={idx}
                  className={isActive ? "ov-seg" : undefined}
                  x1={x1}
                  y1={y1}
                  x2={x2}
                  y2={y2}
                  stroke={isActive ? "#4285F4" : "rgba(255,255,255,0.12)"}
                  strokeWidth="5.5"
                  strokeLinecap="round"
                />
              );
            })}
            <text
              x="90"
              y="74"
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
              y="93"
              textAnchor="middle"
              fill="var(--muted)"
              fontSize="11"
              fontWeight="600"
            >
              {nf(totalAttended)}/{nf(totalRegistrations)} participated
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

        <div className="card c4" data-k="list" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
          <div className="head" style={{ flexWrap: "wrap", gap: 8 }}>
            <div>
              <h3>Registrations Over Time</h3>
              <span style={{ fontSize: 12, color: "var(--muted)" }}>
                {domainName} registration trend
              </span>
            </div>
            <div style={{ display: "flex", alignItems: "center", gap: 6, flexWrap: "wrap" }}>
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
            <div style={{ width: "100%", flex: 1, display: "flex", flexDirection: "column", justifyContent: "flex-end" }}>
              {activePoint && (
                <div style={{ fontSize: 12, color: "var(--muted)", marginBottom: 8 }}>
                  {activePoint.label}: <strong style={{ color: "#8ab4f8" }}>{nf(activePoint.val)} reg.</strong>
                </div>
              )}
              <svg
                viewBox={`0 0 ${chartGeometry.W} ${chartGeometry.H}`}
                style={{ width: "100%", height: "auto", display: "block" }}
                role="img"
                aria-label="Registrations over time chart"
              >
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

                {chartGeometry.points.map((pt, idx) => {
                  const isFocused = hoveredIdx === idx;
                  const plotBottom = chartGeometry.H - chartGeometry.padB;
                  const barH = Math.max(pt.val > 0 ? 6 : 2, plotBottom - pt.y);
                  const barW = Math.min(
                    32,
                    Math.max(
                      12,
                      ((chartGeometry.W - chartGeometry.padL - chartGeometry.padR) /
                        Math.max(1, chartGeometry.points.length)) *
                        0.48
                    )
                  );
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
                      <rect
                        className="ov-bar"
                        x={pt.x - barW / 2}
                        y={plotBottom - barH}
                        width={barW}
                        height={barH}
                        rx="5"
                        fill={pt.val > 0 ? (isFocused ? "#93c5fd" : "#4285F4") : "rgba(255,255,255,0.08)"}
                      />
                      {(pt.val > 0 || isFocused) && (
                        <text
                          className="ov-bar-val"
                          x={pt.x}
                          y={Math.max(14, plotBottom - barH - 7)}
                          textAnchor="middle"
                          fill={isFocused ? "#ffffff" : "#8ab4f8"}
                          fontSize="11"
                          fontWeight="600"
                        >
                          {pt.val > 0 ? `+${pt.val}` : pt.val}
                        </text>
                      )}
                      {showLabel && (
                        <text
                          x={pt.x}
                          y={chartGeometry.H - 10}
                          textAnchor="middle"
                          fill="var(--muted)"
                          fontSize="10"
                        >
                          {pt.label.toUpperCase()}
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

        <div className="card c4" data-k="list" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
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
                        className="ov-prog-fill"
                        style={{
                          width: `${ev.registeredCount > 0 ? pct : 0}%`,
                          height: "100%",
                          borderRadius: 999,
                          background: "#4285F4",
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

        <div className="card c4" data-k="list" style={{ display: "flex", flexDirection: "column", height: "100%" }}>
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
                        className="ov-prog-fill"
                        style={{
                          width: `${pct}%`,
                          height: "100%",
                          borderRadius: 999,
                          background: "#4285F4",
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

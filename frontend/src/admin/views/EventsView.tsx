"use client";

import React from "react";
import type { AdminEvent } from "../types";
import { fmtStatDisplay, gradStyle, pdate } from "../utils";
import { AttendanceBars } from "../components/AttendanceBars";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon, LogoMini } from "../components/SvgSymbols";

interface EventsViewProps {
  active: boolean;
  events: AdminEvent[];
  totalRegistrations: number;
  avgAttendancePct: number;
  evTab: string;
  evPage: number;
  onTabChange: (tab: string) => void;
  onPageChange: (page: number) => void;
  onNewEvent: () => void;
  onEventMenu: (anchor: HTMLButtonElement, ev: AdminEvent) => void;
}

export function EventsView({
  active,
  events,
  totalRegistrations,
  avgAttendancePct,
  evTab,
  evPage,
  onTabChange,
  onPageChange,
  onNewEvent,
  onEventMenu,
}: EventsViewProps) {
  const sorted = events.slice().sort((a, b) => {
    const pa = a.st === "Past";
    const pb = b.st === "Past";
    return pa !== pb ? (pa ? 1 : -1) : pa ? pdate(b.date) - pdate(a.date) : pdate(a.date) - pdate(b.date);
  });
  const filtered = sorted.filter((e) => (evTab === "all" ? true : evTab === "up" ? e.st !== "Past" : e.st === "Past"));

  const per = 3;
  const pages = Math.max(1, Math.ceil(filtered.length / per));
  const currentPage = Math.min(evPage, pages);
  const slice = filtered.slice((currentPage - 1) * per, currentPage * per);

  const upCount = events.filter((e) => e.st !== "Past").length;
  const pastCount = events.length - upCount;

  return (
    <section className={`view${active ? " on" : ""}`} data-view="events">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Events" />
          </h1>
          <p>Create and manage community events.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" data-a="newEvent" onClick={onNewEvent}>
            <Icon name="plus" />
            Create Event
          </button>
        </div>
      </div>

      <SlidingTabs
        name="events"
        className="tabs-row"
        active={evTab}
        onChange={onTabChange}
        tabs={[
          { value: "all", label: `All Events (${events.length})` },
          { value: "up", label: `Upcoming (${upCount})` },
          { value: "past", label: `Past Events (${pastCount})` },
        ]}
      />

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div id="evlist">
            {slice.length ? (
              slice.map((e) => (
                <div key={e.id} className="ev-row row-i" data-id={e.id}>
                  <span className="ethumb" style={gradStyle(events.indexOf(e))}>
                    <LogoMini />
                  </span>
                  <div style={{ minWidth: 0 }}>
                    <h4>{e.t}</h4>
                    <p>{e.sub}</p>
                    <div className="dt">
                      <Icon name="cal" />
                      {e.date} • {e.time}
                    </div>
                  </div>
                  <span className={`st ${e.st}`}>{e.st}</span>
                  <button
                    type="button"
                    className="ibtn sm"
                    data-a="evmenu"
                    data-id={e.id}
                    aria-label="Actions"
                    onClick={(eBtn) => onEventMenu(eBtn.currentTarget, e)}
                  >
                    <Icon name="more" />
                  </button>
                </div>
              ))
            ) : (
              <div className="empty">No events yet.</div>
            )}

            {filtered.length > per && (
              <div className="pg">
                {Array.from({ length: pages }, (_, idx) => idx + 1).map((p) => (
                  <button
                    key={p}
                    type="button"
                    data-a="evpage"
                    data-p={p}
                    className={p === currentPage ? "on" : undefined}
                    onClick={() => onPageChange(p)}
                  >
                    {p}
                  </button>
                ))}
                {pages > 1 && (
                  <button
                    type="button"
                    data-a="evpage"
                    data-p={Math.min(pages, currentPage + 1)}
                    aria-label="Next"
                    onClick={() => onPageChange(Math.min(pages, currentPage + 1))}
                  >
                    <Icon name="arrow" />
                  </button>
                )}
              </div>
            )}
          </div>
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Event Stats</h3>
          </div>
          <div className="mstat row-i">
            <span className="tile t-ind">
              <Icon name="cal" />
            </span>
            <div>
              <span className="lbl">Total Events</span>
              <b className="num" id="evTotal" data-count={events.length}>
                {events.length}
              </b>
            </div>
          </div>
          <div className="mstat row-i">
            <span className="tile t-purple">
              <Icon name="users" />
            </span>
            <div>
              <span className="lbl">Total Registrations</span>
              <b className="num" data-stat="evRegs" data-count={totalRegistrations} data-fmt="k">
                {fmtStatDisplay(totalRegistrations, { fmt: "k" })}
              </b>
            </div>
          </div>
          <div className="mstat row-i">
            <span className="tile t-yellow">
              <Icon name="star" />
            </span>
            <div style={{ flex: 1 }}>
              <span className="lbl">Avg. Attendance</span>
              <b className="num" data-stat="evAtt" data-count={avgAttendancePct} data-suf="%">
                {avgAttendancePct}%
              </b>
            </div>
            <AttendanceBars avgPct={avgAttendancePct} />
          </div>
        </Card>
      </div>
    </section>
  );
}

"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import { EventRow } from "../components/EventRow";
import { SlidingTabs } from "../components/SlidingTabs";
import { Icon } from "../components/SvgSymbols";
import type { CoreEvent } from "../types";
import { nf } from "../utils";

interface EventsSectionProps {
  active: boolean;
  evTab: string;
  onTabChange: (tab: string) => void;
  filteredEvents: CoreEvent[];
  allEvents: CoreEvent[];
  upcomingCount: number;
  upcomingXpTotal: number;
  onNewEvent: (e: React.MouseEvent<HTMLElement>) => void;
  onViewEvent: (ev: CoreEvent) => void;
  onDeleteEvent: (ev: CoreEvent) => void;
}

export function EventsSection({
  active,
  evTab,
  onTabChange,
  filteredEvents,
  allEvents,
  upcomingCount,
  upcomingXpTotal,
  onNewEvent,
  onViewEvent,
  onDeleteEvent,
}: EventsSectionProps) {
  const listRef = useRef<HTMLDivElement>(null);
  const prevTabRef = useRef(evTab);

  useEffect(() => {
    if (prevTabRef.current === evTab) return;
    prevTabRef.current = evTab;
    const list = listRef.current;
    if (!list || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const rows = list.querySelectorAll(".ev-row");
    if (rows.length) {
      gsap.from(rows, {
        y: 14,
        opacity: 0,
        duration: 0.6,
        stagger: 0.05,
        ease: "expo.out",
        clearProps: "transform,opacity",
      });
    }
  }, [evTab]);

  return (
    <section className={`view${active ? " on" : ""}`} data-view="events">
      <div className="page-head sm">
        <div>
          <h1>Chapter Events</h1>
          <p>Create and manage events for your domain.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" onClick={onNewEvent}>
            <Icon name="plus" />
            Create Event
          </button>
        </div>
      </div>

      <SlidingTabs
        id="evTabs"
        active={evTab}
        onChange={onTabChange}
        tabs={[
          { value: "all", label: "All Events" },
          { value: "up", label: "Upcoming" },
          { value: "past", label: "Past" },
        ]}
      />

      <div className="grid">
        <div className="card c8" data-k="list">
          <div id="evList" ref={listRef}>
            {filteredEvents.length ? (
              filteredEvents.map((ev) => (
                <EventRow
                  key={ev.id}
                  ev={ev}
                  index={Math.max(0, allEvents.indexOf(ev))}
                  withMenu
                  onView={onViewEvent}
                  onDelete={onDeleteEvent}
                />
              ))
            ) : (
              <div className="empty">
                <span className="tile t-ind">
                  <Icon name="cal" />
                </span>
                <b>{evTab === "all" ? "No events yet" : "Nothing here"}</b>
                Create your first event and reward attendees with XP.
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
            <h3>Event Stats</h3>
          </div>
          <div className="row-i brow">
            <span className="tile t-ind">
              <Icon name="cal" />
            </span>
            <div className="tx">
              <span>Total Events</span>
              <b className="num" id="esTot" style={{ fontSize: 22 }}>
                {allEvents.length}
              </b>
            </div>
          </div>
          <div className="row-i brow">
            <span className="tile t-green">
              <Icon name="rocket" />
            </span>
            <div className="tx">
              <span>Upcoming</span>
              <b className="num" id="esUp" style={{ fontSize: 22 }}>
                {upcomingCount}
              </b>
            </div>
          </div>
          <div className="row-i brow">
            <span className="tile t-yellow">
              <Icon name="bolt" />
            </span>
            <div className="tx">
              <span>XP on offer</span>
              <b className="num" id="esXp" style={{ fontSize: 22 }}>
                {nf(upcomingXpTotal)} XP
              </b>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

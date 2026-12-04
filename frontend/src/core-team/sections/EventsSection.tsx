"use client";

import React from "react";
import { EventManageView } from "../components/EventManageView";
import { EventRow } from "../components/EventRow";
import { Icon } from "../components/SvgSymbols";
import type { CoreEvent } from "../types";
import { nf } from "../utils";

interface EventsSectionProps {
  active: boolean;
  domainName: string;
  upcomingEvents: CoreEvent[];
  pastEvents: CoreEvent[];
  allEvents: CoreEvent[];
  upcomingXpTotal: number;
  selectedEvent: CoreEvent | null;
  onBackToList: () => void;
  onEventUpdated: (updated: CoreEvent) => void;
  onToast: (msg: string) => void;
  onNewEvent: (e: React.MouseEvent<HTMLElement>) => void;
  onViewEvent: (ev: CoreEvent) => void;
  onDeleteEvent: (ev: CoreEvent) => void;
}

export function EventsSection({
  active,
  domainName,
  upcomingEvents,
  pastEvents,
  allEvents,
  upcomingXpTotal,
  selectedEvent,
  onBackToList,
  onEventUpdated,
  onToast,
  onNewEvent,
  onViewEvent,
  onDeleteEvent,
}: EventsSectionProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="events">
      {selectedEvent ? (
        <EventManageView
          key={selectedEvent.id}
          event={selectedEvent}
          onBack={onBackToList}
          onEventUpdated={onEventUpdated}
          onDeleteEvent={onDeleteEvent}
          onToast={onToast}
        />
      ) : (
        <>
          <div className="page-head sm">
        <div>
          <h1>Chapter Events</h1>
          <p>Events created by the {domainName} team.</p>
        </div>
        <div className="ph-actions">
          <button type="button" className="btn" onClick={onNewEvent}>
            <Icon name="plus" />
            Create Event
          </button>
        </div>
      </div>

      <div className="grid">
        <div
          className="c8"
          style={{ display: "flex", flexDirection: "column", gap: 16 }}
        >
          <div className="card" data-k="list">
            <div className="head">
              <h3>Upcoming Events</h3>
              <span className="pill">{upcomingEvents.length}</span>
            </div>
            <div id="evUpcomingList">
              {upcomingEvents.length ? (
                upcomingEvents.map((ev) => (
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
                  <b>No upcoming events for {domainName}</b>
                  Create an event for your team and reward attendees with XP.
                  <br />
                  <button type="button" className="btn" onClick={onNewEvent}>
                    <Icon name="plus" />
                    Create Event
                  </button>
                </div>
              )}
            </div>
          </div>

          <div className="card" data-k="list">
            <div className="head">
              <h3>Past Events</h3>
              <span className="pill">{pastEvents.length}</span>
            </div>
            <div id="evPastList">
              {pastEvents.length ? (
                pastEvents.map((ev) => (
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
                  <span className="tile t-blue">
                    <Icon name="clock" />
                  </span>
                  <b>No past events yet</b>
                  Completed {domainName} events will appear here.
                </div>
              )}
            </div>
          </div>
        </div>

        <div className="card c4" data-k="list">
          <div className="head">
            <h3>Event Stats</h3>
          </div>
          <div className="row-i brow">
            <span className="tile t-ind">
              <Icon name="shield" />
            </span>
            <div className="tx">
              <span>Core Team</span>
              <b style={{ fontSize: 16 }}>{domainName}</b>
            </div>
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
                {upcomingEvents.length}
              </b>
            </div>
          </div>
          <div className="row-i brow">
            <span className="tile t-blue">
              <Icon name="clock" />
            </span>
            <div className="tx">
              <span>Past</span>
              <b className="num" id="esPast" style={{ fontSize: 22 }}>
                {pastEvents.length}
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
        </>
      )}
    </section>
  );
}

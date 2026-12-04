"use client";

import React from "react";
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
  onNavigate,
  onNewEvent,
  onViewEvent,
}: OverviewSectionProps) {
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
          <b className="num" data-count={builders.length}>
            {builders.length}
          </b>
          <span className="lbl">Active Participants</span>
        </div>

        <div className="card stat c3 s4" data-k="stat">
          <span className="tile t-green">
            <Icon name="cal" />
          </span>
          <b className="num" id="stUp" data-count={upcomingEvents.length}>
            {upcomingEvents.length}
          </b>
          <span className="lbl">Upcoming Events</span>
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

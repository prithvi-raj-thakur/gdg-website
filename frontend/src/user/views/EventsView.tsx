"use client";

import React from "react";
import gsap from "gsap";
import type { CommunityEventItem, EventsResponse } from "@/lib/auth";
import { EV_TITLES } from "../data";
import type { UserRoute } from "../types";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface EventsViewProps {
  active: boolean;
  evTab: string;
  eventsData: EventsResponse | null;
  loading?: boolean;
  onTabChange: (tab: string) => void;
  onToggleReg: (event: CommunityEventItem) => void;
  onNavigate: (route: UserRoute) => void;
  onToast: (msg: string) => void;
}

function formatDateParts(iso: string): {
  day: string;
  monthYear: string;
  full: string;
} {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return { day: "--", monthYear: "TBD", full: "TBD" };
  }
  const day = String(date.getDate());
  const month = date.toLocaleString("en-US", { month: "short" }).toUpperCase();
  const year = date.getFullYear();
  return {
    day,
    monthYear: `${month} · ${year}`,
    full: date.toLocaleDateString("en-US", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }),
  };
}

function categoryIcon(category: string): { icon: string; color: string } {
  const cat = category.toLowerCase();
  if (cat.includes("hack")) return { icon: "trophy", color: "yellow" };
  if (cat.includes("cloud")) return { icon: "cloud", color: "green" };
  return { icon: "code", color: "blue" };
}

export function EventsView({
  active,
  evTab,
  eventsData,
  loading,
  onTabChange,
  onToggleReg,
  onNavigate,
  onToast,
}: EventsViewProps) {
  const allEvents = eventsData?.events ?? [];
  const upcomingEvents = allEvents.filter(
    (e) => e.status.toUpperCase() === "UPCOMING"
  );
  const featured = upcomingEvents[0] ?? null;
  const featuredDate = featured ? formatDateParts(featured.eventDate) : null;

  const list = allEvents.filter((e) => {
    const status = e.status.toUpperCase();
    const cat = (e.category || "").toLowerCase();
    if (evTab === "up") return status === "UPCOMING";
    if (evTab === "past") return status !== "UPCOMING";
    return cat.includes(evTab);
  });

  const bounceBtn = (el: HTMLElement | null) => {
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      gsap.fromTo(
        el,
        { scale: 0.7 },
        { scale: 1, duration: 0.6, ease: "back.out(2.4)" }
      );
    }
  };

  return (
    <section className={`view${active ? " on" : ""}`} data-view="events">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Events" />
          </h1>
          <p>Discover, join and earn custom XP at GDG events!</p>
        </div>
        <div className="ph-actions">
          <button
            type="button"
            className="btn ghost"
            data-toast="Calendar view is coming soon"
            onClick={() => onToast("Calendar view is coming soon")}
          >
            <Icon name="cal" />
            View Calendar
          </button>
        </div>
      </div>

      <SlidingTabs
        name="events"
        className="tabs-row"
        active={evTab}
        onChange={onTabChange}
        tabs={[
          { value: "up", label: "Upcoming" },
          { value: "past", label: "Past Events" },
          { value: "workshop", label: "Workshops" },
          { value: "hack", label: "Hackathons" },
        ]}
      />

      <div className="grid">
        <Card className="c8" dataK="evfeat">
          {loading && !allEvents.length ? (
            <div className="empty">Loading events...</div>
          ) : featured && featuredDate ? (
            <div className="ev-feat">
              <div className="ev-vis">
                <svg className="big" viewBox="0 0 100 60">
                  <path className="gp" d="M30 6L8 30" stroke="#ea4335" />
                  <path className="gp" d="M8 30l22 24" stroke="#4285f4" />
                  <path className="gp" d="M70 6l22 24" stroke="#34a853" />
                  <path className="gp" d="M92 30L70 54" stroke="#fbbc04" />
                </svg>
                <div className="date">
                  <b className="num">{featuredDate.day}</b>
                  <span>{featuredDate.monthYear}</span>
                </div>
              </div>
              <div className="info">
                <span className="pillt" data-s>
                  Upcoming · +{featured.xpReward} XP
                </span>
                <h2 data-s>{featured.title}</h2>
                {featured.description ? (
                  <p className="d" data-s>
                    {featured.description}
                  </p>
                ) : null}
                <div className="meta-row" data-s>
                  <span>
                    <Icon name="cal" />
                    {featuredDate.full}
                  </span>
                  {featured.location ? (
                    <span>
                      <Icon name="pin" />
                      {featured.location}
                    </span>
                  ) : null}
                </div>
                <div data-s>
                  <button
                    type="button"
                    className={`btn${featured.registered ? " done" : ""}`}
                    id="regBwg"
                    data-reg={featured.id}
                    onClick={() => onToggleReg(featured)}
                  >
                    {featured.attended ? (
                      <>
                        <Icon name="check" />
                        Attended
                      </>
                    ) : featured.registered ? (
                      <>
                        <Icon name="check" />
                        Registered
                      </>
                    ) : (
                      <>
                        Register Now <Icon name="arrow" />
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <div className="empty" style={{ padding: "36px 20px" }}>
              No upcoming events scheduled yet. Events created by GDG organizers will appear here.
            </div>
          )}
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>How Event XP Works</h3>
          </div>
          <div className="hl">
            <div data-s>
              <span className="ck pop">
                <Icon name="check" />
              </span>
              Register for any session
            </div>
            <div data-s>
              <span className="ck pop">
                <Icon name="check" />
              </span>
              Custom XP per event
            </div>
            <div data-s>
              <span className="ck pop">
                <Icon name="check" />
              </span>
              Awarded once upon attendance
            </div>
          </div>
        </Card>

        <Card className="c12" dataK="evmore">
          <div className="head">
            <h3 id="evMoreTitle">{EV_TITLES[evTab] || "Events"}</h3>
            <a
              href="#/events"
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
          <div className="egrid" id="egrid">
            {list.length ? (
              list.map((e) => {
                const { icon, color } = categoryIcon(e.category || "workshop");
                const isUpcoming = e.status.toUpperCase() === "UPCOMING";
                const dt = formatDateParts(e.eventDate).full;
                return (
                  <article
                    key={e.id}
                    className="ecard"
                    data-id={e.id}
                    onClick={() => {
                      if (isUpcoming && !e.attended) {
                        onToggleReg(e);
                        const btn = document.querySelector<HTMLElement>(
                          `#egrid [data-reg="${e.id}"]`
                        );
                        requestAnimationFrame(() => bounceBtn(btn));
                      }
                    }}
                  >
                    <div className="etop">
                      <span className={`tile t-${color}`}>
                        <Icon name={icon} />
                      </span>
                      {e.attended ? (
                        <span className="dpill">Attended · +{e.xpReward} XP</span>
                      ) : isUpcoming ? (
                        <span className="dpill">+{e.xpReward} XP</span>
                      ) : (
                        <span className="dpill past">Completed</span>
                      )}
                    </div>
                    <h4>{e.title}</h4>
                    {e.description ? <p>{e.description}</p> : null}
                    <div className="efoot">
                      <span className="edt">
                        <Icon name="cal" />
                        {dt}
                      </span>
                      {isUpcoming && !e.attended && (
                        <button
                          type="button"
                          className={`go${e.registered ? " on" : ""}`}
                          data-reg={e.id}
                          aria-label="Register"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onToggleReg(e);
                            bounceBtn(ev.currentTarget);
                          }}
                        >
                          <Icon name={e.registered ? "check" : "arrow"} />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="empty">No events in this category yet.</div>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}

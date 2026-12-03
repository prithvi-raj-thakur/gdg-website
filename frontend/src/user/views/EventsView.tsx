"use client";

import React, { useState } from "react";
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
  if (cat.includes("seminar")) return { icon: "users", color: "purple" };
  if (cat.includes("challeng")) return { icon: "flame", color: "red" };
  if (cat.includes("cloud")) return { icon: "cloud", color: "green" };
  return { icon: "code", color: "blue" };
}

function formatEventTimeLabel(time?: string | null): string {
  if (!time) return "";
  const parts = time.split(":");
  if (parts.length < 2) return time;
  const h = Number(parts[0]);
  const m = Number(parts[1]);
  if (Number.isNaN(h) || Number.isNaN(m)) return time;
  const ap = h >= 12 ? "PM" : "AM";
  return `${h % 12 || 12}:${("0" + m).slice(-2)} ${ap}`;
}

function looksLikeUrl(v?: string | null): boolean {
  return Boolean(v && /^https?:\/\//i.test(v.trim()));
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
  const [detailEventId, setDetailEventId] = useState<string | null>(null);
  const allEvents = eventsData?.events ?? [];
  const upcomingEvents = allEvents.filter(
    (e) => e.status.toUpperCase() === "UPCOMING"
  );
  const featured = upcomingEvents[0] ?? null;
  const featuredDate = featured ? formatDateParts(featured.eventDate) : null;
  const detailEvent =
    detailEventId ? allEvents.find((e) => e.id === detailEventId) ?? null : null;

  const list = allEvents.filter((e) => {
    const status = e.status.toUpperCase();
    const cat = (e.category || "").toLowerCase();
    if (evTab === "up") return status === "UPCOMING";
    if (evTab === "past") return status !== "UPCOMING";
    if (evTab === "challenges") return cat.includes("challeng");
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
          { value: "hackathon", label: "Hackathon" },
          { value: "seminar", label: "Seminar" },
          { value: "workshop", label: "Workshop" },
          { value: "challenges", label: "Challenges" },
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
                  {featured.category || "Workshop"} · Upcoming · +{featured.xpReward} XP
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
                <div className="feat-actions" data-s>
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
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => setDetailEventId(featured.id)}
                  >
                    View More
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
                const { icon, color } = categoryIcon(e.category || "Workshop");
                const isUpcoming = e.status.toUpperCase() === "UPCOMING";
                const dt = formatDateParts(e.eventDate).full;
                const timeLabel = formatEventTimeLabel(e.eventTime);
                return (
                  <article
                    key={e.id}
                    className="ecard"
                    data-id={e.id}
                    onClick={() => setDetailEventId(e.id)}
                  >
                    {e.coverImage ? (
                      <div className="ecard-cover">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img src={e.coverImage} alt={e.title} />
                      </div>
                    ) : null}
                    <div className="etop">
                      <span className={`tile t-${color}`}>
                        <Icon name={icon} />
                      </span>
                      <div className="ecard-tags">
                        <span className="ecard-tag">{e.category || "Workshop"}</span>
                        {e.eventMode ? (
                          <span className="ecard-tag">{e.eventMode}</span>
                        ) : null}
                        {e.attended ? (
                          <span className="dpill">Attended · +{e.xpReward} XP</span>
                        ) : isUpcoming ? (
                          <span className="dpill">+{e.xpReward} XP</span>
                        ) : (
                          <span className="dpill past">Completed</span>
                        )}
                      </div>
                    </div>
                    <h4>{e.title}</h4>
                    {e.description ? (
                      <p className="ecard-desc">{e.description}</p>
                    ) : null}
                    <div className="edt">
                      <Icon name="cal" />
                      <span>
                        {dt}
                        {timeLabel ? ` · ${timeLabel}` : ""}
                      </span>
                    </div>
                    <div className="ecard-actions">
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          setDetailEventId(e.id);
                        }}
                      >
                        View More
                      </button>
                      {e.attended ? (
                        <button
                          type="button"
                          className="btn sm done"
                          disabled
                          onClick={(ev) => ev.stopPropagation()}
                        >
                          <Icon name="check" />
                          Attended
                        </button>
                      ) : isUpcoming ? (
                        <button
                          type="button"
                          className={`btn sm${e.registered ? " done" : ""}`}
                          data-reg={e.id}
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onToggleReg(e);
                            bounceBtn(ev.currentTarget);
                          }}
                        >
                          {e.registered ? (
                            <>
                              <Icon name="check" />
                              Registered
                            </>
                          ) : (
                            <>
                              Register
                              <Icon name="arrow" />
                            </>
                          )}
                        </button>
                      ) : (
                        <button
                          type="button"
                          className="btn ghost sm"
                          disabled
                          onClick={(ev) => ev.stopPropagation()}
                        >
                          Closed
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

      {detailEvent ? (
        <div
          className="av-modal-scrim"
          role="dialog"
          aria-modal="true"
          aria-labelledby="evDetailTitle"
          onClick={() => setDetailEventId(null)}
        >
          <div
            className="av-modal ev-modal"
            onClick={(ev) => ev.stopPropagation()}
          >
            <div className="av-modal-head">
              <h3 id="evDetailTitle">{detailEvent.title}</h3>
              <button
                type="button"
                className="av-modal-close"
                aria-label="Close event details"
                onClick={() => setDetailEventId(null)}
              >
                <Icon name="x" />
              </button>
            </div>

            {detailEvent.coverImage ? (
              <div className="ev-modal-cover">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={detailEvent.coverImage} alt={detailEvent.title} />
              </div>
            ) : null}

            <div className="ecard-tags">
              <span className="ecard-tag">{detailEvent.category || "Workshop"}</span>
              {detailEvent.eventMode ? (
                <span className="ecard-tag">{detailEvent.eventMode}</span>
              ) : null}
              <span className="dpill">+{detailEvent.xpReward} XP</span>
              {detailEvent.attended ? (
                <span className="dpill">Attended</span>
              ) : detailEvent.registered ? (
                <span className="dpill">Registered</span>
              ) : detailEvent.status.toUpperCase() !== "UPCOMING" ? (
                <span className="dpill past">Completed</span>
              ) : null}
            </div>

            <div className="ev-modal-kv">
              <div className="ev-modal-kv-item">
                <span>Date &amp; Time</span>
                <b>
                  {formatDateParts(detailEvent.eventDate).full}
                  {detailEvent.eventTime
                    ? ` · ${formatEventTimeLabel(detailEvent.eventTime)}`
                    : ""}
                </b>
              </div>
              <div className="ev-modal-kv-item">
                <span>Duration</span>
                <b>{detailEvent.duration || "TBD"}</b>
              </div>
              <div className="ev-modal-kv-item">
                <span>
                  {detailEvent.eventMode === "Online" ? "Meeting Link" : "Venue"}
                </span>
                {looksLikeUrl(detailEvent.location) ? (
                  <a
                    href={detailEvent.location || "#"}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    {detailEvent.location}
                  </a>
                ) : (
                  <b>{detailEvent.location || "Campus / TBA"}</b>
                )}
              </div>
              {detailEvent.googleFormUrl ? (
                <div className="ev-modal-kv-item">
                  <span>Google Form</span>
                  <a
                    href={detailEvent.googleFormUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    Open Registration Form
                  </a>
                </div>
              ) : null}
            </div>

            {detailEvent.description ? (
              <div className="ev-modal-section">
                <h4>About this event</h4>
                <div className="ev-modal-desc">{detailEvent.description}</div>
              </div>
            ) : null}

            {detailEvent.keyPoints && detailEvent.keyPoints.length > 0 ? (
              <div className="ev-modal-section">
                <h4>What you&apos;ll get</h4>
                <ul className="ev-modal-points">
                  {detailEvent.keyPoints.map((pt, idx) => (
                    <li key={`${idx}-${pt}`}>
                      <Icon name="check" />
                      <span>{pt}</span>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {detailEvent.speakers && detailEvent.speakers.length > 0 ? (
              <div className="ev-modal-section">
                <h4>
                  {detailEvent.speakers.length > 1 ? "Speakers" : "Speaker"}
                </h4>
                <div className="ev-modal-speakers">
                  {detailEvent.speakers.map((sp, idx) => (
                    <div key={`${idx}-${sp.name}`} className="ev-modal-spk">
                      <span className="ev-modal-spk-av">
                        {(sp.name.trim().charAt(0) || "S").toUpperCase()}
                      </span>
                      <div className="av-modal-meta">
                        <b>{sp.name || "Guest Speaker"}</b>
                        {sp.role ? <span>{sp.role}</span> : null}
                      </div>
                    </div>
                  ))}
                </div>
              </div>
            ) : null}

            <div className="ev-modal-foot">
              {detailEvent.googleFormUrl ? (
                <a
                  href={detailEvent.googleFormUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn ghost"
                >
                  Google Form <Icon name="ext" />
                </a>
              ) : null}
              <button
                type="button"
                className="btn ghost"
                onClick={() => setDetailEventId(null)}
              >
                Close
              </button>
              {detailEvent.attended ? (
                <button type="button" className="btn done" disabled>
                  <Icon name="check" />
                  Attended
                </button>
              ) : detailEvent.status.toUpperCase() === "UPCOMING" ? (
                <button
                  type="button"
                  className={`btn${detailEvent.registered ? " done" : ""}`}
                  onClick={() => onToggleReg(detailEvent)}
                >
                  {detailEvent.registered ? (
                    <>
                      <Icon name="check" />
                      Registered
                    </>
                  ) : (
                    <>
                      Register Now
                      <Icon name="arrow" />
                    </>
                  )}
                </button>
              ) : null}
            </div>
          </div>
        </div>
      ) : null}
    </section>
  );
}

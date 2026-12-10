"use client";

import React, { useState } from "react";
import gsap from "gsap";
import type {
  EventsResponse,
  CommunityEventItem,
  UserNotificationItem,
} from "@/lib/auth";
import { EV_TITLES } from "../data";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";
import { GdgLoader } from "@/components/GdgLoader";

function formatOfferedBy(coreTeamDomain?: string | null): string {
  const domain = coreTeamDomain?.trim();
  if (!domain) return "Offered by GDG-NSEC";
  const teamLabel = /\bteam\b/i.test(domain) ? domain : `${domain} Team`;
  return `Offered by ${teamLabel}, GDG-NSEC`;
}

interface EventsViewProps {
  active: boolean;
  evTab: string;
  eventsData: EventsResponse | null;
  notifications?: UserNotificationItem[];
  loading?: boolean;
  selectedEventId?: string | null;
  onOpenDetail?: (eventId: string) => void;
  onCloseDetail?: () => void;
  onTabChange: (tab: string) => void;
  onToggleReg: (event: CommunityEventItem) => void;
  onNavigateCertificates?: () => void;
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

function isEventUpcoming(e: CommunityEventItem): boolean {
  if (e.status.toUpperCase() !== "UPCOMING") return false;
  const ts = Date.parse(e.eventDate);
  if (!Number.isNaN(ts) && ts < Date.now()) return false;
  return true;
}

function getRegistrationBlockReason(e: CommunityEventItem): "closed" | "full" | null {
  if (e.attended || e.registered) return null;
  if (!isEventUpcoming(e) || e.registrationClosed) return "closed";
  if (e.registrationDeadline) {
    const dl = new Date(e.registrationDeadline);
    if (!Number.isNaN(dl.getTime()) && Date.now() > dl.getTime()) {
      return "closed";
    }
  }
  if (
    typeof e.participantLimit === "number" &&
    e.participantLimit > 0 &&
    (e.registeredCount ?? 0) >= e.participantLimit
  ) {
    return "full";
  }
  return null;
}

export function EventsView({
  active,
  evTab,
  eventsData,
  notifications = [],
  loading,
  selectedEventId,
  onOpenDetail,
  onCloseDetail,
  onTabChange,
  onToggleReg,
  onNavigateCertificates,
  onToast,
}: EventsViewProps) {
  const [localDetailId, setLocalDetailId] = useState<string | null>(null);
  const [formPromptEvent, setFormPromptEvent] =
    useState<CommunityEventItem | null>(null);
  const [closedNoticeEvent, setClosedNoticeEvent] =
    useState<CommunityEventItem | null>(null);

  const activeDetailId =
    selectedEventId !== undefined ? selectedEventId : localDetailId;

  const openDetailPage = (eventId: string) => {
    if (onOpenDetail) onOpenDetail(eventId);
    else setLocalDetailId(eventId);
  };

  const closeDetailPage = () => {
    if (onCloseDetail) onCloseDetail();
    else setLocalDetailId(null);
  };

  const allEvents = eventsData?.events ?? [];
  const upcomingEvents = allEvents.filter(isEventUpcoming);
  const featured =
    [...upcomingEvents].sort((a, b) => {
      const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
      const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
      return tb - ta;
    })[0] ?? null;
  const featuredDate = featured ? formatDateParts(featured.eventDate) : null;
  const detailEvent =
    activeDetailId ? allEvents.find((e) => e.id === activeDetailId) ?? null : null;

  const handleRegisterClick = (ev: CommunityEventItem) => {
    if (ev.attended) return;
    const blockReason = getRegistrationBlockReason(ev);
    if (blockReason === "closed") {
      onToast("Registration has been closed.");
      setClosedNoticeEvent(ev);
      return;
    }
    if (blockReason === "full") {
      onToast("This event has reached its total participant limit.");
      return;
    }
    const isUpcoming = isEventUpcoming(ev);
    const willRegister = !ev.registered && isUpcoming;
    onToggleReg(ev);
    if (willRegister && ev.googleFormUrl) {
      setFormPromptEvent(ev);
    }
  };

  const list = allEvents.filter((e) => {
    const upcoming = isEventUpcoming(e);
    if (evTab === "up") return upcoming;
    if (evTab === "my") return e.registered || e.attended;
    if (evTab === "past") return !upcoming;
    return upcoming;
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

  const formPromptModal = formPromptEvent?.googleFormUrl ? (
    <div
      className="av-modal-scrim"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evFormPromptTitle"
      onClick={() => setFormPromptEvent(null)}
    >
      <div className="av-modal" onClick={(ev) => ev.stopPropagation()}>
        <div className="av-modal-head">
          <h3 id="evFormPromptTitle">Confirm Your Registration</h3>
          <button
            type="button"
            className="av-modal-close"
            aria-label="Close registration prompt"
            onClick={() => setFormPromptEvent(null)}
          >
            <Icon name="x" />
          </button>
        </div>
        <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 12 }}>
          {formPromptEvent.title}
        </p>
        <div className="ev-form-prompt-msg">
          Please fill this form to confirm registering.
        </div>
        <div className="ev-form-prompt-actions">
          <button
            type="button"
            className="btn ghost"
            onClick={() => setFormPromptEvent(null)}
          >
            Close
          </button>
          <a
            href={formPromptEvent.googleFormUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="btn"
            onClick={() => setFormPromptEvent(null)}
          >
            Open Form <Icon name="ext" />
          </a>
        </div>
      </div>
    </div>
  ) : null;

  const closedNoticeModal = closedNoticeEvent ? (
    <div
      className="av-modal-scrim"
      role="dialog"
      aria-modal="true"
      aria-labelledby="evClosedNoticeTitle"
      onClick={() => setClosedNoticeEvent(null)}
    >
      <div className="av-modal" onClick={(ev) => ev.stopPropagation()}>
        <div className="av-modal-head">
          <h3 id="evClosedNoticeTitle">Registration Closed</h3>
          <button
            type="button"
            className="av-modal-close"
            aria-label="Close notice"
            onClick={() => setClosedNoticeEvent(null)}
          >
            <Icon name="x" />
          </button>
        </div>
        <p style={{ fontSize: 13.5, color: "var(--muted)", marginBottom: 12 }}>
          {closedNoticeEvent.title}
        </p>
        <div className="ev-form-prompt-msg">
          Registration has been closed.
        </div>
        <div className="ev-form-prompt-actions">
          <button
            type="button"
            className="btn"
            onClick={() => setClosedNoticeEvent(null)}
          >
            OK
          </button>
        </div>
      </div>
    </div>
  ) : null;

  if (activeDetailId) {
    const isDetailUpcoming = detailEvent ? isEventUpcoming(detailEvent) : false;
    const detailDate = detailEvent ? formatDateParts(detailEvent.eventDate) : null;

    return (
      <section className={`view${active ? " on" : ""}`} data-view="events">
        <div className="ev-page-back">
          <button
            type="button"
            className="btn ghost sm"
            onClick={closeDetailPage}
          >
            <Icon name="chev-l" />
            Back to Events
          </button>
        </div>

        {!detailEvent ? (
          <Card className="c12" dataK="evdetail">
            {loading && !allEvents.length ? (
              <GdgLoader label="Loading event details..." minHeight={180} />
            ) : (
              <div className="empty" style={{ padding: "48px 20px" }}>
                Event not found or removed.
              </div>
            )}
          </Card>
        ) : (
          <>
            <div className="page-head sm">
              <div>
                <h1>{detailEvent.title}</h1>
                <p>
                  {detailEvent.category || "Workshop"} ·{" "}
                  {detailEvent.eventMode || "Offline"} · +{detailEvent.xpReward} XP
                </p>
              </div>
              <div className="ph-actions">
                {detailEvent.attended ? (
                  <button type="button" className="btn done" disabled>
                    <Icon name="check" />
                    Attended
                  </button>
                ) : isDetailUpcoming ? (
                  getRegistrationBlockReason(detailEvent) === "full" ? (
                    <button type="button" className="btn ghost" disabled>
                      Event Full
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`btn${detailEvent.registered ? " done" : detailEvent.registrationClosed ? " ghost" : ""}`}
                      onClick={() => handleRegisterClick(detailEvent)}
                    >
                      {detailEvent.registered ? (
                        <>
                          <Icon name="check" />
                          Registered
                        </>
                      ) : detailEvent.registrationClosed ? (
                        <>
                          Register Now
                        </>
                      ) : (
                        <>
                          Register Now
                          <Icon name="arrow" />
                        </>
                      )}
                    </button>
                  )
                ) : (
                  <button type="button" className="btn ghost" disabled>
                    Closed
                  </button>
                )}
              </div>
            </div>

            <div className="grid">
              <Card className="c12" dataK="evdetailHero">
                <div className="ev-page-hero">
                  {detailEvent.coverImage ? (
                    <div className="ev-page-cover">
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={detailEvent.coverImage} alt={detailEvent.title} />
                    </div>
                  ) : null}
                  <div className="ev-page-summary">
                    <div className="ecard-tags">
                      <span className="ecard-tag">
                        {detailEvent.category || "Workshop"}
                      </span>
                      {detailEvent.eventMode ? (
                        <span className="ecard-tag">{detailEvent.eventMode}</span>
                      ) : null}
                      <span className="dpill">+{detailEvent.xpReward} XP</span>
                      {detailEvent.attended ? (
                        <span className="dpill">Attended</span>
                      ) : detailEvent.registered ? (
                        <span className="dpill">Registered</span>
                      ) : !isDetailUpcoming ? (
                        <span className="dpill past">Completed</span>
                      ) : null}
                    </div>

                    <div className="ev-page-kv">
                      <div className="ev-page-kv-item">
                        <span>Organized By</span>
                        <b>{formatOfferedBy(detailEvent.coreTeamDomain)}</b>
                      </div>
                      <div className="ev-page-kv-item">
                        <span>Date &amp; Time</span>
                        <b>
                          {detailDate?.full}
                          {detailEvent.eventTime
                            ? ` · ${formatEventTimeLabel(detailEvent.eventTime)}`
                            : ""}
                        </b>
                      </div>
                      <div className="ev-page-kv-item">
                        <span>Duration</span>
                        <b>{detailEvent.duration || "TBD"}</b>
                      </div>
                      <div className="ev-page-kv-item">
                        <span>
                          {detailEvent.eventMode === "Online"
                            ? "Meeting Link"
                            : "Venue"}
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
                      {detailEvent.registrationDeadline ? (
                        <div className="ev-page-kv-item">
                          <span>Last Registration Date</span>
                          <b>{formatDateParts(detailEvent.registrationDeadline).full}</b>
                        </div>
                      ) : null}
                      {detailEvent.participantLimit ? (
                        <div className="ev-page-kv-item">
                          <span>Participants Limit</span>
                          <b>
                            {detailEvent.registeredCount ?? 0} /{" "}
                            {detailEvent.participantLimit} registered
                          </b>
                        </div>
                      ) : null}
                    </div>
                  </div>
                </div>
              </Card>

              <Card className="c8" dataK="evdetailBody">
                <div className="head">
                  <h3>About this event</h3>
                </div>
                {detailEvent.description ? (
                  <div className="ev-page-desc">{detailEvent.description}</div>
                ) : (
                  <p style={{ color: "var(--muted)" }}>
                    No description provided for this event yet.
                  </p>
                )}

                {detailEvent.keyPoints && detailEvent.keyPoints.length > 0 ? (
                  <div style={{ marginTop: 24 }}>
                    <div className="head" style={{ marginBottom: 10 }}>
                      <h3>What you&apos;ll get</h3>
                    </div>
                    <ul className="ev-page-points">
                      {detailEvent.keyPoints.map((pt, idx) => (
                        <li key={`${idx}-${pt}`}>
                          <Icon name="check" />
                          <span>{pt}</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : null}
              </Card>

              <Card className="c4" dataK="evdetailSide">
                <div className="head">
                  <h3>Participation</h3>
                </div>
                <div className="ev-page-regbox">
                  <div className="ev-page-xp">
                    <span>Attendance reward</span>
                    <b>+{detailEvent.xpReward} XP</b>
                  </div>
                  {detailEvent.attended ? (
                    <button type="button" className="btn done block" disabled>
                      <Icon name="check" />
                      Attended
                    </button>
                  ) : isDetailUpcoming ? (
                    getRegistrationBlockReason(detailEvent) === "full" ? (
                      <button type="button" className="btn ghost block" disabled>
                        Event Full
                      </button>
                    ) : (
                      <button
                        type="button"
                        className={`btn block${detailEvent.registered ? " done" : detailEvent.registrationClosed ? " ghost" : ""}`}
                        onClick={() => handleRegisterClick(detailEvent)}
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
                    )
                  ) : (
                    <button type="button" className="btn ghost block" disabled>
                      Registration Closed
                    </button>
                  )}
                </div>

                {detailEvent.speakers && detailEvent.speakers.length > 0 ? (
                  <div style={{ marginTop: 22 }}>
                    <div className="head" style={{ marginBottom: 10 }}>
                      <h3>
                        {detailEvent.speakers.length > 1 ? "Speakers" : "Speaker"}
                      </h3>
                    </div>
                    <div className="ev-page-speakers">
                      {detailEvent.speakers.map((sp, idx) => (
                        <div key={`${idx}-${sp.name}`} className="ev-page-spk">
                          <span className="ev-page-spk-av">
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

                {detailEvent.registered || detailEvent.attended ? (
                  <div className="ev-announce">
                    <div className="ev-announce-head">
                      <Icon name="bell" />
                      <span>Event Announcement</span>
                    </div>
                    {detailEvent.googleFormUrl ? (
                      <>
                        <p>Please fill this form to confirm registering.</p>
                        <a
                          href={detailEvent.googleFormUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="btn sm block"
                        >
                          Fill Google Form <Icon name="ext" />
                        </a>
                      </>
                    ) : null}
                    {(notifications.some((n) => n.eventId === detailEvent.id) ||
                      (detailEvent.announcements && detailEvent.announcements.length > 0)) ? (
                      <div className="ev-announce-list">
                        {notifications
                          .filter((n) => n.eventId === detailEvent.id)
                          .map((n) => (
                            <div
                              key={n.id}
                              className="ev-announce-item"
                              style={{
                                borderColor: "rgba(34,197,94,0.35)",
                                background: "rgba(34,197,94,0.08)",
                              }}
                            >
                              <p>{n.message}</p>
                              <div
                                style={{
                                  display: "flex",
                                  alignItems: "center",
                                  justifyContent: "space-between",
                                  gap: 8,
                                  marginTop: 6,
                                  flexWrap: "wrap",
                                }}
                              >
                                <span>
                                  {new Date(n.createdAt).toLocaleString("en-IN", {
                                    day: "2-digit",
                                    month: "short",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  })}
                                </span>
                                {onNavigateCertificates && (
                                  <button
                                    type="button"
                                    className="btn sm"
                                    onClick={() => {
                                      closeDetailPage();
                                      onNavigateCertificates();
                                    }}
                                  >
                                    View Certificate
                                  </button>
                                )}
                              </div>
                            </div>
                          ))}
                        {(detailEvent.announcements ?? []).map((ann) => (
                          <div key={ann.id} className="ev-announce-item">
                            <p>{ann.message}</p>
                            {ann.createdAt ? (
                              <span>
                                {new Date(ann.createdAt).toLocaleString("en-IN", {
                                  day: "2-digit",
                                  month: "short",
                                  hour: "2-digit",
                                  minute: "2-digit",
                                })}
                              </span>
                            ) : null}
                          </div>
                        ))}
                      </div>
                    ) : !detailEvent.googleFormUrl ? (
                      <p>
                        You are registered! Check back here for session updates and
                        check-in instructions.
                      </p>
                    ) : null}
                  </div>
                ) : null}
              </Card>
            </div>
          </>
        )}

        {formPromptModal}
        {closedNoticeModal}
      </section>
    );
  }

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

      <div className="grid">
        <Card className="c8" dataK="evfeat">
          {loading && !allEvents.length ? (
            <GdgLoader label="Loading events..." minHeight={200} />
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
                  <span>
                    <Icon name="users" />
                    {formatOfferedBy(featured.coreTeamDomain)}
                  </span>
                </div>
                <div className="feat-actions" data-s>
                  {getRegistrationBlockReason(featured) === "full" ? (
                    <button type="button" className="btn ghost" disabled id="regBwg">
                      Event Full
                    </button>
                  ) : (
                    <button
                      type="button"
                      className={`btn${featured.registered ? " done" : featured.registrationClosed ? " ghost" : ""}`}
                      id="regBwg"
                      data-reg={featured.id}
                      onClick={() => handleRegisterClick(featured)}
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
                  )}
                  <button
                    type="button"
                    className="btn ghost"
                    onClick={() => openDetailPage(featured.id)}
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
      </div>

      <div style={{ marginTop: 18 }}>
        <SlidingTabs
          name="events"
          className="tabs-row"
          active={evTab}
          onChange={onTabChange}
          tabs={[
            { value: "up", label: "Upcoming Events" },
            { value: "my", label: "My Events" },
            { value: "past", label: "Past Events" },
          ]}
        />

        <div className="grid">
          <Card className="c12" dataK="evmore">
            <div className="head">
              <h3 id="evMoreTitle">{EV_TITLES[evTab] || "Upcoming Events"}</h3>
            </div>
            <div className="egrid" id="egrid">
            {loading && !allEvents.length ? (
              <GdgLoader label="Loading events..." minHeight={180} />
            ) : list.length ? (
              list.map((e) => {
                const { icon, color } = categoryIcon(e.category || "Workshop");
                const isUpcoming = isEventUpcoming(e);
                const dt = formatDateParts(e.eventDate).full;
                const timeLabel = formatEventTimeLabel(e.eventTime);
                return (
                  <article
                    key={e.id}
                    className="ecard"
                    data-id={e.id}
                    onClick={() => openDetailPage(e.id)}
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
                    <div className="edt" style={{ marginTop: 4 }}>
                      <Icon name="users" />
                      <span>{formatOfferedBy(e.coreTeamDomain)}</span>
                    </div>
                    <div className="ecard-actions">
                      <button
                        type="button"
                        className="btn ghost sm"
                        onClick={(ev) => {
                          ev.stopPropagation();
                          openDetailPage(e.id);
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
                        getRegistrationBlockReason(e) === "full" ? (
                          <button
                            type="button"
                            className="btn ghost sm"
                            disabled
                            onClick={(ev) => ev.stopPropagation()}
                          >
                            Full
                          </button>
                        ) : (
                          <button
                            type="button"
                            className={`btn sm${e.registered ? " done" : e.registrationClosed ? " ghost" : ""}`}
                            data-reg={e.id}
                            onClick={(ev) => {
                              ev.stopPropagation();
                              handleRegisterClick(e);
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
                        )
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
      </div>

      {formPromptModal}
      {closedNoticeModal}
    </section>
  );
}

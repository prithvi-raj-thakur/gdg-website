"use client";

import React from "react";
import gsap from "gsap";
import { EV_TITLES, EVENTS } from "../data";
import type { UserRoute } from "../types";
import { Card } from "../components/Card";
import { SlidingTabs } from "../components/SlidingTabs";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface EventsViewProps {
  active: boolean;
  evTab: string;
  registered: string[];
  onTabChange: (tab: string) => void;
  onToggleReg: (id: string) => void;
  onNavigate: (route: UserRoute) => void;
  onToast: (msg: string) => void;
}

export function EventsView({
  active,
  evTab,
  registered,
  onTabChange,
  onToggleReg,
  onNavigate,
  onToast,
}: EventsViewProps) {
  const list = EVENTS.filter((e) =>
    evTab === "up" ? e.st === "up" : evTab === "past" ? e.st === "past" : e.cat.includes(evTab)
  );
  const bwgRegistered = registered.includes("bwg");

  const bounceBtn = (el: HTMLElement | null) => {
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      gsap.fromTo(el, { scale: 0.7 }, { scale: 1, duration: 0.6, ease: "back.out(2.4)" });
    }
  };

  return (
    <section className={`view${active ? " on" : ""}`} data-view="events">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Events" />
          </h1>
          <p>Discover, join and be a part of exciting GDG events!</p>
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
          <div className="ev-feat">
            <div className="ev-vis">
              <svg className="big" viewBox="0 0 100 60">
                <path className="gp" d="M30 6L8 30" stroke="#ea4335" />
                <path className="gp" d="M8 30l22 24" stroke="#4285f4" />
                <path className="gp" d="M70 6l22 24" stroke="#34a853" />
                <path className="gp" d="M92 30L70 54" stroke="#fbbc04" />
              </svg>
              <div className="date">
                <b className="num" data-count="29">
                  29
                </b>
                <span>NOV · 2026</span>
              </div>
            </div>
            <div className="info">
              <span className="pillt" data-s>
                Upcoming
              </span>
              <h2 data-s>Build with Gemini</h2>
              <p className="d" data-s>
                Explore the power of Gemini and build intelligent solutions with Google&apos;s latest AI.
              </p>
              <div className="meta-row" data-s>
                <span>
                  <Icon name="cal" />
                  29 Nov, 2026
                </span>
                <span>
                  <Icon name="pin" />
                  NSEC, Auditorium
                </span>
              </div>
              <div data-s>
                <button
                  type="button"
                  className={`btn${bwgRegistered ? " done" : ""}`}
                  id="regBwg"
                  data-reg="bwg"
                  onClick={() => onToggleReg("bwg")}
                >
                  {bwgRegistered ? (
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
        </Card>

        <Card className="c4" dataK="generic">
          <div className="head">
            <h3>Event Highlights</h3>
          </div>
          <div className="hl">
            <div data-s>
              <span className="ck pop">
                <Icon name="check" />
              </span>
              Hands-on Workshop
            </div>
            <div data-s>
              <span className="ck pop">
                <Icon name="check" />
              </span>
              Expert Speakers
            </div>
            <div data-s>
              <span className="ck pop">
                <Icon name="check" />
              </span>
              Certificates
            </div>
          </div>
        </Card>

        <Card className="c12" dataK="evmore">
          <div className="head">
            <h3 id="evMoreTitle">{EV_TITLES[evTab]}</h3>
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
                const reg = registered.includes(e.id);
                return (
                  <article
                    key={e.id}
                    className="ecard"
                    data-id={e.id}
                    onClick={() => {
                      if (e.st === "up") {
                        onToggleReg(e.id);
                        const btn = document.querySelector<HTMLElement>(`#egrid [data-reg="${e.id}"]`);
                        requestAnimationFrame(() => bounceBtn(btn));
                      }
                    }}
                  >
                    <div className="etop">
                      <span className={`tile t-${e.c}`}>
                        <Icon name={e.ic} />
                      </span>
                      {e.st === "up" ? (
                        <span className="dpill">{e.days}</span>
                      ) : (
                        <span className="dpill past">Completed</span>
                      )}
                    </div>
                    <h4>{e.t}</h4>
                    {e.desc ? <p>{e.desc}</p> : null}
                    <div className="efoot">
                      <span className="edt">
                        <Icon name="cal" />
                        {e.d}
                      </span>
                      {e.st === "up" && (
                        <button
                          type="button"
                          className={`go${reg ? " on" : ""}`}
                          data-reg={e.id}
                          aria-label="Register"
                          onClick={(ev) => {
                            ev.stopPropagation();
                            onToggleReg(e.id);
                            bounceBtn(ev.currentTarget);
                          }}
                        >
                          <Icon name={reg ? "check" : "arrow"} />
                        </button>
                      )}
                    </div>
                  </article>
                );
              })
            ) : (
              <div className="empty">Nothing here yet.</div>
            )}
          </div>
        </Card>
      </div>
    </section>
  );
}

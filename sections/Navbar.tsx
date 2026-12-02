"use client";

import React from "react";

export default function Navbar() {
  return (
    <>
      <nav className="nav" id="nav">
        <a href="#top" aria-label="GDG on Campus NSEC home">
          <svg className="logo" viewBox="0 0 64 40" aria-hidden="true">
            <g stroke="currentColor" strokeWidth="1.9" strokeLinejoin="round">
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#EA4335" transform="translate(17 11) rotate(-35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#4285F4" transform="translate(17 29) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#34A853" transform="translate(47 11) rotate(35)" />
              <rect x="-13" y="-6" width="26" height="12" rx="6" fill="#FBBC04" transform="translate(47 29) rotate(-35)" />
            </g>
          </svg>
        </a>
        <div className="links" id="links">
          <a className="on" href="#top" data-sec="top">Home</a>
          <a href="#manifesto" data-sec="manifesto">About</a>
          <a href="#events" data-sec="events">Events</a>
          <a href="#team" data-sec="team">Community</a>
          <a href="#faq" data-sec="faq">FAQ</a>
        </div>
        <div className="navr">
          <a
            className="cta"
            id="navcta"
            href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/"
            target="_blank"
            rel="noopener"
          >
            Join Community
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </a>
          <button
            className="burger"
            id="burger"
            type="button"
            aria-label="Open menu"
            aria-expanded="false"
            aria-controls="mmenu"
          >
            <i></i>
            <i></i>
          </button>
        </div>
      </nav>

      <div className="mmenu" id="mmenu" aria-hidden="true">
        <nav aria-label="Mobile">
          <a className="ml on" href="#top" data-sec="top" style={{ "--i": 0 } as React.CSSProperties}>
            <small>01</small>Home
          </a>
          <a className="ml" href="#manifesto" data-sec="manifesto" style={{ "--i": 1 } as React.CSSProperties}>
            <small>02</small>About
          </a>
          <a className="ml" href="#events" data-sec="events" style={{ "--i": 2 } as React.CSSProperties}>
            <small>03</small>Events
          </a>
          <a className="ml" href="#team" data-sec="team" style={{ "--i": 3 } as React.CSSProperties}>
            <small>04</small>Community
          </a>
          <a className="ml" href="#faq" data-sec="faq" style={{ "--i": 4 } as React.CSSProperties}>
            <small>05</small>FAQ
          </a>
        </nav>
        <div>
          <a
            className="btn btn-yellow"
            href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/"
            target="_blank"
            rel="noopener"
          >
            Join Community
            <svg viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M3 8h10M9 4l4 4-4 4" />
            </svg>
          </a>
          <div className="mchips">
            <span style={{ background: "var(--blue-t)" } as React.CSSProperties}>Android</span>
            <span style={{ background: "var(--red-t)" } as React.CSSProperties}>Cloud</span>
            <span style={{ background: "var(--yellow-t)" } as React.CSSProperties}>Web</span>
            <span style={{ background: "var(--green-t)" } as React.CSSProperties}>AI / ML</span>
          </div>
        </div>
      </div>
    </>
  );
}

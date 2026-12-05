"use client";

import React from "react";
import SoundToggle from "@/components/SoundToggle";

export default function Navbar() {
  return (
    <>
      <nav className="nav" id="nav">
        <a href="#top" aria-label="GDG on Campus NSEC home">
          <img className="logo logo-light" src="/gdg-logo.png?v=2" alt="GDG on Campus NSEC" />
          <img className="logo logo-dark" src="/gdg-logo-dark.png" alt="GDG on Campus NSEC" />
        </a>
        <div className="navr">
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
          <SoundToggle />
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
        </div>
      </nav>

      <div className="mmenu" id="mmenu" aria-hidden="true">
        <div className="mmenu-frame">
          <div className="mmenu-grid">
            <div className="mmenu-nav-col">
              <div className="mmenu-kicker">Index · GDG on Campus NSEC</div>
              <nav aria-label="Main navigation">
                <a className="ml on" href="#top" data-sec="top">
                  <small>01</small><span className="ml-txt">Home</span><span className="ml-sub">Story &amp; Hero</span><span className="ml-arr">↗</span>
                </a>
                <a className="ml" href="#manifesto" data-sec="manifesto">
                  <small>02</small><span className="ml-txt">About</span><span className="ml-sub">Our Manifesto</span><span className="ml-arr">↗</span>
                </a>
                <a className="ml" href="#events" data-sec="events">
                  <small>03</small><span className="ml-txt">Events</span><span className="ml-sub">Workshops &amp; Hacks</span><span className="ml-arr">↗</span>
                </a>
                <a className="ml" href="#team" data-sec="team">
                  <small>04</small><span className="ml-txt">Community</span><span className="ml-sub">Core Builders</span><span className="ml-arr">↗</span>
                </a>
                <a className="ml" href="#faq" data-sec="faq">
                  <small>05</small><span className="ml-txt">FAQ</span><span className="ml-sub">How to Join</span><span className="ml-arr">↗</span>
                </a>
              </nav>
            </div>
            <aside className="mmenu-aside">
              <div className="mmenu-photo mmenu-reveal">
                <img src="/nsec-campus.png" alt="Netaji Subhash Engineering College Campus" />
                <div className="mmenu-photo-cap">
                  <span>CAMPUS CHAPTER</span>
                  <b>Netaji Subhash Engineering College</b>
                </div>
              </div>
              <div className="mmenu-meta-cols mmenu-reveal">
                <div>
                  <span className="mm-label">Chapter</span>
                  <p>Garia, Kolkata 700152</p>
                  <a
                    className="mm-link"
                    href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/"
                    target="_blank"
                    rel="noopener"
                  >
                    gdg.community.dev ↗
                  </a>
                </div>
                <div>
                  <span className="mm-label">Portals</span>
                  <a className="mm-link" href="/login?role=participant">Participant Hub ↗</a>
                  <a className="mm-link" href="/login?role=core-team">Core Team ↗</a>
                  <a className="mm-link" href="/login?role=admin">Admin Console ↗</a>
                </div>
              </div>
            </aside>
          </div>
          <div className="mmenu-bottom mmenu-reveal">
            <span>GDG ON CAMPUS NSEC · KOLKATA</span>
            <div className="mmenu-dots" aria-hidden="true">
              <i style={{ background: "#4285F4" }} />
              <i style={{ background: "#EA4335" }} />
              <i style={{ background: "#FBBC04" }} />
              <i style={{ background: "#34A853" }} />
            </div>
            <a
              className="mm-join"
              href="https://gdg.community.dev/gdg-on-campus-netaji-subhash-engineering-college-kolkata-india/"
              target="_blank"
              rel="noopener"
            >
              Join Community →
            </a>
          </div>
        </div>
      </div>
    </>
  );
}

"use client";

import React from "react";
import { Card } from "../components/Card";
import { SplitWords } from "../components/SplitHeading";
import { Icon } from "../components/SvgSymbols";

interface ProfileViewProps {
  active: boolean;
  onToast: (msg: string) => void;
}

export function ProfileView({ active, onToast }: ProfileViewProps) {
  return (
    <section className={`view${active ? " on" : ""}`} data-view="profile">
      <div className="page-head sm">
        <div>
          <h1>
            <SplitWords text="Developer Profile" />
          </h1>
          <p>Showcase your skills, projects and contributions.</p>
        </div>
        <div className="ph-actions">
          <button
            type="button"
            className="btn ghost"
            data-toast="Profile editing is coming soon"
            onClick={() => onToast("Profile editing is coming soon")}
          >
            <Icon name="user" />
            Edit Profile
          </button>
        </div>
      </div>

      <div className="grid">
        <Card className="c8" dataK="generic">
          <div className="pf">
            <div className="p-av pop">
              <span className="ring-g" />
              <div className="av">PT</div>
              <span className="on" />
            </div>
            <div style={{ minWidth: 0 }}>
              <h2 data-s>
                Prithvi Raj Thakur{" "}
                <svg viewBox="0 0 24 24">
                  <path
                    fill="#1a73e8"
                    d="M12 2l2.4 2 3.1-.3 1 3 2.7 1.6-.9 3 .9 3-2.7 1.6-1 3-3.1-.3L12 22l-2.4-2-3.1.3-1-3-2.7-1.6.9-3-.9-3 2.7-1.6 1-3 3.1.3z"
                  />
                  <path
                    d="M8.5 12l2.5 2.5 4.5-5"
                    stroke="#fff"
                    fill="none"
                    strokeWidth="2"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                </svg>
              </h2>
              <div className="h" data-s>
                @prithvi-raj-thakur
              </div>
              <div className="role" data-s>
                Full Stack Developer | Open Source Enthusiast
              </div>
              <div className="bio" data-s>
                Building cool stuff, learning new tech, and contributing to open source.
              </div>
              <div className="socials" data-s>
                <a href="#" className="sq" aria-label="GitHub" onClick={(e) => e.preventDefault()}>
                  <Icon name="github" />
                </a>
                <a href="#" className="sq" aria-label="LinkedIn" onClick={(e) => e.preventDefault()}>
                  <Icon name="linkedin" />
                </a>
                <a href="#" className="sq" aria-label="Instagram" onClick={(e) => e.preventDefault()}>
                  <Icon name="insta" />
                </a>
                <a href="#" className="sq" aria-label="YouTube" onClick={(e) => e.preventDefault()}>
                  <Icon name="youtube" />
                </a>
                <a href="#" className="sq" aria-label="Website" onClick={(e) => e.preventDefault()}>
                  <Icon name="ext" />
                </a>
              </div>
            </div>
          </div>
        </Card>

        <div className="c4 stats">
          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--blue)" }} />
                Repos
              </span>
              <span className="ico">
                <Icon name="repo" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="120">
                120
              </b>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--green)" }} />
                Commits
              </span>
              <span className="ico">
                <Icon name="commit" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="4.8" data-dec="1" data-suf="k">
                4.8k
              </b>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--yellow)" }} />
                Contributions
              </span>
              <span className="ico">
                <Icon name="contrib" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="628">
                628
              </b>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--red)" }} />
                Events
              </span>
              <span className="ico">
                <Icon name="cal" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="8">
                8
              </b>
            </div>
          </Card>
        </div>

        <Card className="c5" dataK="generic">
          <div className="head">
            <h3>Tech Stack</h3>
          </div>
          <div className="tags" style={{ marginTop: 0 }}>
            <span className="chp" data-s>
              React
            </span>
            <span className="chp" data-s>
              Next.js
            </span>
            <span className="chp" data-s>
              Python
            </span>
            <span className="chp" data-s>
              Firebase
            </span>
            <span className="chp" data-s>
              Git
            </span>
            <span className="chp" data-s>
              Tailwind CSS
            </span>
          </div>
        </Card>

        <Card className="c7" dataK="generic">
          <div className="head">
            <h3>Featured Projects</h3>
          </div>
          <div className="proj" data-s>
            <div className="thumb">
              <svg viewBox="0 0 150 96" width="100%" height="100%" preserveAspectRatio="xMidYMid slice">
                <rect width="150" height="96" fill="var(--thumb)" />
                <rect x="0" y="0" width="150" height="14" fill="var(--surface-2)" />
                <circle cx="8" cy="7" r="2" fill="#ea4335" />
                <circle cx="15" cy="7" r="2" fill="#fbbc04" />
                <circle cx="22" cy="7" r="2" fill="#34a853" />
                <rect x="14" y="26" width="70" height="8" rx="3" fill="var(--line-2)" />
                <rect x="14" y="40" width="102" height="5" rx="2" fill="var(--line)" />
                <rect x="14" y="50" width="88" height="5" rx="2" fill="var(--line)" />
                <rect x="14" y="66" width="36" height="14" rx="5" fill="#4285f4" />
              </svg>
            </div>
            <div style={{ minWidth: 0 }}>
              <h4>Nidhi Setu</h4>
              <p>AICTE FDR Sentinel Portal</p>
              <div className="bts">
                <button
                  type="button"
                  className="btn ghost sm"
                  data-toast="Live demo link not set yet"
                  onClick={() => onToast("Live demo link not set yet")}
                >
                  <Icon name="ext" />
                  Live Demo
                </button>
                <button
                  type="button"
                  className="btn ghost sm"
                  data-toast="Repository link not set yet"
                  onClick={() => onToast("Repository link not set yet")}
                >
                  <Icon name="github" />
                  View Repo
                </button>
              </div>
            </div>
          </div>
        </Card>
      </div>
    </section>
  );
}

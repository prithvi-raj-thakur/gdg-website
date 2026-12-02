"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import type { AuthUser } from "@/lib/auth";
import type { UserRoute } from "../types";
import { formatGithubStat, nf } from "../utils";
import { Card } from "../components/Card";
import { LevelDial } from "../components/LevelDial";
import { SplitWords } from "../components/SplitHeading";
import { CertCloudLogo, Icon, SwagArt } from "../components/SvgSymbols";
import { UserAvatar } from "../components/UserAvatar";

interface DashboardViewProps {
  active: boolean;
  xp: number;
  user?: AuthUser | null;
  onNavigate: (route: UserRoute) => void;
  onToast: (msg: string) => void;
}

export function DashboardView({ active, xp, user, onNavigate, onToast }: DashboardViewProps) {
  const [certDot, setCertDot] = useState(0);
  const [swagDot, setSwagDot] = useState(0);
  const certBodyRef = useRef<HTMLDivElement>(null);
  const swagBodyRef = useRef<HTMLDivElement>(null);

  const handlePager = (
    idx: number,
    curIdx: number,
    setIdx: (n: number) => void,
    target: HTMLDivElement | null
  ) => {
    if (idx === curIdx) return;
    const dir = idx > curIdx ? 1 : -1;
    setIdx(idx);
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (target && !reduce) {
      gsap.fromTo(
        target,
        { opacity: 0, x: 28 * dir },
        { opacity: 1, x: 0, duration: 0.7, ease: "power3.out", overwrite: true }
      );
    }
  };

  const displayName = user?.fullName || "Participant";
  const firstName = displayName.trim().split(/\s+/)[0] || "Participant";

  return (
    <section className={`view${active ? " on" : ""}`} data-view="dashboard">
      <div className="page-head">
        <div>
          <h1>
            <SplitWords text="Welcome back," />{" "}
            <b>
              <SplitWords text={`${firstName}!`} />
            </b>{" "}
            <span className="wave">👋</span>
          </h1>
          <p>Keep building, keep learning with GDG!</p>
        </div>
      </div>

      <div className="grid">
        <Card className="hero c8" dataK="hero">
          <div className="hero-grid" />
          <div className="hero-wash" />
          <div className="hero-in">
            <div className="profile">
              <div className="p-av">
                <span className="ring-g" />
                <UserAvatar name={displayName} avatarUrl={user?.avatarUrl} />
                <span className="pulse" />
                <span className="on" />
              </div>
              <div className="info">
                <h2>{displayName}</h2>
                <div className="h">{user?.email || "participant@nsec.ac.in"}</div>
                <span className="chip">
                  {user?.headline?.trim() || "GDG on Campus NSEC Participant"}
                </span>
                <div className="socials">
                  {user?.githubUrl?.trim() && (
                    <a
                      href={user.githubUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sq"
                      aria-label="GitHub"
                    >
                      <Icon name="github" />
                    </a>
                  )}
                  {user?.linkedinUrl?.trim() && (
                    <a
                      href={user.linkedinUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sq"
                      aria-label="LinkedIn"
                    >
                      <Icon name="linkedin" />
                    </a>
                  )}
                  {user?.instagramUrl?.trim() && (
                    <a
                      href={user.instagramUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="sq"
                      aria-label="Instagram"
                    >
                      <Icon name="insta" />
                    </a>
                  )}
                  <a
                    href="#/profile"
                    className="btn ghost sm"
                    data-go="profile"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate("profile");
                    }}
                  >
                    View Profile <Icon name="arrow" />
                  </a>
                </div>
              </div>
            </div>
            <div className="vr" />
            <LevelDial />
          </div>
        </Card>

        <div className="c4 stats">
          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--blue)" }} />
                Total XP
              </span>
              <span className="ico">
                <Icon name="star" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-xp data-comma="1" data-count={xp}>
                {nf(xp)}
              </b>
              <span className="pill">
                <Icon name="up" />
                12%
              </span>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--yellow)" }} />
                Achievements
              </span>
              <span className="ico">
                <Icon name="trophy" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="12">
                12
              </b>
              <span className="pill">
                <Icon name="up" />2
              </span>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--green)" }} />
                Events Attended
              </span>
              <span className="ico">
                <Icon name="cal" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="8">
                8
              </b>
              <span className="pill">
                <Icon name="up" />1
              </span>
            </div>
          </Card>

          <Card className="stat" dataK="stat">
            <div className="top">
              <span className="mono">
                <i style={{ background: "var(--red)" }} />
                Certificates
              </span>
              <span className="ico">
                <Icon name="cert" />
              </span>
            </div>
            <div className="val">
              <b className="num" data-count="3">
                3
              </b>
              <span className="pill">
                <Icon name="up" />1
              </span>
            </div>
          </Card>
        </div>

        <Card className="c5 r6 ev" dataK="ev">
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
          <div className="ev-body">
            <div className="ev-top">
              <h3>Upcoming Event</h3>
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
            <h4>Build with Gemini</h4>
            <div className="sub">Workshop &amp; Hands-on Session</div>
            <div className="meta">
              <div>
                <Icon name="cal" />
                29 Nov, 2026
              </div>
              <div>
                <Icon name="pin" />
                NSEC, Auditorium
              </div>
            </div>
            <a
              href="#/events"
              className="btn block"
              data-go="events"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("events");
              }}
            >
              Register Now <Icon name="arrow" />
            </a>
          </div>
        </Card>

        <Card className="c4 r6" dataK="lb">
          <div className="head">
            <h3>Leaderboard</h3>
            <span className="select" data-go="leaderboard" onClick={() => onNavigate("leaderboard")}>
              This Month <Icon name="down" />
            </span>
          </div>
          <div className="lb-h mono">
            <span>#</span>
            <span>Member</span>
            <span>XP</span>
          </div>
          <div className="lb-r" data-go="leaderboard" onClick={() => onNavigate("leaderboard")}>
            <span className="rk g">01</span>
            <div className="who">
              <span className="av" style={{ background: "var(--blue-bg)", color: "var(--blue)" }}>
                A
              </span>
              <span className="nm">Aarav Mehta</span>
              <span className="bar">
                <i style={{ width: "100%" }} />
              </span>
            </div>
            <span className="xp num">
              <span data-count="2850" data-comma="1">
                2,850
              </span>{" "}
              XP
            </span>
          </div>
          <div className="lb-r you" data-go="leaderboard" onClick={() => onNavigate("leaderboard")}>
            <span className="rk s">02</span>
            <div className="who">
              <span className="av" style={{ background: "var(--text)", color: "var(--bg)" }}>
                P
              </span>
              <span className="nm">You</span>
              <span className="bar">
                <i style={{ width: "89%" }} />
              </span>
            </div>
            <span className="xp num">
              <span data-count="2540" data-comma="1">
                2,540
              </span>{" "}
              XP
            </span>
          </div>
          <div className="lb-r" data-go="leaderboard" onClick={() => onNavigate("leaderboard")}>
            <span className="rk b">03</span>
            <div className="who">
              <span className="av" style={{ background: "var(--red-bg)", color: "var(--red)" }}>
                D
              </span>
              <span className="nm">Diya Sharma</span>
              <span className="bar">
                <i style={{ width: "81%" }} />
              </span>
            </div>
            <span className="xp num">
              <span data-count="2310" data-comma="1">
                2,310
              </span>{" "}
              XP
            </span>
          </div>
          <div className="lb-r" data-go="leaderboard" onClick={() => onNavigate("leaderboard")}>
            <span className="rk">04</span>
            <div className="who">
              <span className="av" style={{ background: "var(--green-bg)", color: "var(--green)" }}>
                R
              </span>
              <span className="nm">Rohan Verma</span>
              <span className="bar">
                <i style={{ width: "74%" }} />
              </span>
            </div>
            <span className="xp num">
              <span data-count="2120" data-comma="1">
                2,120
              </span>{" "}
              XP
            </span>
          </div>
          <div className="lb-r" data-go="leaderboard" onClick={() => onNavigate("leaderboard")}>
            <span className="rk">05</span>
            <div className="who">
              <span className="av" style={{ background: "var(--yellow-bg)", color: "var(--yellow)" }}>
                I
              </span>
              <span className="nm">Ishaan Gupta</span>
              <span className="bar">
                <i style={{ width: "69%" }} />
              </span>
            </div>
            <span className="xp num">
              <span data-count="1980" data-comma="1">
                1,980
              </span>{" "}
              XP
            </span>
          </div>
        </Card>

        <Card className="c3 r6" dataK="bd">
          <div className="head">
            <h3>My Badges</h3>
            <a
              href="#/achievements"
              className="link"
              data-go="achievements"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("achievements");
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div className="bl">
            <div className="bd" data-go="achievements" onClick={() => onNavigate("achievements")}>
              <span className="tile t-blue">
                <Icon name="code" />
              </span>
              Code Warrior
              <Icon name="chev-r" className="chev" />
            </div>
            <div className="bd" data-go="achievements" onClick={() => onNavigate("achievements")}>
              <span className="tile t-yellow">
                <Icon name="star" />
              </span>
              Event Regular
              <Icon name="chev-r" className="chev" />
            </div>
            <div className="bd" data-go="achievements" onClick={() => onNavigate("achievements")}>
              <span className="tile t-green">
                <Icon name="users" />
              </span>
              Community Builder
              <Icon name="chev-r" className="chev" />
            </div>
            <div className="bd" data-go="achievements" onClick={() => onNavigate("achievements")}>
              <span className="tile t-red">
                <Icon name="bolt" />
              </span>
              Hackathon Participant
              <Icon name="chev-r" className="chev" />
            </div>
            <div className="bd" data-go="achievements" onClick={() => onNavigate("achievements")}>
              <span className="tile t-purple">
                <Icon name="trophy" />
              </span>
              Top Contributor
              <Icon name="chev-r" className="chev" />
            </div>
          </div>
        </Card>

        <Card className="c4 r6" dataK="cert">
          <div className="head">
            <h3>Your Certificates</h3>
            <a
              href="#/certificates"
              className="link"
              data-go="certificates"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("certificates");
              }}
            >
              View All <Icon name="chev-r" />
            </a>
          </div>
          <div id="certBody" ref={certBodyRef}>
            <div className="certp">
              <div className="in">
                <div className="row">
                  <span className="mono">Certificate</span>
                  <CertCloudLogo />
                </div>
                <h4>Google Cloud Workshop 2026</h4>
                <div className="iss">Issued on: 12 Oct, 2026</div>
              </div>
            </div>
            <div className="cert-act">
              <a
                href="#"
                className="btn ghost sm block"
                data-toast="Connect a certificate file to enable PDF download"
                onClick={(e) => {
                  e.preventDefault();
                  onToast("Connect a certificate file to enable PDF download");
                }}
              >
                <Icon name="dl" />
                Download PDF
              </a>
            </div>
          </div>
          <div className="pager" data-for="certBody">
            {[0, 1, 2, 3].map((idx) => (
              <i
                key={idx}
                className={certDot === idx ? "on" : undefined}
                onClick={() => handlePager(idx, certDot, setCertDot, certBodyRef.current)}
              />
            ))}
          </div>
        </Card>

        <Card className="c5 r6" dataK="dev">
          <div className="head">
            <h3>Developer Profile</h3>
            <a
              href="#/profile"
              className="link"
              data-go="profile"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("profile");
              }}
            >
              Edit Profile <Icon name="chev-r" />
            </a>
          </div>
          <div className="dev-top">
            <div className="logo">
              <svg viewBox="0 0 100 60">
                <path className="gp" d="M30 6L8 30" stroke="#ea4335" />
                <path className="gp" d="M8 30l22 24" stroke="#4285f4" />
                <path className="gp" d="M70 6l22 24" stroke="#34a853" />
                <path className="gp" d="M92 30L70 54" stroke="#fbbc04" />
              </svg>
            </div>
            <div>
              <h4>{displayName}</h4>
              <div className="r">{user?.headline?.trim() || "GDG on Campus NSEC Participant"}</div>
            </div>
          </div>
          <p className="about">
            {user?.bio?.trim() ||
              "Building cool stuff, learning new tech, and contributing to open source."}
          </p>
          <div className="stats3">
            <div>
              <div className="k mono">
                <Icon name="repo" />
                Repos
              </div>
              <b className="num">
                {formatGithubStat(Boolean(user?.githubConnected), user?.githubRepos)}
              </b>
            </div>
            <div>
              <div className="k mono">
                <Icon name="commit" />
                Commits
              </div>
              <b className="num">
                {formatGithubStat(Boolean(user?.githubConnected), user?.githubCommits)}
              </b>
            </div>
            <div>
              <div className="k mono">
                <Icon name="contrib" />
                Contrib.
              </div>
              <b className="num">
                {formatGithubStat(Boolean(user?.githubConnected), user?.githubContributions)}
              </b>
            </div>
          </div>
          {user?.techStack?.trim() && (
            <div className="tags">
              {user.techStack
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
                .slice(0, 5)
                .map((t) => (
                  <span key={t}>{t}</span>
                ))}
            </div>
          )}
        </Card>

        <Card className="c3 r6 swag" dataK="swag">
          <div className="head">
            <h3>Redeem Swag</h3>
            <a
              href="#/swag"
              className="link"
              data-go="swag"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("swag");
              }}
            >
              View Store <Icon name="chev-r" />
            </a>
          </div>
          <div id="swagBody" ref={swagBodyRef}>
            <div className="prod">
              <SwagArt id="hoodie" />
            </div>
            <h4>GDG Hoodie</h4>
            <div className="xp">
              <b className="num" data-count="1000" data-comma="1">
                1,000
              </b>
              <span className="mono">XP</span>
            </div>
            <a
              href="#/swag"
              className="btn block"
              data-go="swag"
              onClick={(e) => {
                e.preventDefault();
                onNavigate("swag");
              }}
            >
              Redeem <Icon name="arrow" />
            </a>
          </div>
          <div className="pager" data-for="swagBody">
            {[0, 1, 2].map((idx) => (
              <i
                key={idx}
                className={swagDot === idx ? "on" : undefined}
                onClick={() => handlePager(idx, swagDot, setSwagDot, swagBodyRef.current)}
              />
            ))}
          </div>
        </Card>
      </div>
    </section>
  );
}

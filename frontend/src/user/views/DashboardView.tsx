"use client";

import React, { useRef, useState } from "react";
import gsap from "gsap";
import type {
  AchievementsResponse,
  AuthUser,
  CertificateItem,
  EventsResponse,
  LeaderboardResponse,
} from "@/lib/auth";
import { SWAG } from "../data";
import { resolveLevelProgress } from "../levels";
import type { UserRoute } from "../types";
import { formatGithubStat, hue, nf } from "../utils";
import { Card } from "../components/Card";
import { LevelDial } from "../components/LevelDial";
import { SplitWords } from "../components/SplitHeading";
import { Icon, SwagArt } from "../components/SvgSymbols";
import { UserAvatar } from "../components/UserAvatar";
import { TechIcon } from "../components/TechIcon";

interface DashboardViewProps {
  active: boolean;
  xp: number;
  user?: AuthUser | null;
  leaderboard?: LeaderboardResponse | null;
  achievements?: AchievementsResponse | null;
  events?: EventsResponse | null;
  certificates?: CertificateItem[];
  onNavigate: (route: UserRoute) => void;
  onToast: (msg: string) => void;
}

const PERIOD_LABELS: Record<"month" | "year" | "all", string> = {
  month: "This Month",
  year: "This Year",
  all: "All Time",
};

export function DashboardView({
  active,
  xp,
  user,
  leaderboard,
  achievements,
  events,
  certificates = [],
  onNavigate,
}: DashboardViewProps) {
  const [swagDot, setSwagDot] = useState(0);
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
  const realXp = user?.totalXp ?? xp ?? 0;
  const levelInfo = resolveLevelProgress(realXp);
  const earnedBadgesCount =
    achievements?.earnedBadgesCount ?? user?.badgesCount ?? 0;
  const eventsAttendedCount =
    achievements?.eventsAttendedCount ?? user?.eventsAttendedCount ?? 0;
  const certificatesCount = achievements?.certificatesCount ?? 0;

  const [nowMs] = useState(() => Date.now());
  const upcomingEvent =
    [...(events?.events ?? [])]
      .filter((e) => {
        if (e.status.toUpperCase() !== "UPCOMING") return false;
        const ts = Date.parse(e.eventDate);
        return Number.isNaN(ts) || ts >= nowMs;
      })
      .sort((a, b) => {
        const ta = a.createdAt ? Date.parse(a.createdAt) : 0;
        const tb = b.createdAt ? Date.parse(b.createdAt) : 0;
        return tb - ta;
      })[0] ?? null;
  const upcomingDate = upcomingEvent ? new Date(upcomingEvent.eventDate) : null;
  const validUpcomingDate =
    upcomingDate && !Number.isNaN(upcomingDate.getTime()) ? upcomingDate : null;

  const topBoard = leaderboard?.entries.slice(0, 5) ?? [];
  const maxBoardXp = Math.max(1, ...topBoard.map((e) => e.xp));

  const earnedBadges =
    achievements?.badges.filter((b) => b.earned).slice(0, 4) ?? [];
  const swagItem = SWAG[swagDot] || SWAG[0];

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
                <div className="h">{user?.email || ""}</div>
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
            <LevelDial xp={realXp} />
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
              <b className="num" data-xp>
                {nf(realXp)}
              </b>
              <span className="pill">Lv. {levelInfo.level}</span>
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
              <b className="num">{nf(earnedBadgesCount)}</b>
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
              <b className="num">{nf(eventsAttendedCount)}</b>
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
              <b className="num">{nf(certificatesCount)}</b>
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
              {validUpcomingDate ? (
                <>
                  <b className="num">{validUpcomingDate.getDate()}</b>
                  <span>
                    {validUpcomingDate
                      .toLocaleString("en-US", { month: "short" })
                      .toUpperCase()}{" "}
                    · {validUpcomingDate.getFullYear()}
                  </span>
                </>
              ) : (
                <>
                  <b className="num">—</b>
                  <span>UPCOMING</span>
                </>
              )}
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
            {upcomingEvent ? (
              <>
                <h4>{upcomingEvent.title}</h4>
                <div className="sub">
                  {upcomingEvent.category} · +{upcomingEvent.xpReward} XP
                </div>
                <div className="meta">
                  {validUpcomingDate && (
                    <div>
                      <Icon name="cal" />
                      {validUpcomingDate.toLocaleDateString("en-US", {
                        day: "numeric",
                        month: "short",
                        year: "numeric",
                      })}
                    </div>
                  )}
                  {upcomingEvent.location && (
                    <div>
                      <Icon name="pin" />
                      {upcomingEvent.location}
                    </div>
                  )}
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
                  {upcomingEvent.registered ? "View Registration" : "Register Now"}{" "}
                  <Icon name="arrow" />
                </a>
              </>
            ) : (
              <div className="empty" style={{ padding: "18px 0" }}>
                No upcoming events scheduled yet.
              </div>
            )}
          </div>
        </Card>

        <Card className="c4 r6" dataK="lb">
          <div className="head">
            <h3>Leaderboard</h3>
            <span
              className="select"
              data-go="leaderboard"
              onClick={() => onNavigate("leaderboard")}
            >
              {PERIOD_LABELS[leaderboard?.period ?? "month"]}{" "}
              <Icon name="down" />
            </span>
          </div>
          <div className="lb-h mono">
            <span>#</span>
            <span>Member</span>
            <span>XP</span>
          </div>
          {topBoard.length ? (
            topBoard.map((entry) => {
              const h = hue(entry.fullName);
              const rkClass =
                entry.rank === 1
                  ? "g"
                  : entry.rank === 2
                    ? "s"
                    : entry.rank === 3
                      ? "b"
                      : "";
              const pct =
                entry.xp > 0
                  ? Math.max(8, Math.round((entry.xp / maxBoardXp) * 100))
                  : 0;
              return (
                <div
                  key={entry.userId}
                  className={`lb-r${entry.isCurrentUser ? " you" : ""}`}
                  data-go="leaderboard"
                  onClick={() => onNavigate("leaderboard")}
                >
                  <span className={`rk ${rkClass}`}>
                    {String(entry.rank).padStart(2, "0")}
                  </span>
                  <div className="who">
                    <span
                      className="av"
                      style={
                        entry.isCurrentUser
                          ? { background: "var(--text)", color: "var(--bg)" }
                          : { background: `var(--${h}-bg)`, color: `var(--${h})` }
                      }
                    >
                      {entry.fullName.charAt(0).toUpperCase()}
                    </span>
                    <span className="nm">
                      {entry.isCurrentUser ? `${entry.fullName} (You)` : entry.fullName}
                    </span>
                    <span className="bar">
                      <i style={{ width: `${pct}%` }} />
                    </span>
                  </div>
                  <span className="xp num">
                    <span>{nf(entry.xp)}</span> XP
                  </span>
                </div>
              );
            })
          ) : (
            <div className="empty">No participants ranked yet.</div>
          )}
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
          <div className="bd-list">
            {earnedBadges.length ? (
              earnedBadges.map((b) => (
                <div
                  key={b.id}
                  className="bd"
                  data-go="achievements"
                  onClick={() => onNavigate("achievements")}
                >
                  <span className={`tile t-${b.color || "blue"}`}>
                    <Icon name={b.icon || "star"} />
                  </span>
                  {b.name}
                  <Icon name="chev-r" className="chev" />
                </div>
              ))
            ) : (
              <div className="empty">
                No badges earned yet. Join events &amp; milestones to unlock custom badges!
              </div>
            )}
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
          {certificates.length > 0 ? (
            <div style={{ display: "flex", flexDirection: "column", gap: "10px", marginTop: "4px" }}>
              {certificates.slice(0, 3).map((cert) => (
                <button
                  key={cert.id}
                  type="button"
                  onClick={() => onNavigate("certificates")}
                  style={{
                    display: "flex",
                    alignItems: "center",
                    justifyContent: "space-between",
                    gap: "12px",
                    width: "100%",
                    padding: "10px 12px",
                    borderRadius: "10px",
                    border: "1px solid var(--line, rgba(255,255,255,0.08))",
                    background: "rgba(255,255,255,0.025)",
                    color: "inherit",
                    textAlign: "left",
                    cursor: "pointer",
                  }}
                >
                  <div style={{ minWidth: 0 }}>
                    <div
                      style={{
                        fontSize: "13px",
                        fontWeight: 600,
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {cert.eventTitle}
                    </div>
                    <div
                      style={{
                        fontSize: "11px",
                        opacity: 0.65,
                        marginTop: "2px",
                        whiteSpace: "nowrap",
                        overflow: "hidden",
                        textOverflow: "ellipsis",
                      }}
                    >
                      {cert.eventCategory || cert.certificateType || "Verified Certificate"}
                      {cert.eventDate ? ` · ${cert.eventDate}` : ""}
                    </div>
                  </div>
                  <Icon name="chev-r" />
                </button>
              ))}
            </div>
          ) : (
            <div className="empty" style={{ padding: "32px 12px" }}>
              No certificates issued yet. Attend verified events to earn official certificates.
            </div>
          )}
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
              <div className="r">
                {user?.headline?.trim() || "GDG on Campus NSEC Participant"}
              </div>
            </div>
          </div>
          <p className="about">
            {user?.bio?.trim() ||
              "Add a short bio and connect your GitHub profile to earn XP."}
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
                {formatGithubStat(
                  Boolean(user?.githubConnected),
                  user?.githubContributions
                )}
              </b>
            </div>
          </div>
          {user?.techStack?.trim() && (
            <div className="tags ts-profile-tags">
              {user.techStack
                .split(",")
                .map((t) => t.trim())
                .filter(Boolean)
                .slice(0, 5)
                .map((t) => (
                  <span key={t} className="ts-profile-tag ts-pill-btn">
                    <TechIcon name={t} size={13} />
                    <span className="ts-tag-label">{t}</span>
                  </span>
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
              <SwagArt id={swagItem.id} />
            </div>
            <h4>{swagItem.n}</h4>
            <div className="xp">
              <b className="num">{nf(swagItem.p)}</b>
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

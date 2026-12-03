"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import "@/admin/admin.css";
import { Card } from "@/admin/components/Card";
import { MenuPopover } from "@/admin/components/MenuPopover";
import { SlidingTabs } from "@/admin/components/SlidingTabs";
import { SplitWords } from "@/admin/components/SplitHeading";
import { Icon, SvgSymbols } from "@/admin/components/SvgSymbols";
import { ToastContainer } from "@/admin/components/ToastContainer";
import { Topbar } from "@/admin/components/Topbar";
import type { Activity, MenuState, ToastItem } from "@/admin/types";
import { hue, nf, uid } from "@/admin/utils";
import {
  fetchCurrentUser,
  fetchEvents,
  fetchLeaderboard,
  logoutUser,
  type AuthUser,
  type EventsResponse,
  type LeaderboardResponse,
} from "@/lib/auth";

type CoreRoute = "overview" | "events" | "leaderboard" | "profile";

const CORE_ROUTES: Record<CoreRoute, string> = {
  overview: "Overview",
  events: "Events",
  leaderboard: "Leaderboard",
  profile: "Core Team Profile",
};

const CORE_NAV: Array<[string, Array<[CoreRoute, string, string]>]> = [
  [
    "Core Workspace",
    [
      ["overview", "Overview", "home"],
      ["events", "Chapter Events", "cal"],
      ["leaderboard", "Leaderboard", "chart"],
    ],
  ],
  ["Account", [["profile", "Core Team Profile", "user"]]],
];

function routeFromHash(): CoreRoute {
  if (typeof window === "undefined") return "overview";
  const h = (window.location.hash || "").replace(/^#\/?/, "") as CoreRoute;
  return CORE_ROUTES[h] ? h : "overview";
}

export default function CoreTeamDashboard() {
  const [user, setUser] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);
  const [theme, setTheme] = useState<"light" | "dark">("light");
  const [cur, setCur] = useState<CoreRoute>("overview");
  const [compact, setCompact] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [eventsData, setEventsData] = useState<EventsResponse | null>(null);
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardResponse | null>(null);
  const [evTab, setEvTab] = useState("all");
  const [lbTab, setLbTab] = useState<"month" | "year" | "all">("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [actsRead, setActsRead] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const sheenRef = useRef<HTMLElement>(null);
  const mainRef = useRef<HTMLElement>(null);
  const firstIndRef = useRef(true);
  const router = useRouter();

  const isAnim = () =>
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const toast = useCallback((msg: string) => {
    const id = uid();
    setToasts((prev) => [...prev, { id, msg }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2800);
  }, []);

  const applyCollapsed = useCallback((isCollapsed: boolean, animate = false) => {
    const root = document.documentElement;
    root.classList.toggle("sb-collapsed", isCollapsed);
    if (animate && isAnim()) {
      gsap.to(".sidebar", {
        width: isCollapsed ? 78 : 252,
        duration: 0.4,
        ease: "power3.out",
        clearProps: "width",
      });
    }
  }, []);

  // Hydrate theme + initial route
  useLayoutEffect(() => {
    const root = document.documentElement;
    let resolvedTheme: "light" | "dark" = "light";
    try {
      let t = localStorage.getItem("gdg-theme") as "light" | "dark" | null;
      if (!t) {
        t = window.matchMedia("(prefers-color-scheme: dark)").matches ? "dark" : "light";
      }
      resolvedTheme = t;
      root.setAttribute("data-theme", t);
    } catch {
      root.setAttribute("data-theme", "light");
    }

    const initialRoute = routeFromHash();
    queueMicrotask(() => {
      setTheme(resolvedTheme);
      setCur(initialRoute);
      document.title = `${CORE_ROUTES[initialRoute]} · GDG Core Team`;
    });

    return () => {
      root.classList.remove("pre", "sb-collapsed", "fade");
    };
  }, []);

  // Auth & verification gate check
  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .then((u) => {
        if (cancelled) return;
        if (!u) {
          router.replace("/login?role=core-team");
          return;
        }
        if (u.role === "PARTICIPANT") {
          router.replace("/user");
          return;
        }
        if (u.role === "ADMIN") {
          router.replace("/admin");
          return;
        }
        setUser(u);
        setLoading(false);
      })
      .catch(() => {
        if (!cancelled) setLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  // Auto-poll approval status while pending
  useEffect(() => {
    if (!user || user.coreTeamStatus !== "PENDING") return;
    const interval = window.setInterval(() => {
      fetchCurrentUser()
        .then((fresh) => {
          if (fresh && fresh.coreTeamStatus !== user.coreTeamStatus) {
            setUser(fresh);
          }
        })
        .catch(() => {});
    }, 4000);
    return () => window.clearInterval(interval);
  }, [user]);

  // Fetch real events & leaderboard when verified
  useEffect(() => {
    if (!user || user.coreTeamStatus !== "APPROVED") return;
    let cancelled = false;
    fetchEvents()
      .then((res) => {
        if (!cancelled) setEventsData(res);
      })
      .catch(() => {});
    fetchLeaderboard(lbTab)
      .then((res) => {
        if (!cancelled) setLeaderboardData(res);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, lbTab]);

  // Sidebar indicator placement
  const placeIndicator = useCallback((animate: boolean) => {
    const nav = navRef.current;
    const ind = indRef.current;
    if (!nav || !ind) return;
    const activeLink = nav.querySelector("a.active") as HTMLAnchorElement | null;
    if (!activeLink) return;
    const y = activeLink.offsetTop;
    if (animate && isAnim()) {
      gsap.to(ind, { y, duration: 0.6, ease: "power3.out" });
      if (sheenRef.current) {
        gsap.fromTo(
          sheenRef.current,
          { x: 0 },
          { x: 420, duration: 1.1, delay: 0.12, ease: "power2.inOut" }
        );
      }
    } else {
      gsap.set(ind, { y });
    }
  }, []);

  useLayoutEffect(() => {
    if (user?.coreTeamStatus === "APPROVED") {
      placeIndicator(!firstIndRef.current);
      firstIndRef.current = false;
    }
  }, [cur, user?.coreTeamStatus, placeIndicator]);

  // Entrance animations following design.md §9 (fromTo + explicit clearProps + safety net)
  useEffect(() => {
    if (!user || user.coreTeamStatus !== "APPROVED") return;
    const scope = mainRef.current?.querySelector(`.view[data-view="${cur}"]`);
    if (!scope || !isAnim()) return;

    const headEls = scope.querySelectorAll(".page-head .w > span, .page-head p, .ph-actions > *");
    const cards = scope.querySelectorAll(".card");

    const ctx = gsap.context(() => {
      if (headEls.length) {
        gsap.fromTo(
          headEls,
          { y: 16, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.7,
            stagger: 0.04,
            ease: "expo.out",
            clearProps: "opacity,transform",
          }
        );
      }
      if (cards.length) {
        gsap.fromTo(
          cards,
          { y: 24, opacity: 0 },
          {
            y: 0,
            opacity: 1,
            duration: 0.85,
            stagger: 0.06,
            ease: "expo.out",
            clearProps: "opacity,transform",
          }
        );
      }
    }, scope);

    // Safety net: ensure visibility even if interrupted
    const safetyTimer = window.setTimeout(() => {
      scope.querySelectorAll<HTMLElement>(".card, .page-head *").forEach((el) => {
        el.style.opacity = "";
        el.style.transform = "";
      });
    }, 1200);

    return () => {
      window.clearTimeout(safetyTimer);
      ctx.revert();
    };
  }, [cur, user]);

  // Global keyboard shortcuts (Ctrl+K search, Esc closes overlays)
  useEffect(() => {
    const onHash = () => {
      const next = routeFromHash();
      setCur(next);
      document.title = `${CORE_ROUTES[next]} · GDG Core Team`;
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        setDrawerOpen(false);
        setMenu(null);
      }
    };
    window.addEventListener("hashchange", onHash);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("hashchange", onHash);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, []);

  const go = useCallback(
    (route: CoreRoute) => {
      if (route === cur) return;
      setDrawerOpen(false);
      setMenu(null);
      setSearchQuery("");
      if (window.location.hash !== `#/${route}`) {
        window.history.pushState(null, "", `#/${route}`);
      }
      setCur(route);
      window.scrollTo(0, 0);
      document.title = `${CORE_ROUTES[route]} · GDG Core Team`;
    },
    [cur]
  );

  // Design §7: circular View Transitions theme reveal (750ms) with fade fallback
  const handleThemeChange = (nextTheme: "light" | "dark", btn: HTMLButtonElement) => {
    if (nextTheme === theme) return;
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const root = document.documentElement;
    const apply = (t: "light" | "dark") => {
      root.setAttribute("data-theme", t);
      try {
        localStorage.setItem("gdg-theme", t);
      } catch {}
      setTheme(t);
    };
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (docWithVT.startViewTransition && isAnim()) {
      const radius = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const vt = docWithVT.startViewTransition(() => apply(nextTheme));
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          {
            duration: 750,
            easing: "cubic-bezier(.65,0,.35,1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
    } else {
      root.classList.add("fade");
      apply(nextTheme);
      setTimeout(() => root.classList.remove("fade"), 450);
    }
  };

  const handleLogout = async () => {
    try {
      await logoutUser();
    } catch {}
    router.push("/login?role=core-team");
  };

  if (loading) {
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          background: "var(--bg)",
          color: "var(--text)",
        }}
      >
        <p style={{ fontSize: 14, color: "var(--muted)" }}>Loading Core Team Console…</p>
      </div>
    );
  }

  if (!user) return null;

  // Unverified or Rejected Core Team Member Gate
  if (user.coreTeamStatus !== "APPROVED") {
    const isRejected = user.coreTeamStatus === "REJECTED";
    return (
      <div
        style={{
          minHeight: "100vh",
          display: "grid",
          placeItems: "center",
          padding: 24,
          background: "var(--bg)",
          color: "var(--text)",
          position: "relative",
        }}
      >
        <button
          type="button"
          className="btn ghost sm"
          onClick={handleLogout}
          style={{ position: "absolute", top: 24, right: 24 }}
        >
          Log out
        </button>

        <div
          className="card"
          style={{
            maxWidth: 460,
            width: "100%",
            padding: "36px 28px",
            textAlign: "center",
          }}
        >
          <p
            style={{
              margin: 0,
              fontSize: 19,
              fontWeight: 600,
              letterSpacing: "-0.02em",
              color: isRejected ? "var(--red)" : "var(--text)",
            }}
          >
            {isRejected
              ? "Your Core Team request was rejected by Admin."
              : "You are not verified yet. Please wait."}
          </p>
        </div>
      </div>
    );
  }

  const firstName = user.fullName.trim().split(/\s+/)[0] || "Lead";
  const domainName = user.coreTeamDomain || "Core Team";
  const hour = new Date().getHours();
  const greetWord = hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";

  const allEvents = eventsData?.events ?? [];
  const filteredEvents = allEvents.filter((ev) => {
    const st = ev.status.toUpperCase();
    const cat = (ev.category || "").toLowerCase();
    const matchesTab =
      evTab === "all" ||
      (evTab === "up" && st === "UPCOMING") ||
      (evTab === "past" && st !== "UPCOMING") ||
      cat.includes(evTab);
    const q = searchQuery.trim().toLowerCase();
    const matchesQ = !q || `${ev.title} ${ev.category} ${ev.location || ""}`.toLowerCase().includes(q);
    return matchesTab && matchesQ;
  });

  const lbEntries = leaderboardData?.entries ?? [];
  const filteredLeaderboard = lbEntries.filter((entry) => {
    const q = searchQuery.trim().toLowerCase();
    return !q || `${entry.fullName} ${entry.department || ""} ${entry.levelName}`.toLowerCase().includes(q);
  });

  const coreActs: Activity[] = [
    {
      id: "verified",
      ic: "check",
      c: "green",
      t: `Verified as Core Team Lead (${domainName})`,
      ago: "Active",
      un: !actsRead,
    },
    ...(allEvents[0]
      ? [
          {
            id: `ev-${allEvents[0].id}`,
            ic: "cal",
            c: "blue",
            t: `Next event: ${allEvents[0].title}`,
            ago: new Date(allEvents[0].eventDate).toLocaleDateString("en-US", {
              month: "short",
              day: "numeric",
            }),
            un: false,
          },
        ]
      : []),
  ];

  return (
    <>
      <SvgSymbols />
      <div
        className={`scrim${drawerOpen ? " on" : ""}`}
        id="scrim"
        onClick={() => setDrawerOpen(false)}
      />
      <ToastContainer toasts={toasts} />

      <div className="app">
        {/* Sidebar matching design.md §7 */}
        <aside className={`sidebar${drawerOpen ? " open" : ""}`} id="sidebar" aria-label="Core Team navigation">
          <div className="brand">
            <svg width="40" height="24" viewBox="0 0 100 60">
              <path className="gp" d="M30 6L8 30" stroke="#ea4335" />
              <path className="gp" d="M8 30l22 24" stroke="#4285f4" />
              <path className="gp" d="M70 6l22 24" stroke="#34a853" />
              <path className="gp" d="M92 30L70 54" stroke="#fbbc04" />
            </svg>
            <div>
              <div className="t">
                GDG <em>CORE</em>
              </div>
              <div className="s">on Campus NSEC</div>
            </div>
            <button
              type="button"
              className="collapse"
              id="collapseBtn"
              aria-label="Collapse sidebar"
              onClick={() => {
                const next = !compact;
                setCompact(next);
                applyCollapsed(next, true);
              }}
            >
              <Icon name="chev-l" />
            </button>
          </div>

          <div className="side-scroll">
            <div className="welcome">
              <h2>
                Welcome Back,
                <br />
                {firstName}
              </h2>
              <p>{domainName} · Verified</p>
            </div>
            <nav className="nav" id="nav" ref={navRef}>
              <span className="ind" id="ind" ref={indRef}>
                <i className="sheen" ref={sheenRef} />
              </span>
              {CORE_NAV.map(([sectionLabel, items]) => (
                <React.Fragment key={sectionLabel}>
                  <div className="nav-label mono">{sectionLabel}</div>
                  {items.map(([route, label, icon]) => {
                    const isActive = cur === route;
                    const badgeCount =
                      route === "events" ? eventsData?.upcomingCount ?? 0 : 0;
                    return (
                      <a
                        key={route}
                        href={`#/${route}`}
                        data-route={route}
                        title={label}
                        className={isActive ? "active" : undefined}
                        onClick={(e) => {
                          e.preventDefault();
                          go(route);
                        }}
                      >
                        <Icon name={icon} />
                        <span className="lb">{label}</span>
                        {badgeCount > 0 ? <span className="nb">{badgeCount}</span> : null}
                      </a>
                    );
                  })}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="side-foot">
            <button type="button" className="logout" onClick={handleLogout}>
              <Icon name="logout" />
              <span className="lb">Log out</span>
            </button>
            <div className="tag-card">
              <p>
                Build.
                <br />
                Learn.
                <br />
                <b>Grow.</b>
              </p>
              <div className="gbar">
                <i style={{ background: "#4285f4" }} />
                <i style={{ background: "#ea4335" }} />
                <i style={{ background: "#fbbc04" }} />
                <i style={{ background: "#34a853" }} />
              </div>
            </div>
            <div className="me-row" onClick={() => go("profile")}>
              <span className="av">{user.fullName.charAt(0).toUpperCase()}</span>
              <div>
                <b>{user.fullName}</b>
                <span>{domainName}</span>
              </div>
            </div>
          </div>
        </aside>

        {/* Main Content */}
        <main className="main" ref={mainRef}>
          <Topbar
            theme={theme}
            unread={!actsRead}
            searchQuery={searchQuery}
            searchInputRef={searchInputRef}
            onSearchChange={(q) => setSearchQuery(q)}
            onSearchEnter={() => {
              if (cur === "overview") go("events");
            }}
            onOpenDrawer={() => setDrawerOpen(true)}
            onThemeChange={handleThemeChange}
            onBellClick={(anchor) => {
              if (menu && menu.anchor === anchor) {
                setMenu(null);
                return;
              }
              const r = anchor.getBoundingClientRect();
              setMenu({
                anchor,
                left: r.right - 340,
                top: r.bottom + 8,
                origin: "top right",
                cls: "panel",
                content: {
                  kind: "panel",
                  unread: !actsRead,
                  acts: coreActs,
                  onMarkRead: () => {
                    setActsRead(true);
                    toast("Notifications marked read");
                  },
                },
              });
            }}
            onAvatarClick={(anchor) => {
              if (menu && menu.anchor === anchor) {
                setMenu(null);
                return;
              }
              const r = anchor.getBoundingClientRect();
              setMenu({
                anchor,
                left: r.right - 200,
                top: r.bottom + 8,
                origin: "top right",
                content: {
                  kind: "list",
                  items: [
                    { l: "Core Team Profile", ic: "user", fn: () => go("profile") },
                    { l: "Chapter Events", ic: "cal", fn: () => go("events") },
                    { l: "Sign out", ic: "logout", hr: true, danger: true, fn: () => void handleLogout() },
                  ],
                },
              });
            }}
          />

          {/* OVERVIEW VIEW */}
          <section className={`view${cur === "overview" ? " on" : ""}`} data-view="overview">
            <div className="page-head">
              <div>
                <h1 id="greet">
                  <SplitWords text={`Good ${greetWord},`} />{" "}
                  <b>
                    <SplitWords text={`${firstName}!`} />
                  </b>{" "}
                  <span className="wave">👋</span>
                </h1>
                <p>
                  {domainName} · Verified Core Team Workspace for GDG on Campus NSEC
                </p>
              </div>
              <div className="ph-actions">
                <button
                  type="button"
                  className="btn ghost"
                  onClick={() => go("leaderboard")}
                >
                  <Icon name="chart" />
                  Leaderboard
                </button>
                <button type="button" className="btn" onClick={() => go("events")}>
                  <Icon name="cal" />
                  View Events
                </button>
              </div>
            </div>

            <div className="grid">
              <Card className="stat c3 s4" dataK="stat">
                <span className="tile t-blue pop">
                  <Icon name="team" />
                </span>
                <div className="v">
                  <b className="num" style={{ fontSize: 20, letterSpacing: "-0.02em" }}>
                    {domainName}
                  </b>
                  <span className="lbl">Assigned Domain</span>
                </div>
                <span className="pill">Verified</span>
              </Card>

              <Card className="stat c3 s4" dataK="stat">
                <span className="tile t-ind pop">
                  <Icon name="users" />
                </span>
                <div className="v">
                  <b className="num">{nf(leaderboardData?.totalParticipants ?? 0)}</b>
                  <span className="lbl">Active Participants</span>
                </div>
              </Card>

              <Card className="stat c3 s4" dataK="stat">
                <span className="tile t-green pop">
                  <Icon name="cal" />
                </span>
                <div className="v">
                  <b className="num">{nf(eventsData?.upcomingCount ?? 0)}</b>
                  <span className="lbl">Upcoming Events</span>
                </div>
              </Card>

              <Card className="stat c3 s4" dataK="stat">
                <span className="tile t-yellow pop">
                  <Icon name="trophy" />
                </span>
                <div className="v">
                  <b className="num">{nf(allEvents.length)}</b>
                  <span className="lbl">Total Events</span>
                </div>
              </Card>

              <Card className="c7" dataK="generic">
                <div className="head">
                  <h3>Upcoming Chapter Events</h3>
                  <button
                    type="button"
                    className="link"
                    style={{ background: "none", border: 0, cursor: "pointer" }}
                    onClick={() => go("events")}
                  >
                    View All <Icon name="chev-r" />
                  </button>
                </div>
                {allEvents.length ? (
                  <div className="tbl-wrap">
                    <div className="tbl" style={{ "--cols": "2fr 1.1fr 1.2fr .9fr" } as React.CSSProperties}>
                      <div className="th mono">
                        <span>Event</span>
                        <span>Category</span>
                        <span>Date</span>
                        <span>XP</span>
                      </div>
                      {allEvents.slice(0, 5).map((ev) => (
                        <div key={ev.id} className="tr row-i">
                          <span className="cell-n">
                            <span className="n">{ev.title}</span>
                          </span>
                          <span>
                            <span className="st Upcoming">{ev.category}</span>
                          </span>
                          <span className="cell-m">
                            {new Date(ev.eventDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                          <span className="mono" style={{ color: "var(--accent)", fontWeight: 600 }}>
                            +{ev.xpReward} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="empty">No community events scheduled yet.</div>
                )}
              </Card>

              <Card className="c5" dataK="generic">
                <div className="head">
                  <h3>Top Campus Builders</h3>
                  <button
                    type="button"
                    className="link"
                    style={{ background: "none", border: 0, cursor: "pointer" }}
                    onClick={() => go("leaderboard")}
                  >
                    Full Board <Icon name="chev-r" />
                  </button>
                </div>
                {lbEntries.length ? (
                  <div style={{ display: "grid", gap: 8 }}>
                    {lbEntries.slice(0, 5).map((m) => {
                      const h = hue(m.fullName);
                      return (
                        <div
                          key={m.userId}
                          className="tr row-i"
                          style={{
                            display: "flex",
                            justifyContent: "space-between",
                            alignItems: "center",
                            padding: "10px 12px",
                            borderRadius: 12,
                            border: "1px solid var(--line)",
                          }}
                        >
                          <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                            <span className="mono" style={{ width: 22, color: "var(--muted)" }}>
                              #{m.rank}
                            </span>
                            <span
                              className="av sm"
                              style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}
                            >
                              {m.fullName.charAt(0).toUpperCase()}
                            </span>
                            <div>
                              <div style={{ fontWeight: 600, fontSize: 13.5 }}>{m.fullName}</div>
                              <div className="mono" style={{ fontSize: 11, color: "var(--muted)" }}>
                                Lv.{m.level} · {m.levelName}
                              </div>
                            </div>
                          </div>
                          <span className="mono" style={{ fontWeight: 600, color: "var(--accent)" }}>
                            {nf(m.totalXp)} XP
                          </span>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="empty">No active participants ranked yet.</div>
                )}
              </Card>

              <Card className="c12 promo" dataK="generic">
                <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", gap: 20, flexWrap: "wrap" }}>
                  <div>
                    <div
                      style={{
                        display: "inline-flex",
                        alignItems: "center",
                        gap: 8,
                        padding: "5px 12px",
                        borderRadius: 999,
                        border: "1px solid var(--line-2)",
                        background: "var(--surface)",
                        marginBottom: 10,
                      }}
                    >
                      <span style={{ display: "inline-flex", gap: 3 }}>
                        <i style={{ width: 7, height: 7, borderRadius: "50%", background: "#4285f4" }} />
                        <i style={{ width: 7, height: 7, borderRadius: "50%", background: "#ea4335" }} />
                        <i style={{ width: 7, height: 7, borderRadius: "50%", background: "#fbbc04" }} />
                        <i style={{ width: 7, height: 7, borderRadius: "50%", background: "#34a853" }} />
                      </span>
                      <span className="mono">{domainName} Track</span>
                    </div>
                    <h2 style={{ margin: "0 0 6px", fontSize: 24, fontWeight: 600, letterSpacing: "-0.03em" }}>
                      Stronger Together
                    </h2>
                    <p style={{ margin: 0, color: "var(--text-2)", fontSize: 13.5 }}>
                      Lead sessions, guide NSEC builders, and coordinate upcoming GDG workshops with your chapter leads.
                    </p>
                  </div>
                  <button type="button" className="btn" onClick={() => go("profile")}>
                    View Core Profile <Icon name="arrow" />
                  </button>
                </div>
              </Card>
            </div>
          </section>

          {/* EVENTS VIEW */}
          <section className={`view${cur === "events" ? " on" : ""}`} data-view="events">
            <div className="page-head sm">
              <div>
                <h1>
                  <SplitWords text="Chapter Events" />
                </h1>
                <p>Live schedule and XP rewards across GDG on Campus NSEC.</p>
              </div>
              <div className="ph-actions">
                <SlidingTabs
                  name="coreEvents"
                  active={evTab}
                  onChange={setEvTab}
                  tabs={[
                    { value: "all", label: "All" },
                    { value: "up", label: "Upcoming" },
                    { value: "past", label: "Past" },
                    { value: "workshop", label: "Workshops" },
                  ]}
                />
              </div>
            </div>

            <div className="grid">
              <Card className="c12" dataK="generic">
                {filteredEvents.length ? (
                  <div className="tbl-wrap">
                    <div className="tbl" style={{ "--cols": "2fr 1.2fr 1.4fr 1fr 1fr" } as React.CSSProperties}>
                      <div className="th mono">
                        <span>Title</span>
                        <span>Category</span>
                        <span>Location</span>
                        <span>Date</span>
                        <span>XP Reward</span>
                      </div>
                      {filteredEvents.map((ev) => (
                        <div key={ev.id} className="tr row-i">
                          <span className="cell-n">
                            <span className="n">{ev.title}</span>
                          </span>
                          <span>
                            <span className={`st ${ev.status.toUpperCase() === "UPCOMING" ? "Upcoming" : "Past"}`}>
                              {ev.category}
                            </span>
                          </span>
                          <span className="cell-m">{ev.location || "NSEC Campus"}</span>
                          <span className="cell-m">
                            {new Date(ev.eventDate).toLocaleDateString("en-US", {
                              month: "short",
                              day: "numeric",
                              year: "numeric",
                            })}
                          </span>
                          <span className="mono" style={{ color: "var(--accent)", fontWeight: 600 }}>
                            +{ev.xpReward} XP
                          </span>
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className="empty">No events found matching this filter.</div>
                )}
              </Card>
            </div>
          </section>

          {/* LEADERBOARD VIEW */}
          <section className={`view${cur === "leaderboard" ? " on" : ""}`} data-view="leaderboard">
            <div className="page-head sm">
              <div>
                <h1>
                  <SplitWords text="Campus Leaderboard" />
                </h1>
                <p>Live participant XP rankings across all 7 levels.</p>
              </div>
              <div className="ph-actions">
                <SlidingTabs
                  name="coreLb"
                  active={lbTab}
                  onChange={(v) => setLbTab(v as "month" | "year" | "all")}
                  tabs={[
                    { value: "month", label: "This Month" },
                    { value: "year", label: "This Year" },
                    { value: "all", label: "All Time" },
                  ]}
                />
              </div>
            </div>

            <div className="grid">
              <Card className="c12" dataK="generic">
                {filteredLeaderboard.length ? (
                  <div className="tbl-wrap">
                    <div className="tbl" style={{ "--cols": "64px 2fr 1.4fr 1.4fr 1fr" } as React.CSSProperties}>
                      <div className="th mono">
                        <span>#</span>
                        <span>Participant</span>
                        <span>Dept · Year</span>
                        <span>Level</span>
                        <span>XP</span>
                      </div>
                      {filteredLeaderboard.map((entry) => {
                        const h = hue(entry.fullName);
                        return (
                          <div key={entry.userId} className="tr row-i">
                            <span className="mono" style={{ color: "var(--muted)" }}>
                              #{entry.rank}
                            </span>
                            <span className="cell-n">
                              <span
                                className="av sm"
                                style={{ background: `var(--${h}-bg)`, color: `var(--${h})` }}
                              >
                                {entry.fullName.charAt(0).toUpperCase()}
                              </span>
                              <span className="n">{entry.fullName}</span>
                            </span>
                            <span className="cell-m">
                              {[entry.department, entry.collegeYear].filter(Boolean).join(" · ") || "—"}
                            </span>
                            <span>
                              <span className="st Upcoming">
                                Lv.{entry.level} · {entry.levelName}
                              </span>
                            </span>
                            <span className="mono" style={{ fontWeight: 600, color: "var(--accent)" }}>
                              {nf(entry.xp)} XP
                            </span>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  <div className="empty">No participants ranked yet.</div>
                )}
              </Card>
            </div>
          </section>

          {/* PROFILE VIEW */}
          <section className={`view${cur === "profile" ? " on" : ""}`} data-view="profile">
            <div className="page-head sm">
              <div>
                <h1>
                  <SplitWords text="Core Team Profile" />
                </h1>
                <p>Your verified chapter lead identity and domain assignment.</p>
              </div>
            </div>

            <div className="grid">
              <Card className="c8" dataK="generic">
                <div className="head">
                  <h3>Member Details</h3>
                  <span className="st approved">Verified by Admin</span>
                </div>
                <div style={{ display: "grid", gap: 12 }}>
                  <div className="tr" style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)" }}>
                    <span className="mono" style={{ color: "var(--muted)" }}>Full Name</span>
                    <b>{user.fullName}</b>
                  </div>
                  <div className="tr" style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)" }}>
                    <span className="mono" style={{ color: "var(--muted)" }}>Domain</span>
                    <b>{domainName}</b>
                  </div>
                  <div className="tr" style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)" }}>
                    <span className="mono" style={{ color: "var(--muted)" }}>Email</span>
                    <span>{user.email}</span>
                  </div>
                  <div className="tr" style={{ display: "flex", justifyContent: "space-between", padding: "12px 14px", borderRadius: 12, border: "1px solid var(--line)" }}>
                    <span className="mono" style={{ color: "var(--muted)" }}>Role</span>
                    <span className="st Admin">Core Team</span>
                  </div>
                </div>
              </Card>

              <Card className="c4" dataK="generic">
                <div className="head">
                  <h3>Account Session</h3>
                </div>
                <p style={{ fontSize: 13.5, color: "var(--text-2)", margin: "0 0 18px" }}>
                  Your Core Team account has been verified by the chapter Admin.
                </p>
                <button type="button" className="btn bad block" onClick={handleLogout}>
                  <Icon name="logout" />
                  Sign out
                </button>
              </Card>
            </div>
          </section>
        </main>
      </div>

      <MenuPopover menu={menu} onClose={() => setMenu(null)} />
    </>
  );
}

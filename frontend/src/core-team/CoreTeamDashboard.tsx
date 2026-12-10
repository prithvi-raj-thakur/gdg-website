"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import "./core-team.css";
import { GdgLoader } from "@/components/GdgLoader";
import { CreateEventWizard } from "./components/CreateEventWizard";
import { ModalDialog } from "./components/ModalDialog";
import { Sidebar } from "./components/Sidebar";
import { SvgSymbols } from "./components/SvgSymbols";
import { ToastContainer } from "./components/ToastContainer";
import { Topbar } from "./components/Topbar";
import { BUILDERS, ROUTES } from "./data";
import { EventsSection } from "./sections/EventsSection";
import { BadgesSection } from "./sections/BadgesSection";
import { LeaderboardSection } from "./sections/LeaderboardSection";
import { OverviewSection } from "./sections/OverviewSection";
import { ProfileSection } from "./sections/ProfileSection";
import type {
  BuilderItem,
  CoreEvent,
  CoreModalState,
  CoreRoute,
  CoreToastItem,
} from "./types";
import {
  apiEventToCoreEvent,
  coreEventToPayload,
  eventStatus,
  loadStoredEvents,
  saveStoredEvents,
  sortCoreEvents,
  uid,
} from "./utils";
import {
  createCommunityEvent,
  deleteCommunityEvent,
  fetchCurrentUser,
  fetchDomainInsights,
  fetchEvents,
  fetchLeaderboard,
  logoutUser,
  type AuthUser,
  type DomainInsightsResponse,
} from "@/lib/auth";

function routeFromHash(): CoreRoute {
  if (typeof window === "undefined") return "overview";
  const h = (window.location.hash || "").replace(/^#\/?/, "") as CoreRoute;
  return ROUTES[h] ? h : "overview";
}

export default function CoreTeamDashboard() {
  const router = useRouter();

  const [user, setUser] = useState<AuthUser | null>(null);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [cur, setCur] = useState<CoreRoute>("overview");
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [events, setEvents] = useState<CoreEvent[]>([]);
  const [domainInsights, setDomainInsights] = useState<DomainInsightsResponse | null>(null);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [builders, setBuilders] = useState<BuilderItem[]>(BUILDERS);
  const [searchQuery, setSearchQuery] = useState("");
  const [compact, setCompact] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [toasts, setToasts] = useState<CoreToastItem[]>([]);
  const [modal, setModal] = useState<CoreModalState | null>(null);

  const [wizOpen, setWizOpen] = useState(false);
  const [wizOpenId, setWizOpenId] = useState(0);
  const [wizOrigin, setWizOrigin] = useState<{ x: number; y: number } | null>(null);

  const mainRef = useRef<HTMLElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);
  const curRef = useRef<CoreRoute>("overview");
  const drawerOpenRef = useRef(false);
  const compactRef = useRef(false);
  const wizOpenRef = useRef(false);
  const bootedRef = useRef(false);

  useEffect(() => {
    curRef.current = cur;
    drawerOpenRef.current = drawerOpen;
    compactRef.current = compact;
    wizOpenRef.current = wizOpen;
  }, [cur, drawerOpen, compact, wizOpen]);

  const isAnim = () =>
    typeof window !== "undefined" &&
    !window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  const isMobile = () =>
    typeof window !== "undefined" &&
    window.matchMedia("(max-width: 860px)").matches;

  const toast = useCallback((msg: string) => {
    const id = uid();
    setToasts((prev) => [...prev, { id, msg }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 2600);
  }, []);

  const nudgeSidebarInd = useCallback(() => {
    const nav = document.getElementById("nav");
    const ind = document.getElementById("ind");
    const a = nav?.querySelector<HTMLAnchorElement>("a.active");
    if (a && ind) {
      gsap.set(ind, { y: a.offsetTop });
    }
  }, []);

  const applyCollapsed = useCallback(
    (on: boolean, animate: boolean) => {
      if (isMobile()) return;
      const root = document.documentElement;
      document.body.classList.toggle("sb-collapsed", on);
      root.classList.toggle("sb-collapsed", on);
      const w = on ? "78px" : "252px";
      if (animate && isAnim()) {
        gsap.to(root, {
          "--sbw": w,
          duration: 0.6,
          ease: "power3.inOut",
          onUpdate: nudgeSidebarInd,
          onComplete: nudgeSidebarInd,
        });
      } else {
        root.style.setProperty("--sbw", w);
      }
      const ic = document.querySelector("#collapseBtn .ic");
      if (ic) {
        gsap.to(ic, { rotation: on ? 180 : 0, duration: animate ? 0.6 : 0 });
      }
    },
    [nudgeSidebarInd]
  );

  const openDrawer = useCallback(() => {
    const sidebar = document.getElementById("sidebar");
    const scrim = document.getElementById("scrim");
    if (!sidebar || !scrim) return;
    setDrawerOpen(true);
    scrim.style.pointerEvents = "auto";
    if (isAnim()) {
      gsap.to(sidebar, { xPercent: 0, duration: 0.6, ease: "expo.out" });
      gsap.to(scrim, { opacity: 1, duration: 0.4 });
    } else {
      sidebar.style.transform = "none";
      scrim.style.opacity = "1";
    }
  }, []);

  const closeDrawer = useCallback(() => {
    if (!drawerOpenRef.current) return;
    const sidebar = document.getElementById("sidebar");
    const scrim = document.getElementById("scrim");
    setDrawerOpen(false);
    if (!sidebar || !scrim) return;
    scrim.style.pointerEvents = "none";
    if (isAnim()) {
      gsap.to(sidebar, { xPercent: -104, duration: 0.5, ease: "power3.inOut" });
      gsap.to(scrim, { opacity: 0, duration: 0.4 });
    } else {
      sidebar.style.transform = "translateX(-104%)";
      scrim.style.opacity = "0";
    }
  }, []);

  const syncDrawer = useCallback(() => {
    const root = document.documentElement;
    const sidebar = document.getElementById("sidebar");
    const scrim = document.getElementById("scrim");
    if (!sidebar || !scrim) return;
    if (isMobile()) {
      if (!drawerOpenRef.current) gsap.set(sidebar, { xPercent: -104 });
      root.style.setProperty("--sbw", "0px");
      root.classList.remove("sb-collapsed");
      document.body.classList.remove("sb-collapsed");
    } else {
      gsap.set(sidebar, { clearProps: "transform" });
      if (drawerOpenRef.current) {
        requestAnimationFrame(() => setDrawerOpen(false));
      }
      gsap.set(scrim, { opacity: 0 });
      scrim.style.pointerEvents = "none";
      applyCollapsed(compactRef.current, false);
    }
  }, [applyCollapsed]);

  const bindSpots = useCallback((scope: Element) => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;
    scope.querySelectorAll<HTMLElement>(".card").forEach((c) => {
      const cardWithSpot = c as HTMLElement & { _spot?: boolean };
      if (cardWithSpot._spot) return;
      cardWithSpot._spot = true;
      const sp = document.createElement("span");
      sp.className = "spot";
      c.appendChild(sp);
      const qx = gsap.quickTo(sp, "x", { duration: 0.55, ease: "power3.out" });
      const qy = gsap.quickTo(sp, "y", { duration: 0.55, ease: "power3.out" });
      let r: DOMRect | null = null;
      c.addEventListener("pointerenter", (e) => {
        r = c.getBoundingClientRect();
        gsap.set(sp, { x: e.clientX - r.left, y: e.clientY - r.top });
        gsap.to(sp, { opacity: 1, duration: 0.6, overwrite: "auto" });
      });
      c.addEventListener("pointermove", (e) => {
        if (!r) r = c.getBoundingClientRect();
        qx(e.clientX - r.left);
        qy(e.clientY - r.top);
      });
      c.addEventListener("pointerleave", () => {
        r = null;
        gsap.to(sp, { opacity: 0, duration: 0.8, overwrite: "auto" });
      });
    });
  }, []);

  const playView = useCallback(
    (route: CoreRoute, first: boolean) => {
      const v = mainRef.current?.querySelector<HTMLElement>(`.view[data-view="${route}"]`);
      if (!v) return;
      const cards = v.querySelectorAll<HTMLElement>(".card");
      const head = v.querySelector<HTMLElement>(".page-head");
      cards.forEach((c) => {
        c.style.opacity = "";
      });

      if (!isAnim()) {
        v.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
          el.textContent = el.dataset.count || "0";
        });
        return;
      }

      const tl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: first ? 0.15 : 0 });
      if (head && head.children.length) {
        tl.fromTo(
          head.children,
          { opacity: 0, y: 16 },
          { opacity: 1, y: 0, duration: 1, stagger: 0.08, clearProps: "opacity,transform" },
          0
        );
      }
      const tb = v.querySelector(".tabs");
      if (tb) {
        tl.fromTo(
          tb,
          { opacity: 0, y: 10 },
          { opacity: 1, y: 0, duration: 0.8, clearProps: "opacity,transform" },
          0.2
        );
      }
      if (cards.length) {
        tl.fromTo(
          cards,
          { opacity: 0, y: 28, scale: 0.985 },
          { opacity: 1, y: 0, scale: 1, duration: 1.1, stagger: 0.07, clearProps: "opacity,transform" },
          0.12
        );
      }
      const tiles = v.querySelectorAll(".stat .tile");
      if (tiles.length) {
        tl.from(
          tiles,
          { scale: 0, rotation: -30, duration: 0.9, ease: "back.out(2)", stagger: 0.07 },
          0.3
        );
      }
      const rows = v.querySelectorAll(".brow, .ev-row, .empty > *");
      if (rows.length) {
        tl.from(
          rows,
          { y: 14, opacity: 0, duration: 0.8, stagger: 0.05, clearProps: "transform,opacity" },
          0.35
        );
      }
      const promoItems = v.querySelectorAll(".promo [data-s]");
      if (promoItems.length) {
        tl.from(
          promoItems,
          { y: 16, opacity: 0, duration: 0.9, stagger: 0.08, clearProps: "transform,opacity" },
          0.3
        );
      }
      const promoLg = v.querySelector(".promo .lg");
      if (promoLg) {
        tl.from(
          promoLg,
          {
            scale: 0.6,
            opacity: 0,
            rotation: -12,
            duration: 1.2,
            ease: "back.out(1.6)",
            clearProps: "transform,opacity",
          },
          0.3
        );
      }

      v.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        const to = Number(el.dataset.count) || 0;
        const o = { v: 0 };
        gsap.to(o, {
          v: to,
          duration: 1.2,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = String(Math.round(o.v));
          },
        });
      });

      const w = v.querySelector(".wave");
      if (w) {
        tl.from(w, { scale: 0, rotation: -40, duration: 1, ease: "back.out(2)" }, 0.7).to(
          w,
          {
            keyframes: [{ rotation: 22 }, { rotation: -10 }, { rotation: 16 }, { rotation: 0 }],
            duration: 1.1,
            ease: "power1.inOut",
            transformOrigin: "70% 80%",
          },
          1.5
        );
      }

      bindSpots(v);
    },
    [bindSpots]
  );

  // Hydrate theme, stored events, and initial hash route
  useLayoutEffect(() => {
    const root = document.documentElement;
    root.classList.add("pre");
    let resolvedTheme: "light" | "dark" = "dark";
    try {
      const stored = localStorage.getItem("gdg-theme");
      const t: "light" | "dark" = stored === "light" ? "light" : "dark";
      resolvedTheme = t;
      root.setAttribute("data-theme", t);
    } catch {
      root.setAttribute("data-theme", "dark");
    }

    const initialRoute = routeFromHash();
    curRef.current = initialRoute;
    document.title = `${ROUTES[initialRoute]} · GDG Core`;

    queueMicrotask(() => {
      setTheme(resolvedTheme);
      setCur(initialRoute);
      setHydrated(true);
    });

    return () => {
      root.classList.remove("pre", "sb-collapsed", "fade");
      document.body.classList.remove("sb-collapsed", "lock", "wiz-open");
    };
  }, []);

  // Backend auth & role check + non-blocking offline preview fallback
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
        if (u.coreTeamStatus === "APPROVED") {
          const cached = loadStoredEvents(u.coreTeamDomain || "Web Development");
          if (cached.length) setEvents(cached);
        }
        setUser(u);
        setAuthReady(true);
      })
      .catch(() => {
        // Backend offline or local preview: continue with core-team.html defaults
        if (!cancelled) setAuthReady(true);
      });

    return () => {
      cancelled = true;
    };
  }, [router]);

  // Poll approval status while PENDING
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

  // Fetch live leaderboard and events when approved
  useEffect(() => {
    if (!user || user.coreTeamStatus !== "APPROVED") return;
    let cancelled = false;
    const teamDomain = user.coreTeamDomain || "Web Development";

    fetchLeaderboard("all")
      .then((res) => {
        if (cancelled || !res?.entries?.length) return;
        setBuilders(
          res.entries.map((entry) => ({
            n: entry.fullName,
            xp: entry.xp,
            lv: entry.level,
            levelName: entry.levelName,
          }))
        );
      })
      .catch(() => {
        // keep BUILDERS fallback
      });

    fetchEvents()
      .then((res) => {
        if (cancelled || !res?.events) return;
        const synced = res.events
          .map(apiEventToCoreEvent)
          .filter(
            (ev) =>
              ev.coreTeamDomain &&
              ev.coreTeamDomain.trim().toLowerCase() === teamDomain.trim().toLowerCase()
          );
        setEvents(synced);
        saveStoredEvents(synced, undefined, teamDomain);
      })
      .catch(() => {
        // keep domain cached events if backend unavailable
      });

    fetchDomainInsights()
      .then((insights) => {
        if (!cancelled) setDomainInsights(insights);
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [user]);

  useEffect(() => {
    if (!user || cur !== "overview") return;
    let cancelled = false;
    fetchDomainInsights()
      .then((insights) => {
        if (!cancelled) setDomainInsights(insights);
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [user, cur]);

  const go = useCallback(
    (name: CoreRoute) => {
      const target: CoreRoute = ROUTES[name] ? name : "overview";
      if (target !== "events") {
        setSelectedEventId(null);
      }
      if (target === curRef.current) {
        if (target === "events") {
          setSelectedEventId(null);
        }
        closeDrawer();
        return;
      }
      const outEl = mainRef.current?.querySelector<HTMLElement>(
        `.view[data-view="${curRef.current}"]`
      );
      curRef.current = target;
      if (window.location.hash !== `#/${target}`) {
        try {
          window.history.pushState(null, "", `#/${target}`);
        } catch {
          window.location.hash = `#/${target}`;
        }
      }
      closeDrawer();
      document.title = `${ROUTES[target]} · GDG Core`;

      const show = () => {
        if (outEl) gsap.set(outEl, { clearProps: "opacity,transform" });
        setCur(target);
        window.scrollTo(0, 0);
        requestAnimationFrame(() => playView(target, false));
      };

      if (outEl && isAnim()) {
        gsap.to(outEl, {
          opacity: 0,
          y: -10,
          duration: 0.25,
          ease: "power2.in",
          onComplete: show,
        });
      } else {
        show();
      }
    },
    [closeDrawer, playView]
  );

  // Boot GSAP chrome & global listeners once hydrated
  useEffect(() => {
    if (!hydrated || !authReady || bootedRef.current) return;
    bootedRef.current = true;

    const root = document.documentElement;
    root.classList.remove("pre");
    syncDrawer();
    applyCollapsed(false, false);

    gsap.config({ force3D: true, nullTargetWarn: false });
    gsap.defaults({ ease: "expo.out" });

    if (isAnim()) {
      const m = gsap.timeline({ defaults: { ease: "expo.out" } });
      m.from(
        ".sidebar",
        { opacity: 0, x: isMobile() ? 0 : -30, duration: 1.1, clearProps: "transform,opacity" },
        0
      )
        .from(
          ".brand .gp",
          {
            strokeDasharray: 60,
            strokeDashoffset: 60,
            duration: 1,
            stagger: 0.1,
            ease: "power2.inOut",
            clearProps: "strokeDasharray,strokeDashoffset",
          },
          0.15
        )
        .from(
          ".welcome > *",
          { y: 14, opacity: 0, duration: 0.9, stagger: 0.08, clearProps: "transform,opacity" },
          0.3
        )
        .from(
          ".nav a, .nav-label",
          { x: -18, opacity: 0, duration: 0.9, stagger: 0.04, clearProps: "transform,opacity" },
          0.35
        )
        .from(
          ".side-foot > *",
          { y: 16, opacity: 0, duration: 0.9, stagger: 0.08, clearProps: "transform,opacity" },
          0.6
        )
        .from(
          ".search, .actions > *",
          { y: -16, opacity: 0, duration: 0.9, stagger: 0.06, clearProps: "transform,opacity" },
          0.15
        );
    }

    playView(curRef.current, true);
    document.fonts?.ready?.then(() => nudgeSidebarInd());

    const safetyTimer = window.setTimeout(() => {
      document
        .querySelectorAll<HTMLElement>(".view.on .card, .sidebar, .page-head > *")
        .forEach((el) => {
          if (Number(getComputedStyle(el).opacity) < 0.99 && !wizOpenRef.current) {
            el.style.opacity = "1";
          }
        });
    }, 4000);

    const onResize = () => {
      syncDrawer();
      nudgeSidebarInd();
    };
    const onPopState = () => {
      const next = routeFromHash();
      if (next !== curRef.current) go(next);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        if (!wizOpenRef.current) searchInputRef.current?.focus();
      }
    };

    const PRESS = ".btn, .ibtn, .wz-next, .wz-prev, .wz-back, .mode, .sug, .tabs button";
    const onPointerDown = (e: PointerEvent) => {
      const b = (e.target as HTMLElement | null)?.closest(PRESS);
      if (b) gsap.to(b, { scale: 0.96, duration: 0.18, ease: "power2.out", overwrite: "auto" });
    };
    const onPointerUp = (e: PointerEvent) => {
      const b = (e.target as HTMLElement | null)?.closest(PRESS);
      if (b) gsap.to(b, { scale: 1, duration: 0.6, ease: "power3.out", overwrite: "auto" });
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("popstate", onPopState);
    document.addEventListener("keydown", onKeyDown);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("pointercancel", onPointerUp);

    return () => {
      window.clearTimeout(safetyTimer);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("popstate", onPopState);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerUp);
    };
  }, [hydrated, authReady, syncDrawer, applyCollapsed, playView, nudgeSidebarInd, go]);

  const handleThemeChange = (nextTheme: "light" | "dark", btn: HTMLButtonElement) => {
    if (nextTheme === theme) return;
    const root = document.documentElement;
    const apply = () => {
      root.setAttribute("data-theme", nextTheme);
      try {
        localStorage.setItem("gdg-theme", nextTheme);
      } catch {}
      setTheme(nextTheme);
    };
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (docWithVT.startViewTransition && isAnim()) {
      const r = btn.getBoundingClientRect();
      const x = r.left + r.width / 2;
      const y = r.top + r.height / 2;
      const rad = Math.hypot(
        Math.max(x, window.innerWidth - x),
        Math.max(y, window.innerHeight - y)
      );
      const vt = docWithVT.startViewTransition(apply);
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
          {
            duration: 700,
            easing: "cubic-bezier(.65,0,.35,1)",
            pseudoElement: "::view-transition-new(root)",
          }
        );
      });
    } else {
      apply();
    }
  };

  const handleOpenWizard = (e?: React.MouseEvent<HTMLElement>) => {
    let origin: { x: number; y: number } | null = null;
    if (e && e.clientX) {
      origin = { x: e.clientX, y: e.clientY };
    } else if (e?.currentTarget?.getBoundingClientRect) {
      const r = e.currentTarget.getBoundingClientRect();
      origin = { x: r.left + r.width / 2, y: r.top + r.height / 2 };
    }
    closeDrawer();
    setWizOrigin(origin);
    setWizOpenId((n) => n + 1);
    setWizOpen(true);
  };

  const handleLogout = async () => {
    if (user) {
      setSigningOut(true);
      try {
        await logoutUser();
      } catch {}
      router.push("/login?role=core-team");
    } else {
      toast("Signed out (demo)");
    }
  };

  const handleSearchEnter = () => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) return;
    const hit = (Object.keys(ROUTES) as CoreRoute[]).find(
      (k) => ROUTES[k].toLowerCase().includes(q) || k.includes(q)
    );
    if (hit) {
      setSearchQuery("");
      go(hit);
    } else if ("create event".includes(q)) {
      setSearchQuery("");
      handleOpenWizard();
    } else {
      toast(`No match for “${searchQuery}”`);
    }
  };

  const openEventManage = useCallback(
    (ev: CoreEvent) => {
      setSelectedEventId(ev.id);
      if (curRef.current !== "events") {
        go("events");
      } else {
        window.scrollTo(0, 0);
      }
    },
    [go]
  );

  if (!hydrated || !authReady || signingOut) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)" }}>
        <GdgLoader
          size="lg"
          label={signingOut ? "Signing out..." : "Loading Core Team Workspace..."}
          minHeight="100vh"
        />
      </div>
    );
  }

  // Approval gate when signed in as unapproved Core Team member
  if (user && user.coreTeamStatus !== "APPROVED") {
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
          onClick={() => void handleLogout()}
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

  const fullName = user?.fullName || "Mandal Krishnendu";
  const firstName = fullName.trim().split(/\s+/)[0] || "Mandal";
  const domainName = user?.coreTeamDomain || "Web Development";
  const initialChar = user?.fullName ? user.fullName.charAt(0).toUpperCase() : "N";
  const topbarInitial = user?.fullName ? user.fullName.charAt(0).toUpperCase() : "A";
  const hour = new Date().getHours();
  const greetWord = hour < 12 ? "Morning" : hour < 17 ? "Afternoon" : "Evening";

  const sortedEvents = sortCoreEvents(events);
  const upcomingEvents = sortedEvents.filter((ev) => eventStatus(ev) === "Upcoming");
  const pastEvents = sortedEvents.filter((ev) => eventStatus(ev) === "Past");
  const upcomingXpTotal = upcomingEvents.reduce(
    (acc, ev) => acc + (Number(ev.xp) || 0),
    0
  );
  const selectedEvent = selectedEventId
    ? events.find((ev) => ev.id === selectedEventId) ?? null
    : null;

  return (
    <>
      <SvgSymbols />
      <div
        className={`scrim${drawerOpen ? " on" : ""}`}
        id="scrim"
        onClick={closeDrawer}
      />
      <ToastContainer toasts={toasts} />

      <div className="app" id="app">
        <Sidebar
          cur={cur}
          firstName={firstName}
          fullName={fullName}
          domainName={domainName}
          initialChar={initialChar}
          drawerOpen={drawerOpen}
          onNavigate={go}
          onToggleCollapse={() => {
            const next = !compact;
            compactRef.current = next;
            setCompact(next);
            applyCollapsed(next, true);
            setTimeout(nudgeSidebarInd, 40);
          }}
          onLogout={() => void handleLogout()}
        />

        <main className="main" ref={mainRef}>
          <Topbar
            theme={theme}
            initialChar={topbarInitial}
            fullName={fullName}
            email={user?.email || domainName}
            searchQuery={searchQuery}
            searchInputRef={searchInputRef}
            onSearchChange={setSearchQuery}
            onSearchEnter={handleSearchEnter}
            onOpenDrawer={openDrawer}
            onThemeChange={handleThemeChange}
            onBellClick={() => toast("You're all caught up")}
            onNavigate={go}
            onLogout={() => void handleLogout()}
          />

          <OverviewSection
            active={cur === "overview"}
            firstName={firstName}
            domainName={domainName}
            greetWord={greetWord}
            builders={builders}
            upcomingEvents={upcomingEvents}
            allEvents={events}
            domainInsights={domainInsights}
            onNavigate={go}
            onNewEvent={handleOpenWizard}
            onViewEvent={openEventManage}
          />

          <EventsSection
            active={cur === "events"}
            domainName={domainName}
            upcomingEvents={upcomingEvents}
            pastEvents={pastEvents}
            allEvents={events}
            upcomingXpTotal={upcomingXpTotal}
            selectedEvent={selectedEvent}
            onBackToList={() => {
              setSelectedEventId(null);
              window.scrollTo(0, 0);
            }}
            onEventUpdated={(updated) => {
              const next = events.map((x) => (x.id === updated.id ? updated : x));
              setEvents(next);
              saveStoredEvents(next, undefined, domainName);
              fetchDomainInsights()
                .then((insights) => setDomainInsights(insights))
                .catch(() => {});
            }}
            onToast={toast}
            onNewEvent={handleOpenWizard}
            onViewEvent={openEventManage}
            onDeleteEvent={(ev) =>
              setModal({
                kind: "confirm",
                title: "Delete this event?",
                sub: `“${ev.name}” will be removed from the chapter calendar.`,
                confirmLabel: "Delete",
                confirmCls: "bad",
                cancelLabel: "Cancel",
                onConfirm: async () => {
                  const isUuid =
                    /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(
                      ev.id
                    );
                  if (isUuid) {
                    try {
                      await deleteCommunityEvent(ev.id);
                    } catch (err) {
                      toast(
                        err instanceof Error
                          ? err.message
                          : "Could not delete event from server."
                      );
                      return;
                    }
                  }
                  const next = events.filter((x) => x.id !== ev.id);
                  setEvents(next);
                  if (selectedEventId === ev.id) {
                    setSelectedEventId(null);
                  }
                  saveStoredEvents(next, undefined, domainName);
                  toast("Event deleted");
                },
              })
            }
          />

          <LeaderboardSection
            active={cur === "leaderboard"}
            builders={builders}
          />

          <BadgesSection
            active={cur === "badges"}
            domainName={domainName}
            onToast={toast}
          />

          <ProfileSection
            active={cur === "profile"}
            fullName={fullName}
            initialChar={initialChar}
            domainName={domainName}
            onNewEvent={handleOpenWizard}
          />
        </main>
      </div>

      <CreateEventWizard
        open={wizOpen}
        openId={wizOpenId}
        clickOrigin={wizOrigin}
        hasModalOpen={Boolean(modal)}
        onToast={toast}
        onRequestDiscardConfirm={(onConfirmDiscard) =>
          setModal({
            kind: "confirm",
            title: "Discard this event?",
            sub: "You haven't published it yet. Going back to the dashboard will lose what you've entered.",
            confirmLabel: "Discard & exit",
            confirmCls: "bad",
            cancelLabel: "Keep editing",
            onConfirm: onConfirmDiscard,
          })
        }
        onPublish={async (newEv) => {
          try {
            const created = await createCommunityEvent(coreEventToPayload(newEv));
            const synced = apiEventToCoreEvent(created);
            const next = [synced, ...events.filter((x) => x.id !== synced.id)];
            setEvents(next);
            saveStoredEvents(
              next,
              () => toast("Published! Image was too large for local cache"),
              domainName
            );
            return true;
          } catch (err) {
            toast(
              err instanceof Error
                ? err.message
                : "Could not publish event. Please try again."
            );
            return false;
          }
        }}
        onCloseComplete={(goToEvents) => {
          setWizOpen(false);
          if (goToEvents) {
            go("events");
          } else {
            playView(curRef.current, false);
          }
        }}
      />

      <ModalDialog modal={modal} onClose={() => setModal(null)} />
    </>
  );
}

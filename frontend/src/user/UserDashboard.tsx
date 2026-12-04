"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./user.css";
import { GdgLoader } from "@/components/GdgLoader";
import {
  DEF_USER_STATE,
  ROUTES,
  TITLES,
} from "./data";
import type { SwagItem, ToastItem, UserRoute, UserState } from "./types";
import { fmtCount, nf, uid } from "./utils";
import type {
  AchievementsResponse,
  AuthUser,
  CommunityEventItem,
  EventsResponse,
  LeaderboardResponse,
} from "@/lib/auth";
import {
  fetchAchievements,
  fetchCurrentUser,
  fetchEvents,
  fetchLeaderboard,
  logoutUser,
  registerForEvent,
  unregisterFromEvent,
} from "@/lib/auth";
import { SvgSymbols } from "./components/SvgSymbols";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { ToastContainer } from "./components/ToastContainer";
import { DashboardView } from "./views/DashboardView";
import { EventsView } from "./views/EventsView";
import { AchievementsView } from "./views/AchievementsView";
import { CertificatesView } from "./views/CertificatesView";
import { LeaderboardView } from "./views/LeaderboardView";
import { ProfileView } from "./views/ProfileView";
import { SwagView } from "./views/SwagView";
import { SettingsView } from "./views/SettingsView";

gsap.registerPlugin(ScrollTrigger);

function loadState(): UserState {
  const base: UserState = JSON.parse(JSON.stringify(DEF_USER_STATE));
  if (typeof window === "undefined") return base;
  try {
    const saved = JSON.parse(localStorage.getItem("gdg-state") || "{}");
    for (const k in saved) {
      if (Object.prototype.hasOwnProperty.call(saved, k)) {
        (base as unknown as Record<string, unknown>)[k] = saved[k];
      }
    }
  } catch {
    // ignore storage parse failure
  }
  return base;
}

function saveState(next: UserState): void {
  try {
    localStorage.setItem("gdg-state", JSON.stringify(next));
  } catch {
    // ignore storage write failure
  }
}

const USER_EVENTS_CACHE_KEY = "gdg-user-events-cache";

interface CachedEventsPayload {
  userId?: string;
  data: EventsResponse;
}

function loadCachedEvents(): CachedEventsPayload | null {
  if (typeof window === "undefined") return null;
  try {
    const raw = localStorage.getItem(USER_EVENTS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as CachedEventsPayload;
    if (parsed && parsed.data && Array.isArray(parsed.data.events)) {
      return parsed;
    }
  } catch {
    // ignore cache parse errors
  }
  return null;
}

function saveCachedEvents(userId: string | undefined, data: EventsResponse): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.setItem(USER_EVENTS_CACHE_KEY, JSON.stringify({ userId, data }));
  } catch {
    try {
      const compact: EventsResponse = {
        ...data,
        events: data.events.map((ev) =>
          ev.coverImage && ev.coverImage.length > 60000
            ? { ...ev, coverImage: null }
            : ev
        ),
      };
      localStorage.setItem(
        USER_EVENTS_CACHE_KEY,
        JSON.stringify({ userId, data: compact })
      );
    } catch {
      // ignore storage quota failure
    }
  }
}

function clearCachedEvents(): void {
  if (typeof window === "undefined") return;
  try {
    localStorage.removeItem(USER_EVENTS_CACHE_KEY);
  } catch {
    // ignore storage errors
  }
}

function routeFromHash(): UserRoute {
  if (typeof window === "undefined") return "dashboard";
  const raw = (window.location.hash || "").replace(/^#\/?/, "");
  if (raw.startsWith("events/")) return "events";
  const h = raw as UserRoute;
  return ROUTES[h] ? h : "dashboard";
}

function eventIdFromHash(): string | null {
  if (typeof window === "undefined") return null;
  const raw = (window.location.hash || "").replace(/^#\/?/, "");
  if (!raw.startsWith("events/")) return null;
  const id = raw.slice("events/".length).trim();
  return id || null;
}

export default function UserDashboard() {
  const [state, setState] = useState<UserState>(DEF_USER_STATE);
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [cur, setCur] = useState<UserRoute>("dashboard");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // View sub-tabs
  const [evTab, setEvTab] = useState("up");
  const [bgTab, setBgTab] = useState("all");
  const [lbTab, setLbTab] = useState<"month" | "year" | "all">("month");
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [leaderboardData, setLeaderboardData] = useState<LeaderboardResponse | null>(null);
  const [leaderboardLoading, setLeaderboardLoading] = useState(false);
  const [achievementsData, setAchievementsData] = useState<AchievementsResponse | null>(null);
  const [eventsData, setEventsData] = useState<EventsResponse | null>(null);
  const [eventsLoading, setEventsLoading] = useState(true);
  const [selectedEventId, setSelectedEventId] = useState<string | null>(null);
  const [editProfileSignal, setEditProfileSignal] = useState(0);
  const router = useRouter();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const viewKillRef = useRef<(() => void) | null>(null);
  const bootedRef = useRef(false);
  const drawerOpenRef = useRef(false);
  const curRef = useRef<UserRoute>("dashboard");
  const currentUserIdRef = useRef<string | undefined>(undefined);
  const cachedUserIdRef = useRef<string | undefined>(undefined);
  const eventsFetchedFromServerRef = useRef(false);

  useEffect(() => {
    curRef.current = cur;
    drawerOpenRef.current = drawerOpen;
  }, [cur, drawerOpen]);

  const updateState = useCallback((updater: (prev: UserState) => UserState) => {
    setState((prev) => {
      const next = updater(prev);
      saveState(next);
      return next;
    });
  }, []);

  const toast = useCallback((msg: string) => {
    const id = uid();
    setToasts((prev) => [...prev, { id, msg }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 3350);
  }, []);

  const isAnim = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () => window.matchMedia("(max-width: 860px)").matches;

  // Hydrate theme & state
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

    const loaded = loadState();
    const cachedEvents = loadCachedEvents();
    const initialRoute = routeFromHash();
    const initialEventId = eventIdFromHash();
    curRef.current = initialRoute;
    document.title = `${TITLES[initialRoute]} · GDG on Campus NSEC`;

    queueMicrotask(() => {
      setTheme(resolvedTheme);
      setState(loaded);
      if (cachedEvents) {
        cachedUserIdRef.current = cachedEvents.userId;
        setEventsData(cachedEvents.data);
        setEventsLoading(false);
      }
      setSelectedEventId(initialEventId);
      setCur(initialRoute);
      setHydrated(true);
    });

    return () => {
      root.classList.remove("pre", "sb-collapsed", "fade");
    };
  }, []);

  const refreshEvents = useCallback(async () => {
    try {
      const data = await fetchEvents();
      setEventsData(data);
      saveCachedEvents(currentUserIdRef.current, data);
    } catch {
      // keep existing state on transient failure
    }
  }, []);

  useEffect(() => {
    let cancelled = false;

    fetchCurrentUser()
      .then((user) => {
        if (cancelled) return;
        if (!user) {
          clearCachedEvents();
          router.replace("/login?role=participant");
          return;
        }
        currentUserIdRef.current = user.id;
        if (
          cachedUserIdRef.current &&
          cachedUserIdRef.current !== user.id &&
          !eventsFetchedFromServerRef.current
        ) {
          clearCachedEvents();
          setEventsData(null);
          setEventsLoading(true);
        }
        setCurrentUser(user);
        setAuthReady(true);
      })
      .catch(() => {
        // Backend may not be running in local UI preview; keep non-blocking
        if (!cancelled) setAuthReady(true);
      });

    // Fetch events & achievements immediately in parallel with user auth check
    fetchEvents()
      .then((data) => {
        if (!cancelled) {
          eventsFetchedFromServerRef.current = true;
          setEventsData(data);
          setEventsLoading(false);
          saveCachedEvents(currentUserIdRef.current, data);
        }
      })
      .catch(() => {
        if (!cancelled) setEventsLoading(false);
      });

    fetchAchievements()
      .then((data) => {
        if (!cancelled) setAchievementsData(data);
      })
      .catch(() => {
        // keep existing state on transient failure
      });

    const onVisibility = () => {
      if (document.visibilityState === "visible") {
        void refreshEvents();
      }
    };
    document.addEventListener("visibilitychange", onVisibility);

    return () => {
      cancelled = true;
      document.removeEventListener("visibilitychange", onVisibility);
    };
  }, [refreshEvents, router]);

  useEffect(() => {
    if (!currentUser) return;
    let cancelled = false;
    fetchLeaderboard(lbTab)
      .then((data) => {
        if (!cancelled) {
          setLeaderboardData(data);
          setLeaderboardLoading(false);
        }
      })
      .catch(() => {
        if (!cancelled) setLeaderboardLoading(false);
      });
    return () => {
      cancelled = true;
    };
  }, [currentUser, lbTab]);

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const ghConnected = params.get("github_connected");
    const ghError = params.get("github_error");
    if (!ghConnected && !ghError) return;

    const cleanUrl = `${window.location.pathname}${window.location.hash || "#/profile"}`;
    window.history.replaceState(null, "", cleanUrl);

    if (ghConnected === "1") {
      queueMicrotask(() => toast("GitHub profile connected!"));
    } else if (ghError) {
      queueMicrotask(() => toast(ghError));
    }
  }, [toast]);

  const countAnim = useCallback((el: HTMLElement, dur = 1.6, ease = "power3.out") => {
    const target = Number(el.dataset.count) || 0;
    const dec = Number(el.dataset.dec) || 0;
    const suf = el.dataset.suf || "";
    const comma = Boolean(el.dataset.comma);
    const o = { v: 0 };
    el.textContent = fmtCount(0, { dec, suf, comma });
    return gsap.to(o, {
      v: target,
      duration: dur,
      ease,
      onUpdate: () => {
        el.textContent = fmtCount(o.v, { dec, suf, comma });
      },
    });
  }, []);

  const listAnim = useCallback(
    (selector: string, scopeEl: HTMLElement | null) => {
      if (!scopeEl) return;
      if (!isAnim()) {
        scopeEl.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
          el.textContent = fmtCount(Number(el.dataset.count) || 0, {
            dec: Number(el.dataset.dec) || 0,
            suf: el.dataset.suf || "",
            comma: Boolean(el.dataset.comma),
          });
        });
        return;
      }
      const items = Array.from(scopeEl.querySelectorAll<HTMLElement>(selector));
      if (items.length) {
        gsap.from(items, {
          y: 18,
          opacity: 0,
          scale: 0.97,
          duration: 0.8,
          stagger: 0.05,
          ease: "expo.out",
          clearProps: "transform,opacity",
        });
      }
      scopeEl.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        countAnim(el, 1.2);
      });
      const pops = scopeEl.querySelectorAll(".tile, .ped, .av");
      if (pops.length && selector !== ".ecard") {
        gsap.from(pops, {
          scale: 0.6,
          opacity: 0,
          duration: 0.8,
          stagger: 0.04,
          ease: "back.out(1.8)",
          clearProps: "transform,opacity",
        });
      }
    },
    [countAnim]
  );

  // Card spotlight binding
  const bindSpots = useCallback((scopeEl: HTMLElement) => {
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;
    if (!canHover) return;
    scopeEl.querySelectorAll<HTMLElement>(".card").forEach((c) => {
      if ((c as HTMLElement & { _spotBound?: boolean })._spotBound) return;
      (c as HTMLElement & { _spotBound?: boolean })._spotBound = true;
      const sp = c.querySelector<HTMLElement>(".spot");
      if (!sp) return;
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

  // View entrance timelines
  const runViewEntrance = useCallback(
    (viewName: UserRoute, first: boolean) => {
      const v = document.querySelector<HTMLElement>(`.view[data-view="${viewName}"]`);
      if (!v) return;
      if (viewKillRef.current) viewKillRef.current();

      const root = document.documentElement;
      const cv = (n: string) => getComputedStyle(root).getPropertyValue(n).trim();
      const anim = isAnim();
      const headEl = v.querySelector<HTMLElement>(".page-head");
      const stList: ScrollTrigger[] = [];
      const tls: gsap.core.Timeline[] = [];
      let headTl: gsap.core.Timeline | null = null;

      if (headEl && anim) {
        headTl = gsap.timeline({ defaults: { ease: "expo.out" }, delay: first ? 0.2 : 0 });
        headTl
          .from(headEl.querySelectorAll("h1 .w > span"), { yPercent: 118, duration: 1.2, stagger: 0.065 }, 0)
          .fromTo(
            headEl.querySelectorAll("p"),
            { opacity: 0, y: 12 },
            { opacity: 1, y: 0, duration: 1, clearProps: "opacity,transform" },
            0.3
          )
          .fromTo(
            headEl.querySelectorAll(".ph-actions > *, .ph-actions .tabs"),
            { opacity: 0, y: 12, scale: 0.96 },
            { opacity: 1, y: 0, scale: 1, duration: 0.9, stagger: 0.07, clearProps: "opacity,transform" },
            0.35
          )
          .fromTo(
            v.querySelectorAll(".tabs-row"),
            { opacity: 0, y: 10 },
            { opacity: 1, y: 0, duration: 0.9, clearProps: "opacity,transform" },
            0.4
          );
        const w = headEl.querySelector(".wave");
        if (w) {
          headTl
            .from(w, { scale: 0, rotation: -40, duration: 1, ease: "back.out(2)" }, 0.85)
            .to(
              w,
              {
                keyframes: [{ rotation: 22 }, { rotation: -10 }, { rotation: 16 }, { rotation: 0 }],
                duration: 1.2,
                ease: "power1.inOut",
                transformOrigin: "70% 80%",
              },
              1.7
            );
        }
      }

      const cards = Array.from(v.querySelectorAll<HTMLElement & { _tl?: gsap.core.Timeline; _played?: boolean }>(".card[data-k]"));
      const drawPaths = (tl: gsap.core.Timeline, paths: NodeListOf<SVGGeometryElement>, pos: number, dur = 1.2) => {
        paths.forEach((p, i) => {
          const len = Math.ceil(p.getTotalLength());
          tl.fromTo(
            p,
            { strokeDasharray: len, strokeDashoffset: len },
            {
              strokeDashoffset: 0,
              duration: dur,
              ease: "power2.inOut",
              onComplete: () => {
                gsap.set(p, { clearProps: "strokeDasharray,strokeDashoffset" });
              },
            },
            pos + i * 0.12
          );
        });
      };
      const animHead = (c: HTMLElement, tl: gsap.core.Timeline, at = 0.1) => {
        tl.from(c.querySelectorAll(".head > *"), { y: -8, opacity: 0, duration: 0.9, stagger: 0.06 }, at);
      };

      cards.forEach((c) => {
        c._played = false;
        const tl = gsap.timeline({ paused: true, defaults: { ease: "expo.out" } });
        if (anim) {
          tl.from(c, { opacity: 0, y: 30, scale: 0.985, duration: 1.2, clearProps: "transform,opacity" }, 0);
        }
        const kind = c.dataset.k;
        if (kind === "hero") {
          const lineC = cv("--line");
          const line2C = cv("--line-2");
          tl.from(c.querySelectorAll(".hero-grid, .hero-wash"), { opacity: 0, duration: 2, ease: "power2.out", clearProps: "opacity" }, 0)
            .from(c.querySelectorAll(".p-av"), { scale: 0.6, opacity: 0, duration: 1.2, ease: "back.out(1.5)" }, 0.1)
            .from(c.querySelectorAll(".ring-g"), { rotation: -220, duration: 1.8, ease: "power3.out" }, 0.1)
            .from(c.querySelectorAll(".profile h2, .profile .h, .profile .chip"), { y: 18, opacity: 0, duration: 1, stagger: 0.08 }, 0.25)
            .from(c.querySelectorAll(".socials > *"), { y: 14, opacity: 0, scale: 0.9, duration: 0.9, stagger: 0.06 }, 0.5)
            .from(c.querySelectorAll(".vr"), { scaleY: 0, transformOrigin: "50% 0", duration: 1.2 }, 0.2)
            .from(c.querySelectorAll(".tick"), { opacity: 0, duration: 0.35, stagger: 0.012, ease: "none", clearProps: "opacity" }, 0.3);
          const litTicks = c.querySelectorAll(".tick.on");
          if (litTicks.length) {
            tl.from(litTicks, { stroke: line2C, duration: 0.45, stagger: 1.1 / litTicks.length, ease: "none" }, 0.75);
          }
          tl.from(c.querySelectorAll(".dial .mid .mono"), { opacity: 0, y: 6, duration: 0.8 }, 0.6)
            .from(c.querySelectorAll(".l-info .mono, .l-info h2, .l-info .sub, .xrow"), { y: 16, opacity: 0, duration: 1, stagger: 0.07 }, 0.45);
          const litSegs = c.querySelectorAll(".seg-i.on");
          if (litSegs.length) {
            tl.from(litSegs, { backgroundColor: lineC, duration: 0.01, stagger: 1.5 / litSegs.length }, 0.75);
          }
          tl.from(c.querySelectorAll(".next"), { x: 36, opacity: 0, duration: 1.1 }, 0.9)
            .from(c.querySelectorAll(".next .ico"), { scale: 0, rotation: -60, duration: 0.9, ease: "back.out(2.2)" }, 1.05)
            .from(c.querySelectorAll(".next .mono, .next h4, .next p"), { opacity: 0, y: 8, duration: 0.8, stagger: 0.06 }, 1.1);
        } else if (kind === "stat") {
          tl.from(c.querySelectorAll(".top .mono, .top .ico"), { opacity: 0, y: -8, duration: 0.8, stagger: 0.06 }, 0.1)
            .from(c.querySelectorAll(".mono i"), { scale: 0, duration: 0.8, ease: "back.out(3)" }, 0.2)
            .from(c.querySelectorAll(".ico"), { rotation: -80, scale: 0.5, duration: 1.1, ease: "back.out(2)" }, 0.2)
            .from(c.querySelectorAll(".pill"), { scale: 0.5, opacity: 0, duration: 0.9, ease: "back.out(2.5)" }, 0.6);
        } else if (kind === "ev") {
          tl.from(c.querySelectorAll(".ev-vis"), { scale: 1.06, opacity: 0, duration: 1.5, ease: "power3.out" }, 0.05);
          drawPaths(tl, c.querySelectorAll<SVGGeometryElement>(".gp"), 0.25, 1.3);
          tl.from(c.querySelectorAll(".date span"), { opacity: 0, y: 8, duration: 0.9 }, 0.7)
            .from(c.querySelectorAll(".ev-top > *, .ev h4, .ev .sub"), { y: 16, opacity: 0, duration: 1, stagger: 0.07 }, 0.4)
            .from(c.querySelectorAll(".meta div"), { x: -16, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.7)
            .from(c.querySelectorAll(".ev .btn"), { y: 18, opacity: 0, duration: 1 }, 0.9);
        } else if (kind === "evfeat") {
          tl.from(c.querySelectorAll(".ev-vis"), { scale: 1.06, opacity: 0, duration: 1.5, ease: "power3.out" }, 0.05);
          drawPaths(tl, c.querySelectorAll<SVGGeometryElement>(".gp"), 0.25, 1.3);
          tl.from(c.querySelectorAll(".date span"), { opacity: 0, y: 8, duration: 0.9 }, 0.7)
            .from(c.querySelectorAll("[data-s]"), { y: 16, opacity: 0, duration: 1, stagger: 0.08 }, 0.3);
        } else if (kind === "evmore") {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll(".ecard"), { y: 22, opacity: 0, scale: 0.97, duration: 1, stagger: 0.07, clearProps: "transform,opacity" }, 0.2)
            .from(c.querySelectorAll(".ecard .tile"), { scale: 0, rotation: -25, duration: 0.9, ease: "back.out(2)", stagger: 0.07 }, 0.3)
            .from(c.querySelectorAll(".ecard .dpill"), { opacity: 0, x: 8, duration: 0.7, stagger: 0.07 }, 0.4);
        } else if (kind === "achgrid") {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll(".tabs"), { y: 10, opacity: 0, duration: 0.9 }, 0.15)
            .from(c.querySelectorAll(".abadge"), { y: 22, opacity: 0, scale: 0.96, duration: 1, stagger: 0.05, clearProps: "transform,opacity" }, 0.3)
            .from(c.querySelectorAll(".abadge .tile"), { scale: 0, rotation: -28, duration: 1, ease: "back.out(2)", stagger: 0.05 }, 0.38);
        } else if (kind === "podium") {
          tl.from(c.querySelectorAll(".lb-pod-ped"), { scaleY: 0, transformOrigin: "50% 100%", duration: 1.1, stagger: 0.1, clearProps: "transform" }, 0.12)
            .from(c.querySelectorAll(".lb-pod-av"), { y: -32, opacity: 0, scale: 0.65, duration: 1.05, ease: "back.out(1.6)", stagger: 0.1 }, 0.32)
            .from(c.querySelectorAll(".lb-pod-name, .lb-pod-stats"), { y: 10, opacity: 0, duration: 0.75, stagger: 0.05 }, 0.55)
            .from(c.querySelectorAll(".lb-pod-crown"), { y: -16, scale: 0, rotation: -26, duration: 0.9, ease: "back.out(2.4)" }, 0.8);
        } else if (kind === "ltable") {
          tl.from(c.querySelectorAll(".lb-tbl-h"), { opacity: 0, y: -6, duration: 0.7 }, 0.08)
            .from(c.querySelectorAll(".lb-tbl-row"), { y: 14, opacity: 0, duration: 0.85, stagger: 0.05 }, 0.16)
            .from(c.querySelectorAll(".lb-tbl-av"), { scale: 0, duration: 0.7, ease: "back.out(2)", stagger: 0.05 }, 0.24);
        } else if (kind === "lb") {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll(".lb-h > *"), { opacity: 0, y: -6, duration: 0.7, stagger: 0.05 }, 0.15)
            .from(c.querySelectorAll(".lb-r"), { y: 16, opacity: 0, duration: 1, stagger: 0.07 }, 0.25)
            .from(c.querySelectorAll(".lb-r .av"), { scale: 0, duration: 0.8, ease: "back.out(2.2)", stagger: 0.07 }, 0.35)
            .from(c.querySelectorAll(".who .bar i"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.3, stagger: 0.07, clearProps: "transform" }, 0.5)
            .from(c.querySelectorAll(".lb-r .rk"), { opacity: 0, x: -8, duration: 0.7, stagger: 0.07 }, 0.3);
        } else if (kind === "bd") {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll(".bd"), { x: -18, opacity: 0, duration: 1, stagger: 0.08 }, 0.15)
            .from(c.querySelectorAll(".tile"), { scale: 0, rotation: -28, duration: 1, ease: "back.out(2)", stagger: 0.08 }, 0.2)
            .from(c.querySelectorAll(".bd .chev"), { opacity: 0, x: -8, duration: 0.7, stagger: 0.08 }, 0.5);
        } else if (kind === "cert") {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll(".certp"), { y: 20, opacity: 0, scale: 0.96, duration: 1.2 }, 0.1)
            .from(c.querySelectorAll(".certp .in"), { scale: 0.95, duration: 1.3, ease: "power3.out" }, 0.2)
            .from(c.querySelectorAll(".certp .row .mono"), { opacity: 0, y: -6, duration: 0.8 }, 0.45)
            .from(c.querySelectorAll(".certp .logo"), { rotation: -25, scale: 0.5, opacity: 0, duration: 1.1, ease: "back.out(2)" }, 0.5)
            .from(c.querySelectorAll(".certp h4, .certp .iss"), { y: 14, opacity: 0, duration: 1, stagger: 0.08 }, 0.55)
            .from(c.querySelectorAll(".cert-act"), { y: 14, opacity: 0, duration: 0.9 }, 0.85)
            .from(c.querySelectorAll(".pager i"), { scaleX: 0, opacity: 0, duration: 0.7, stagger: 0.06 }, 0.95);
        } else if (kind === "dev") {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll(".dev-top .logo"), { scale: 0.6, opacity: 0, duration: 1, ease: "back.out(1.8)" }, 0.1);
          drawPaths(tl, c.querySelectorAll<SVGGeometryElement>(".gp"), 0.3, 1.2);
          tl.from(c.querySelectorAll(".dev-top h4, .dev-top .r"), { y: 14, opacity: 0, duration: 1, stagger: 0.07 }, 0.25)
            .from(c.querySelectorAll(".about"), { y: 14, opacity: 0, duration: 1 }, 0.45)
            .from(c.querySelectorAll(".stats3"), { y: 16, opacity: 0, duration: 1 }, 0.55)
            .from(c.querySelectorAll(".stats3 > div"), { y: 14, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.65)
            .from(c.querySelectorAll(".stats3 .ic"), { scale: 0, rotation: -40, duration: 0.8, ease: "back.out(2.4)", stagger: 0.08 }, 0.7)
            .from(c.querySelectorAll(".tags span"), { y: 10, opacity: 0, scale: 0.85, duration: 0.8, ease: "back.out(1.8)", stagger: 0.06 }, 0.95);
        } else if (kind === "swag") {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll(".prod"), { scale: 0.94, opacity: 0, duration: 1.3, ease: "power3.out" }, 0.1)
            .from(c.querySelectorAll(".prod svg"), { y: 26, scale: 0.88, opacity: 0, duration: 1.5 }, 0.25)
            .from(c.querySelectorAll("h4"), { y: 14, opacity: 0, duration: 0.9 }, 0.5)
            .from(c.querySelectorAll(".xp"), { y: 14, opacity: 0, duration: 0.9 }, 0.58)
            .from(c.querySelectorAll(".swag .btn"), { y: 16, opacity: 0, duration: 0.9 }, 0.7)
            .from(c.querySelectorAll(".pager i"), { scaleX: 0, opacity: 0, duration: 0.7, stagger: 0.06 }, 0.9);
        } else {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll("[data-s]"), { y: 16, opacity: 0, duration: 1, stagger: 0.07 }, 0.15)
            .from(c.querySelectorAll(".pop"), { scale: 0, rotation: -22, duration: 1.1, ease: "back.out(2)", stagger: 0.07 }, 0.22)
            .from(c.querySelectorAll(".pfill"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.5 }, 0.45);
          drawPaths(tl, c.querySelectorAll<SVGGeometryElement>(".gp"), 0.3, 1.2);
        }

        c.querySelectorAll<HTMLElement>("[data-count]").forEach((el, i) => {
          const hero = Boolean(el.closest(".hero"));
          tl.add(countAnim(el, hero ? 1.8 : 1.6, hero ? "power2.inOut" : "power3.out"), 0.35 + i * 0.06);
        });
        c._tl = tl;
        tls.push(tl);
      });

      const playBatch = (batch: Element[], isFirst: boolean) => {
        batch.forEach((node, i) => {
          const c = node as HTMLElement & { _tl?: gsap.core.Timeline; _played?: boolean };
          gsap.delayedCall((isFirst ? 0.35 : 0.08) + i * 0.09, () => {
            if (c._tl && !c._played) {
              c._played = true;
              c._tl.play();
            }
          });
        });
      };

      const st = ScrollTrigger.batch(cards, {
        start: "top 94%",
        once: true,
        interval: 0.1,
        onEnter: (b) => playBatch(b, !bootedRef.current || first),
      });
      stList.push(...st);
      requestAnimationFrame(() => ScrollTrigger.refresh());

      const fb = setTimeout(() => {
        cards.forEach((c) => {
          if (c._tl && !c._played) {
            c._played = true;
            c._tl.play();
          }
        });
        v.querySelectorAll<HTMLElement>(".page-head h1, .page-head p, .ph-actions > *, .tabs, .card").forEach((el) => {
          if (Number(getComputedStyle(el).opacity) < 0.99) el.style.opacity = "1";
        });
      }, 2600);

      bindSpots(v);

      viewKillRef.current = () => {
        clearTimeout(fb);
        stList.forEach((s) => s.kill());
        tls.forEach((t) => {
          t.progress(1);
          t.kill();
        });
        if (headTl) {
          headTl.progress(1);
          headTl.kill();
        }
      };
    },
    [bindSpots, countAnim]
  );

  // Sync drawer + collapsed sidebar
  const applyCollapsed = useCallback((on: boolean, animate: boolean) => {
    if (isMobile()) return;
    const root = document.documentElement;
    root.classList.toggle("sb-collapsed", on);
    const w = on ? "78px" : "248px";
    if (animate && isAnim()) {
      gsap.to(root, { "--sbw": w, duration: 0.6, ease: "power3.inOut" });
    } else {
      root.style.setProperty("--sbw", w);
    }
    const cbIc = document.querySelector("#collapseBtn .ic");
    if (cbIc) {
      gsap.to(cbIc, { rotation: on ? 180 : 0, duration: animate ? 0.6 : 0, ease: "power3.out" });
    }
  }, []);

  const syncDrawer = useCallback(() => {
    const root = document.documentElement;
    const sidebar = document.getElementById("sidebar");
    const scrim = document.getElementById("scrim");
    if (!sidebar || !scrim) return;
    if (isMobile()) {
      if (!drawerOpenRef.current) gsap.set(sidebar, { xPercent: -104 });
      gsap.set(root, { "--sbw": "0px" });
      root.classList.remove("sb-collapsed");
    } else {
      gsap.set(sidebar, { clearProps: "transform" });
      if (drawerOpenRef.current) {
        requestAnimationFrame(() => setDrawerOpen(false));
      }
      scrim.style.pointerEvents = "none";
      gsap.set(scrim, { opacity: 0 });
      applyCollapsed(state.compact, false);
    }
  }, [applyCollapsed, state.compact]);

  const openDrawer = useCallback(() => {
    const sidebar = document.getElementById("sidebar");
    const scrim = document.getElementById("scrim");
    if (!sidebar || !scrim) return;
    setDrawerOpen(true);
    scrim.style.pointerEvents = "auto";
    if (isAnim()) {
      gsap.to(sidebar, { xPercent: 0, duration: 0.6, ease: "expo.out" });
      gsap.to(scrim, { opacity: 1, duration: 0.4 });
      gsap.from(".sidebar .nav a", {
        x: -16,
        opacity: 0,
        duration: 0.7,
        stagger: 0.04,
        delay: 0.1,
        ease: "expo.out",
        clearProps: "transform,opacity",
      });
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

  const openEventDetail = useCallback(
    (eventId: string) => {
      setSelectedEventId(eventId);
      const targetHash = `#/events/${eventId}`;
      if (window.location.hash !== targetHash) {
        try {
          window.history.pushState(null, "", targetHash);
        } catch {
          window.location.hash = targetHash;
        }
      }
      closeDrawer();
      if (curRef.current !== "events") {
        setCur("events");
        document.title = `${TITLES.events} · GDG on Campus NSEC`;
        requestAnimationFrame(() => runViewEntrance("events", false));
      }
      window.scrollTo(0, 0);
    },
    [closeDrawer, runViewEntrance]
  );

  const closeEventDetail = useCallback(() => {
    setSelectedEventId(null);
    if (window.location.hash !== "#/events") {
      try {
        window.history.pushState(null, "", "#/events");
      } catch {
        window.location.hash = "#/events";
      }
    }
    window.scrollTo(0, 0);
  }, []);

  const go = useCallback(
    (name: UserRoute) => {
      const targetRoute: UserRoute = ROUTES[name] ? name : "dashboard";
      if (targetRoute !== "events") {
        setSelectedEventId(null);
      }
      if (targetRoute === curRef.current) {
        if (targetRoute === "events" && eventIdFromHash()) {
          closeEventDetail();
        } else {
          closeDrawer();
        }
        return;
      }
      const outEl = document.querySelector<HTMLElement>(`.view[data-view="${curRef.current}"]`);
      const nextHash =
        targetRoute === "events" && eventIdFromHash()
          ? `#/events/${eventIdFromHash()}`
          : `#/${targetRoute}`;
      if (window.location.hash !== nextHash) {
        try {
          window.history.pushState(null, "", nextHash);
        } catch {
          window.location.hash = nextHash;
        }
      }
      closeDrawer();
      if (viewKillRef.current) viewKillRef.current();
      if (outEl && isAnim()) {
        gsap.to(outEl, {
          opacity: 0,
          y: -10,
          duration: 0.28,
          ease: "power2.in",
          onComplete: () => {
            gsap.set(outEl, { clearProps: "opacity,transform" });
            setCur(targetRoute);
            window.scrollTo(0, 0);
            document.title = `${TITLES[targetRoute]} · GDG on Campus NSEC`;
            requestAnimationFrame(() => runViewEntrance(targetRoute, false));
          },
        });
      } else {
        setCur(targetRoute);
        window.scrollTo(0, 0);
        document.title = `${TITLES[targetRoute]} · GDG on Campus NSEC`;
        requestAnimationFrame(() => runViewEntrance(targetRoute, false));
      }
    },
    [closeDrawer, closeEventDetail, runViewEntrance]
  );

  // Boot animations & global listeners
  useEffect(() => {
    if (!hydrated || !authReady || bootedRef.current) return;
    bootedRef.current = true;
    const root = document.documentElement;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const canHover = window.matchMedia("(hover: hover) and (pointer: fine)").matches;

    gsap.config({ force3D: true, nullTargetWarn: false });
    gsap.defaults({ ease: "expo.out" });
    gsap.ticker.lagSmoothing(500, 33);
    if (reduce) gsap.globalTimeline.timeScale(50);

    syncDrawer();
    applyCollapsed(state.compact, false);

    const m = gsap.timeline({ defaults: { ease: "expo.out" } });
    m.from(".sidebar", { opacity: 0, x: isMobile() ? 0 : -30, duration: 1.2 }, 0);
    document.querySelectorAll<SVGGeometryElement>(".brand .gp").forEach((p, i) => {
      const len = Math.ceil(p.getTotalLength());
      m.fromTo(
        p,
        { strokeDasharray: len, strokeDashoffset: len },
        {
          strokeDashoffset: 0,
          duration: 1.1,
          ease: "power2.inOut",
          onComplete: () => {
            gsap.set(p, { clearProps: "strokeDasharray,strokeDashoffset" });
          },
        },
        0.15 + i * 0.12
      );
    });
    m.from(".brand .t, .brand .s", { y: 10, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.25)
      .from(".collapse", { scale: 0, duration: 0.8, ease: "back.out(2.5)" }, 0.4)
      .from(".welcome > *", { y: 14, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.3)
      .from(".nav-label", { opacity: 0, duration: 0.8 }, 0.35)
      .from(".nav a", { x: -18, opacity: 0, duration: 0.9, stagger: 0.05 }, 0.35)
      .from(".ind", { scaleY: 0, opacity: 0, duration: 0.8 }, 0.7)
      .from(".side-foot", { y: 18, opacity: 0, duration: 1 }, 0.7)
      .from(".gbar i", { scaleX: 0, transformOrigin: "0 50%", duration: 0.9, stagger: 0.08 }, 0.9)
      .from(".menu-btn", { scale: 0, duration: 0.8, ease: "back.out(2.5)" }, 0.2)
      .from(".search", { y: -16, opacity: 0, duration: 1 }, 0.15)
      .from(".actions > *", { y: -16, opacity: 0, duration: 0.9, stagger: 0.07 }, 0.25);

    runViewEntrance(curRef.current, true);
    root.classList.remove("pre");

    // Ambient pulses & sweep
    if (!reduce) {
      gsap.to(".pulse", { scale: 2.5, opacity: 0, duration: 2.2, ease: "power2.out", repeat: -1, repeatDelay: 0.3, delay: 2 });
      gsap.to(".dpulse", { scale: 2.8, opacity: 0, duration: 2, ease: "power2.out", repeat: -1, repeatDelay: 0.6, delay: 2.5 });
    }
    const segOn = document.querySelectorAll(".seg-i.on");
    const tickOn = document.querySelectorAll(".tick.on");
    const ambientSweep = gsap
      .timeline({ repeat: -1, repeatDelay: 6, delay: 5, paused: reduce })
      .to(segOn, { opacity: 0.35, duration: 0.3, stagger: 0.035, ease: "sine.inOut" })
      .to(segOn, { opacity: 1, duration: 0.35, stagger: 0.035, ease: "sine.inOut" }, "<.14")
      .to(tickOn, { opacity: 0.35, duration: 0.25, stagger: 0.03, ease: "sine.inOut" }, 0)
      .to(tickOn, { opacity: 1, duration: 0.3, stagger: 0.03, ease: "sine.inOut" }, "<.12");

    const onHash = () => {
      setSelectedEventId(eventIdFromHash());
      const nextRoute = routeFromHash();
      if (nextRoute !== curRef.current) {
        go(nextRoute);
      }
    };
    const onResize = () => syncDrawer();
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        closeDrawer();
      }
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKeyDown);

    const PRESS = ".btn, .ibtn, .sq, .collapse, .me, .select, .go, .tabs button, .sw";
    const onPointerDown = (e: PointerEvent) => {
      const b = (e.target as HTMLElement | null)?.closest(PRESS);
      if (b) gsap.to(b, { scale: 0.95, duration: 0.18, ease: "power2.out", overwrite: "auto" });
    };
    const onPointerUp = (e: PointerEvent) => {
      const b = (e.target as HTMLElement | null)?.closest(PRESS);
      if (b) gsap.to(b, { scale: 1, duration: 0.6, ease: "power3.out", overwrite: "auto" });
    };
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("pointerup", onPointerUp);
    document.addEventListener("pointercancel", onPointerUp);

    const cleanups: Array<() => void> = [];
    if (canHover) {
      const MAG = ".btn, .ibtn, .sq, .go";
      const qmap = new WeakMap<Element, { x: gsap.QuickToFunc; y: gsap.QuickToFunc }>();
      const Q = (el: Element) => {
        let q = qmap.get(el);
        if (!q) {
          q = {
            x: gsap.quickTo(el, "x", { duration: 0.6, ease: "power3.out" }),
            y: gsap.quickTo(el, "y", { duration: 0.6, ease: "power3.out" }),
          };
          qmap.set(el, q);
        }
        return q;
      };
      const onMagMove = (e: PointerEvent) => {
        const b = (e.target as HTMLElement | null)?.closest(MAG);
        if (!b) return;
        const r = b.getBoundingClientRect();
        const q = Q(b);
        q.x((e.clientX - r.left - r.width / 2) * 0.16);
        q.y((e.clientY - r.top - r.height / 2) * 0.22);
      };
      const onMagOut = (e: PointerEvent) => {
        const b = (e.target as HTMLElement | null)?.closest(MAG);
        if (b && !b.contains(e.relatedTarget as Node | null)) {
          const q = Q(b);
          q.x(0);
          q.y(0);
        }
      };
      document.addEventListener("pointermove", onMagMove);
      document.addEventListener("pointerout", onMagOut);
      cleanups.push(() => {
        document.removeEventListener("pointermove", onMagMove);
        document.removeEventListener("pointerout", onMagOut);
      });

      const hv = (sel: string, over: (t: Element) => void, out: (t: Element) => void) => {
        const onOver = (e: PointerEvent) => {
          const t = (e.target as HTMLElement | null)?.closest(sel);
          if (t && !t.contains(e.relatedTarget as Node | null)) over(t);
        };
        const onOut = (e: PointerEvent) => {
          const t = (e.target as HTMLElement | null)?.closest(sel);
          if (t && !t.contains(e.relatedTarget as Node | null)) out(t);
        };
        document.addEventListener("pointerover", onOver);
        document.addEventListener("pointerout", onOut);
        cleanups.push(() => {
          document.removeEventListener("pointerover", onOver);
          document.removeEventListener("pointerout", onOut);
        });
      };

      hv(
        ".stat",
        (s) => {
          gsap.to(s.querySelectorAll(".ico"), { rotation: 14, scale: 1.18, duration: 0.6, ease: "back.out(2)", overwrite: "auto" });
          gsap.to(s.querySelectorAll(".val b"), { x: 3, duration: 0.6, overwrite: "auto" });
        },
        (s) => {
          gsap.to(s.querySelectorAll(".ico"), { rotation: 0, scale: 1, duration: 0.6, overwrite: "auto" });
          gsap.to(s.querySelectorAll(".val b"), { x: 0, duration: 0.6, overwrite: "auto" });
        }
      );
      hv(
        ".bd",
        (r) => {
          gsap.to(r.querySelectorAll(".tile"), { scale: 1.1, rotation: -6, duration: 0.6, ease: "back.out(2)", overwrite: "auto" });
          gsap.to(r, { x: 4, duration: 0.6, overwrite: "auto" });
          gsap.to(r.querySelectorAll(".chev"), { x: 3, duration: 0.5, overwrite: "auto" });
        },
        (r) => {
          gsap.to(r.querySelectorAll(".tile"), { scale: 1, rotation: 0, duration: 0.6, overwrite: "auto" });
          gsap.to(r, { x: 0, duration: 0.6, overwrite: "auto" });
          gsap.to(r.querySelectorAll(".chev"), { x: 0, duration: 0.5, overwrite: "auto" });
        }
      );
      hv(
        ".lb-r, .ltr",
        (r) => gsap.to(r, { x: 5, duration: 0.6, overwrite: "auto" }),
        (r) => gsap.to(r, { x: 0, duration: 0.6, overwrite: "auto" })
      );
      hv(
        ".tags span, .chp",
        (t) => gsap.to(t, { y: -3, duration: 0.5, overwrite: "auto" }),
        (t) => gsap.to(t, { y: 0, duration: 0.6, overwrite: "auto" })
      );
      hv(
        ".nav a",
        (a) => {
          gsap.to(a, { x: 4, duration: 0.5, overwrite: "auto" });
          gsap.to(a.querySelectorAll(".ic"), { scale: 1.12, duration: 0.5, ease: "back.out(2)", overwrite: "auto" });
        },
        (a) => {
          gsap.to(a, { x: 0, duration: 0.6, overwrite: "auto" });
          gsap.to(a.querySelectorAll(".ic"), { scale: 1, duration: 0.5, overwrite: "auto" });
        }
      );
      hv(
        ".ecard",
        (c) => {
          gsap.to(c.querySelectorAll(".tile"), { scale: 1.1, rotation: -6, duration: 0.6, ease: "back.out(2)", overwrite: "auto" });
          gsap.to(c, { y: -3, duration: 0.5, overwrite: "auto" });
        },
        (c) => {
          gsap.to(c.querySelectorAll(".tile"), { scale: 1, rotation: 0, duration: 0.6, overwrite: "auto" });
          gsap.to(c, { y: 0, duration: 0.6, overwrite: "auto" });
        }
      );
      hv(
        ".abadge",
        (c) => {
          gsap.to(c.querySelectorAll(".tile"), { scale: 1.12, rotation: 6, duration: 0.6, ease: "back.out(2)", overwrite: "auto" });
          gsap.to(c, { y: -3, duration: 0.5, overwrite: "auto" });
        },
        (c) => {
          gsap.to(c.querySelectorAll(".tile"), { scale: 1, rotation: 0, duration: 0.6, overwrite: "auto" });
          gsap.to(c, { y: 0, duration: 0.6, overwrite: "auto" });
        }
      );
      hv(
        ".sitem .prod",
        (p) => gsap.to(p.querySelectorAll("svg"), { scale: 1.07, rotation: -2, duration: 0.8, ease: "power3.out", overwrite: "auto" }),
        (p) => gsap.to(p.querySelectorAll("svg"), { scale: 1, rotation: 0, duration: 0.8, ease: "power3.out", overwrite: "auto" })
      );
      hv(
        ".certp",
        (cp) => gsap.to(cp.querySelectorAll(".in"), { scale: 0.985, duration: 0.8, overwrite: "auto" }),
        (cp) => gsap.to(cp.querySelectorAll(".in"), { scale: 1, duration: 0.8, overwrite: "auto" })
      );
      hv(
        ".pod",
        (p) => gsap.to(p.querySelectorAll(".av"), { y: -6, scale: 1.06, duration: 0.6, ease: "back.out(2)", overwrite: "auto" }),
        (p) => gsap.to(p.querySelectorAll(".av"), { y: 0, scale: 1, duration: 0.6, overwrite: "auto" })
      );
      hv(
        ".p-av",
        (p) => gsap.to(p.querySelectorAll(".ring-g"), { rotation: "+=140", duration: 1.2, ease: "power3.out", overwrite: "auto" }),
        () => { }
      );

      // Pointer parallax on hero, ev, evfeat, swag, dev
      const parallax = (card: Element | null, items: Array<[Element | null, number]>) => {
        if (!card) return;
        const S = items
          .filter((it): it is [Element, number] => Boolean(it[0]))
          .map(([el, k]) => ({
            x: gsap.quickTo(el, "x", { duration: 1, ease: "power3.out" }),
            y: gsap.quickTo(el, "y", { duration: 1, ease: "power3.out" }),
            k,
          }));
        const onPMove = (e: Event) => {
          const pe = e as PointerEvent;
          const r = card.getBoundingClientRect();
          const nx = (pe.clientX - r.left) / r.width - 0.5;
          const ny = (pe.clientY - r.top) / r.height - 0.5;
          S.forEach((s) => {
            s.x(nx * s.k);
            s.y(ny * s.k);
          });
        };
        const onPLeave = () => S.forEach((s) => { s.x(0); s.y(0); });
        card.addEventListener("pointermove", onPMove);
        card.addEventListener("pointerleave", onPLeave);
        cleanups.push(() => {
          card.removeEventListener("pointermove", onPMove);
          card.removeEventListener("pointerleave", onPLeave);
        });
      };

      const K = (k: string) => document.querySelector(`.card[data-k="${k}"]`);
      const hero = K("hero");
      const ev = K("ev");
      const evf = K("evfeat");
      const sw2 = K("swag");
      const dv = K("dev");
      if (hero) parallax(hero, [[hero.querySelector(".hero-wash"), -28], [hero.querySelector(".hero-grid"), -12], [hero.querySelector(".dial"), 8]]);
      if (ev) parallax(ev, [[ev.querySelector(".big"), -24], [ev.querySelector(".date"), 8]]);
      if (evf) parallax(evf, [[evf.querySelector(".big"), -24], [evf.querySelector(".date"), 8]]);
      if (sw2) parallax(sw2, [[sw2.querySelector(".prod svg"), 16]]);
      if (dv) parallax(dv, [[dv.querySelector(".logo svg"), 8]]);
    }

    const fbTimer = setTimeout(() => {
      root.classList.remove("pre");
    }, 4000);

    return () => {
      clearTimeout(fbTimer);
      ambientSweep.kill();
      window.removeEventListener("hashchange", onHash);
      window.removeEventListener("popstate", onHash);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onKeyDown);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("pointerup", onPointerUp);
      document.removeEventListener("pointercancel", onPointerUp);
      cleanups.forEach((fn) => fn());
      if (viewKillRef.current) viewKillRef.current();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hydrated, authReady]);

  // Theme change with View Transition
  const handleThemeChange = (nextTheme: "light" | "dark", btn: HTMLButtonElement) => {
    if (nextTheme === theme) return;
    const root = document.documentElement;
    const apply = (t: "light" | "dark") => {
      root.setAttribute("data-theme", t);
      setTheme(t);
      try {
        localStorage.setItem("gdg-theme", t);
      } catch {
        // ignore
      }
    };
    const r = btn.getBoundingClientRect();
    const x = r.left + r.width / 2;
    const y = r.top + r.height / 2;
    const ic = btn.querySelector(".ic");
    if (ic && isAnim()) {
      gsap.fromTo(ic, { rotation: -90, scale: 0.5 }, { rotation: 0, scale: 1, duration: 0.7, ease: "back.out(2)" });
    }
    const docWithVT = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void> };
    };
    if (docWithVT.startViewTransition && isAnim()) {
      const radius = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const vt = docWithVT.startViewTransition(() => apply(nextTheme));
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
          { duration: 750, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
    } else {
      root.classList.add("fade");
      apply(nextTheme);
      setTimeout(() => root.classList.remove("fade"), 450);
    }
  };

  // XP counter tween helper
  const tweenXP = (fromXp: number, toXp: number) => {
    if (!isAnim()) return;
    requestAnimationFrame(() => {
      document.querySelectorAll<HTMLElement>("[data-xp]").forEach((el) => {
        const o = { v: fromXp };
        gsap.to(o, {
          v: toXp,
          duration: 1.1,
          ease: "power3.out",
          onUpdate: () => {
            el.textContent = nf(Math.round(o.v));
          },
        });
      });
    });
  };

  const upcomingCount = eventsData?.upcomingCount ?? 0;
  const realXp = currentUser?.totalXp ?? achievementsData?.totalXp ?? 0;

  if (!hydrated || !authReady || signingOut) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)" }}>
        <GdgLoader
          size="lg"
          label={signingOut ? "Signing out..." : "Loading Student Dashboard..."}
          minHeight="100vh"
        />
      </div>
    );
  }

  return (
    <>
      <SvgSymbols />
      <div className="scrim" id="scrim" onClick={closeDrawer} />
      <ToastContainer toasts={toasts} />

      <div className="app">
        <Sidebar
          currentRoute={cur}
          compact={state.compact}
          drawerOpen={drawerOpen}
          upcomingCount={upcomingCount}
          user={currentUser}
          onNavigate={go}
          onToggleCollapse={() => {
            const next = !state.compact;
            updateState((prev) => ({ ...prev, compact: next }));
            applyCollapsed(next, true);
          }}
          onCloseDrawer={closeDrawer}
          onLogout={async () => {
            setSigningOut(true);
            clearCachedEvents();
            try {
              await logoutUser();
            } catch {
              // ignore network errors on logout
            }
            document.documentElement.classList.remove("pre");
            document.documentElement.removeAttribute("data-theme");
            // Full document navigation resets dashboard CSS and re-initializes landing /gdg.js animations
            // eslint-disable-next-line @next/next/no-location-assign-relative-destination
            window.location.assign("/");
          }}
        />

        <main className="main">
          <Topbar
            currentRoute={cur}
            theme={theme}
            notifEnabled={state.notif}
            user={currentUser}
            searchInputRef={searchInputRef}
            onOpenDrawer={openDrawer}
            onThemeChange={handleThemeChange}
            onBellClick={(btn) => {
              const ic = btn.querySelector(".ic");
              if (ic && isAnim()) {
                gsap.fromTo(
                  ic,
                  { rotation: 0 },
                  {
                    keyframes: [{ rotation: 24 }, { rotation: -20 }, { rotation: 14 }, { rotation: -8 }, { rotation: 0 }],
                    duration: 0.9,
                    ease: "power1.inOut",
                    transformOrigin: "50% 8%",
                  }
                );
              }
              updateState((prev) => ({ ...prev, notif: false }));
            }}
            onNavigateProfile={() => go("profile")}
            onEditProfile={() => {
              go("profile");
              setEditProfileSignal((n) => n + 1);
            }}
            onLogout={async () => {
              setSigningOut(true);
              clearCachedEvents();
              try {
                await logoutUser();
              } catch {
                // ignore network errors on logout
              }
              document.documentElement.classList.remove("pre");
              document.documentElement.removeAttribute("data-theme");
              // Full document navigation resets dashboard CSS and re-initializes landing /gdg.js animations
              // eslint-disable-next-line @next/next/no-location-assign-relative-destination
              window.location.assign("/");
            }}
          />

          <DashboardView
            active={cur === "dashboard"}
            xp={realXp}
            user={currentUser}
            leaderboard={leaderboardData}
            achievements={achievementsData}
            events={eventsData}
            onNavigate={go}
            onToast={toast}
          />

          <EventsView
            active={cur === "events"}
            evTab={evTab}
            eventsData={eventsData}
            loading={eventsLoading}
            selectedEventId={selectedEventId}
            onOpenDetail={openEventDetail}
            onCloseDetail={closeEventDetail}
            onTabChange={(v) => {
              setEvTab(v);
              requestAnimationFrame(() => listAnim(".ecard", document.getElementById("egrid")));
            }}
            onToggleReg={async (ev: CommunityEventItem) => {
              if (ev.attended) return;
              const nextRegistered = !ev.registered;
              const prevData = eventsData;
              if (prevData) {
                const optimistic: EventsResponse = {
                  ...prevData,
                  events: prevData.events.map((item) =>
                    item.id === ev.id ? { ...item, registered: nextRegistered } : item
                  ),
                };
                setEventsData(optimistic);
                saveCachedEvents(currentUserIdRef.current, optimistic);
              }
              try {
                if (ev.registered) {
                  await unregisterFromEvent(ev.id);
                  toast("Registration cancelled");
                } else {
                  await registerForEvent(ev.id);
                  toast(
                    ev.googleFormUrl
                      ? "Please fill this form to confirm registering."
                      : `Registered for ${ev.title}!`
                  );
                }
                await refreshEvents();
              } catch (err) {
                if (prevData) {
                  setEventsData(prevData);
                  saveCachedEvents(currentUserIdRef.current, prevData);
                }
                toast(
                  err instanceof Error
                    ? err.message
                    : "Unable to update event registration."
                );
              }
            }}
            onToast={toast}
          />

          <AchievementsView
            active={cur === "achievements"}
            xp={realXp}
            bgTab={bgTab}
            data={achievementsData}
            onTabChange={(v) => {
              setBgTab(v);
              requestAnimationFrame(() => listAnim(".abadge", document.getElementById("bgrid")));
            }}
            onNavigate={go}
            onToast={toast}
          />

          <CertificatesView active={cur === "certificates"} onToast={toast} />

          <LeaderboardView
            active={cur === "leaderboard"}
            lbTab={lbTab}
            data={leaderboardData}
            xp={realXp}
            transactions={achievementsData?.transactions ?? []}
            loading={leaderboardLoading}
            onTabChange={(v) => {
              setLbTab(v);
              requestAnimationFrame(() => {
                if (!isAnim()) return;
                const pod = document.getElementById("podium");
                const tab = document.getElementById("ltable");
                if (pod) {
                  gsap.from(pod.querySelectorAll(".lb-pod-ped"), {
                    scaleY: 0,
                    transformOrigin: "50% 100%",
                    duration: 0.85,
                    stagger: 0.08,
                    ease: "expo.out",
                    clearProps: "transform",
                  });
                  gsap.from(pod.querySelectorAll(".lb-pod-av"), {
                    y: -24,
                    opacity: 0,
                    scale: 0.72,
                    duration: 0.85,
                    stagger: 0.08,
                    ease: "back.out(1.6)",
                    clearProps: "transform,opacity",
                  });
                  gsap.from(pod.querySelectorAll(".lb-pod-name, .lb-pod-stats, .lb-pod-crown"), {
                    y: 10,
                    opacity: 0,
                    duration: 0.65,
                    stagger: 0.04,
                    clearProps: "transform,opacity",
                  });
                }
                if (tab) {
                  gsap.from(tab.querySelectorAll(".lb-tbl-h, .lb-tbl-row"), {
                    y: 12,
                    opacity: 0,
                    duration: 0.65,
                    stagger: 0.04,
                    clearProps: "transform,opacity",
                  });
                }
              });
            }}
          />

          <ProfileView
            active={cur === "profile"}
            user={currentUser}
            editProfileSignal={editProfileSignal}
            onUserUpdated={(updatedUser) => {
              const prevXp = currentUser?.totalXp ?? 0;
              setCurrentUser(updatedUser);
              if (updatedUser.totalXp != null && updatedUser.totalXp > prevXp) {
                const gained = updatedUser.totalXp - prevXp;
                tweenXP(prevXp, updatedUser.totalXp);
                toast(`+${nf(gained)} XP earned!`);
              }
            }}
            onToast={toast}
          />

          <SwagView
            active={cur === "swag"}
            xp={realXp}
            redeemed={state.redeemed}
            onRedeem={(it: SwagItem) => {
              if (state.redeemed.includes(it.id)) return;
              if (realXp < it.p) {
                toast(`You need ${nf(it.p - realXp)} more XP`);
                return;
              }
              updateState((prev) => ({
                ...prev,
                redeemed: [...prev.redeemed, it.id],
              }));
              toast(`${it.n} requested · ${nf(realXp)} XP`);
            }}
          />

          <SettingsView
            active={cur === "settings"}
            theme={theme}
            compact={state.compact}
            notif={state.notif}
            onThemeTabChange={handleThemeChange}
            onToggleCompact={() => {
              const next = !state.compact;
              updateState((prev) => ({ ...prev, compact: next }));
              applyCollapsed(next, true);
            }}
            onToggleNotif={() => {
              updateState((prev) => ({ ...prev, notif: !prev.notif }));
            }}
            onReset={() => {
              const resetState: UserState = {
                ...JSON.parse(JSON.stringify(DEF_USER_STATE)),
                compact: false,
                notif: false,
              };
              setState(resetState);
              saveState(resetState);
              applyCollapsed(false, true);
              toast("Preferences reset");
            }}
          />
        </main>
      </div>
    </>
  );
}

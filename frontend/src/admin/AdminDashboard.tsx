"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import gsap from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import "./admin.css";
import { GdgLoader } from "@/components/GdgLoader";
import {
  approveCoreTeamRequest,
  deleteCoreTeamMember,
  fetchAdminOverviewStats,
  fetchCoreTeamRequests,
  fetchCurrentUser,
  fetchEvents,
  logoutUser,
  rejectCoreTeamRequest,
  type AdminOverviewStats,
  type AdminStatsPeriod,
  type AuthUser,
  type CommunityEventItem,
  type CoreTeamRequestItem,
} from "@/lib/auth";
import {
  DEF,
  EV_TYPES,
  ICONS,
  RANGES,
  REGS,
  ROUTES,
} from "./data";
import type {
  AdminEvent,
  AdminRoute,
  AdminState,
  Badge,
  GalleryUpload,
  Member,
  MenuItemEntry,
  MenuState,
  ModalConfig,
  Product,
  ToastItem,
} from "./types";
import { certPNG, csvRows, downloadFile, fmtDate, fmtStatDisplay, fmtTime, nf, uid } from "./utils";
import { SvgSymbols } from "./components/SvgSymbols";
import { Sidebar } from "./components/Sidebar";
import { Topbar } from "./components/Topbar";
import { MenuPopover } from "./components/MenuPopover";
import { ModalDialog } from "./components/ModalDialog";
import { ToastContainer } from "./components/ToastContainer";
import { OverviewView } from "./views/OverviewView";
import { CommunityView } from "./views/CommunityView";
import { EventsView } from "./views/EventsView";
import { RegistrationsView } from "./views/RegistrationsView";
import { GalleryView } from "./views/GalleryView";
import { AchievementsView } from "./views/AchievementsView";
import { CertificatesView } from "./views/CertificatesView";
import { RewardsView } from "./views/RewardsView";
import { WebsiteView } from "./views/WebsiteView";
import { SettingsView } from "./views/SettingsView";

gsap.registerPlugin(ScrollTrigger);

function loadState(): AdminState {
  const base: AdminState = JSON.parse(JSON.stringify(DEF));
  if (typeof window === "undefined") return base;
  try {
    const saved = JSON.parse(localStorage.getItem("gdg-admin") || "{}");
    for (const k in saved) {
      if (Object.prototype.hasOwnProperty.call(saved, k)) {
        (base as unknown as Record<string, unknown>)[k] = saved[k];
      }
    }
    const rawRange: unknown = (base as unknown as Record<string, unknown>).range;
    if (rawRange === 90 || rawRange === "year") {
      base.range = "year";
    } else if (rawRange === "lifetime") {
      base.range = "lifetime";
    } else {
      base.range = "month";
    }
  } catch {
    // ignore storage parse failure
  }
  return base;
}

function saveState(next: AdminState): void {
  try {
    localStorage.setItem("gdg-admin", JSON.stringify(next));
  } catch {
    // ignore storage write failure
  }
}

function apiEventToAdminEvent(ev: CommunityEventItem): AdminEvent {
  const dt = new Date(ev.eventDate);
  const dateLabel = Number.isNaN(dt.getTime())
    ? "TBA"
    : dt.toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" });
  const timeLabel = ev.eventTime
    ? fmtTime(ev.eventTime)
    : Number.isNaN(dt.getTime())
      ? "TBA"
      : dt.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true });
  return {
    id: ev.id,
    t: ev.title,
    sub: [ev.coreTeamDomain, ev.category].filter(Boolean).join(" · ") || ev.category,
    type: ev.category || "Workshop",
    date: dateLabel,
    time: timeLabel,
    st: ev.status.toUpperCase() === "PAST" ? "Past" : "Upcoming",
  };
}

function routeFromHash(): AdminRoute {
  if (typeof window === "undefined") return "overview";
  const h = (window.location.hash || "").replace(/^#\/?/, "") as AdminRoute;
  if (h === "team") return "community";
  return ROUTES[h] ? h : "overview";
}

export default function AdminDashboard() {
  const [state, setState] = useState<AdminState>(DEF);
  const [hydrated, setHydrated] = useState(false);
  const [authReady, setAuthReady] = useState(false);
  const [signingOut, setSigningOut] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("dark");
  const [cur, setCur] = useState<AdminRoute>("overview");
  const [drawerOpen, setDrawerOpen] = useState(false);

  // View sub-state
  const [growthKey, setGrowthKey] = useState<"year" | "last">("year");
  const [donKey, setDonKey] = useState<"month" | "last">("month");
  const [evTab, setEvTab] = useState("all");
  const [evPage, setEvPage] = useState(1);
  const [mq, setMq] = useState("");
  const [mSort, setMSort] = useState<"n" | "e" | "r" | "j" | "s">("j");
  const [mDir, setMDir] = useState<1 | -1>(-1);
  const [mRole, setMRole] = useState("all");
  const [regTab, setRegTab] = useState("all");
  const [achTab, setAchTab] = useState("badges");
  const [certTab, setCertTab] = useState("issued");
  const [storeTab, setStoreTab] = useState("store");
  const [setTab, setSetTab] = useState("general");
  const [galleryUp, setGalleryUp] = useState<GalleryUpload[]>([]);
  const [logoUrl, setLogoUrl] = useState<string | null>(null);

  // UI overlays & signals
  const [searchQuery, setSearchQuery] = useState("");
  const [menu, setMenu] = useState<MenuState | null>(null);
  const [modal, setModal] = useState<ModalConfig | null>(null);
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const [growthSignal, setGrowthSignal] = useState(0);
  const [donutSignal, setDonutSignal] = useState(0);
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);
  const [coreTeamRequests, setCoreTeamRequests] = useState<CoreTeamRequestItem[]>([]);
  const [overviewStats, setOverviewStats] = useState<AdminOverviewStats | null>(null);
  const [busyRequestId, setBusyRequestId] = useState<string | null>(null);
  const router = useRouter();

  const searchInputRef = useRef<HTMLInputElement>(null);
  const fileInRef = useRef<HTMLInputElement>(null);
  const fileCbRef = useRef<((files: File[]) => void) | null>(null);
  const viewKillRef = useRef<(() => void) | null>(null);
  const bootedRef = useRef(false);
  const drawerOpenRef = useRef(false);
  const curRef = useRef<AdminRoute>("overview");
  const countTweensRef = useRef<WeakMap<HTMLElement, gsap.core.Tween>>(new WeakMap());

  useEffect(() => {
    curRef.current = cur;
    drawerOpenRef.current = drawerOpen;
  }, [cur, drawerOpen]);

  const updateState = useCallback((updater: (prev: AdminState) => AdminState) => {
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
    }, 3200);
  }, []);

  const addAct = useCallback(
    (ic: string, c: string, t: string) => {
      updateState((prev) => ({
        ...prev,
        acts: [{ id: uid(), ic, c, t, ago: "Just now", un: true }, ...prev.acts].slice(0, 12),
        read: false,
      }));
    },
    [updateState]
  );

  // Hydrate theme & local state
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
    const initialRoute = routeFromHash();
    curRef.current = initialRoute;
    document.title = `${ROUTES[initialRoute]} · GDG Admin`;

    queueMicrotask(() => {
      setTheme(resolvedTheme);
      setState(loaded);
      setCur(initialRoute);
      setHydrated(true);
    });

    return () => {
      root.classList.remove("pre", "sb-collapsed", "fade");
    };
  }, []);

  useEffect(() => {
    let cancelled = false;
    fetchCurrentUser()
      .then((user) => {
        if (cancelled) return;
        if (!user) {
          router.replace("/login?role=admin");
          return;
        }
        if (user.role === "PARTICIPANT") {
          router.replace("/user");
          return;
        }
        if (user.role === "CORE_TEAM") {
          router.replace("/core-team");
          return;
        }
        setCurrentUser(user);
        setAuthReady(true);
      })
      .catch(() => {
        // ignore transient network failure
        if (!cancelled) setAuthReady(true);
      });
    return () => {
      cancelled = true;
    };
  }, [router]);

  const handleCoreTeamDecision = useCallback(
    async (userId: string, decision: "approve" | "reject") => {
      setBusyRequestId(userId);
      try {
        const updated =
          decision === "approve"
            ? await approveCoreTeamRequest(userId)
            : await rejectCoreTeamRequest(userId);
        setCoreTeamRequests((prev) =>
          prev.map((item) => (item.id === userId ? updated : item))
        );
        addAct(
          decision === "approve" ? "check" : "x",
          decision === "approve" ? "green" : "red",
          `${decision === "approve" ? "Accepted" : "Rejected"} Core Team: ${updated.fullName}`
        );
        toast(
          decision === "approve"
            ? `${updated.fullName} accepted as Core Team!`
            : `${updated.fullName} request rejected.`
        );
      } catch (err) {
        toast(
          err instanceof Error
            ? err.message
            : `Failed to ${decision} Core Team request.`
        );
      } finally {
        setBusyRequestId(null);
      }
    },
    [addAct, toast]
  );

  const handleDeleteCoreTeam = useCallback(
    async (userId: string) => {
      setBusyRequestId(userId);
      try {
        await deleteCoreTeamMember(userId);
        const removed = coreTeamRequests.find((x) => x.id === userId);
        setCoreTeamRequests((prev) => prev.filter((item) => item.id !== userId));
        addAct(
          "x",
          "red",
          `Removed Core Team member: ${removed?.fullName || userId}`
        );
        toast(
          removed
            ? `${removed.fullName} removed from Core Team.`
            : "Core Team member removed."
        );
      } catch (err) {
        toast(
          err instanceof Error
            ? err.message
            : "Failed to remove Core Team member."
        );
      } finally {
        setBusyRequestId(null);
      }
    },
    [addAct, coreTeamRequests, toast]
  );

  const handleAdminLogout = useCallback(async () => {
    setSigningOut(true);
    try {
      await logoutUser();
    } catch {
      // ignore network errors on logout
    }
    router.push("/login?role=admin");
  }, [router]);

  useEffect(() => {
    if (currentUser?.role !== "ADMIN") return;
    let cancelled = false;
    const syncRequests = () => {
      fetchCoreTeamRequests()
        .then((items) => {
          if (!cancelled) setCoreTeamRequests(items);
        })
        .catch(() => {
          // ignore transient failure
        });
    };
    syncRequests();
    const interval = window.setInterval(syncRequests, 5000);
    return () => {
      cancelled = true;
      window.clearInterval(interval);
    };
  }, [currentUser]);

  useEffect(() => {
    if (currentUser?.role !== "ADMIN") return;
    let cancelled = false;
    fetchAdminOverviewStats(state.range)
      .then((stats) => {
        if (cancelled) return;
        setOverviewStats(stats);
        requestAnimationFrame(() => {
          const map: Record<string, number> = {
            comm: stats.totalCommunity,
            events: stats.eventsConducted,
            regs: stats.totalRegistrations,
            certs: stats.certificatesIssued,
          };
          document.querySelectorAll<HTMLElement>("[data-stat]").forEach((el) => {
            const k = el.dataset.stat || "";
            if (!(k in map)) return;
            countTweensRef.current.get(el)?.kill();
            el.textContent = fmtStatDisplay(map[k], { fmt: el.dataset.fmt });
          });
        });
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser, state.range]);

  useEffect(() => {
    if (currentUser?.role !== "ADMIN") return;
    let cancelled = false;
    fetchEvents()
      .then((res) => {
        if (cancelled || !res?.events) return;
        const mapped = res.events.map(apiEventToAdminEvent);
        updateState((prev) => ({ ...prev, events: mapped }));
      })
      .catch(() => {});
    return () => {
      cancelled = true;
    };
  }, [currentUser, updateState]);

  const pendingCoreRequests = coreTeamRequests.filter(
    (r) => r.status === "PENDING"
  );
  const unread =
    pendingCoreRequests.length > 0 ||
    (!state.read && state.acts.some((a) => a.un));

  // Helpers for GSAP animations
  const isAnim = () => !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isMobile = () => window.matchMedia("(max-width: 860px)").matches;

  const countAnim = useCallback((el: HTMLElement, dur = 1.6, ease = "power3.out") => {
    countTweensRef.current.get(el)?.kill();
    const target = Number(el.dataset.count) || 0;
    const fmtMode = el.dataset.fmt;
    const comma = Boolean(el.dataset.comma);
    const suf = el.dataset.suf || "";
    const dec = Number(el.dataset.dec) || 0;
    const o = { v: 0 };
    el.textContent = fmtStatDisplay(0, { fmt: fmtMode, comma, suf, dec });
    const tween = gsap.to(o, {
      v: target,
      duration: dur,
      ease,
      onUpdate: () => {
        el.textContent = fmtStatDisplay(o.v, { fmt: fmtMode, comma, suf, dec });
      },
    });
    countTweensRef.current.set(el, tween);
    return tween;
  }, []);

  const listAnim = useCallback(
    (selector: string, scopeEl: HTMLElement | null) => {
      if (!scopeEl) return;
      if (!isAnim()) {
        scopeEl.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
          el.textContent = fmtStatDisplay(Number(el.dataset.count) || 0, {
            fmt: el.dataset.fmt,
            comma: Boolean(el.dataset.comma),
            suf: el.dataset.suf,
            dec: Number(el.dataset.dec) || 0,
          });
        });
        return;
      }
      const items = Array.from(scopeEl.querySelectorAll<HTMLElement>(selector));
      if (items.length) {
        gsap.from(items, {
          y: 14,
          opacity: 0,
          duration: 0.7,
          stagger: 0.05,
          ease: "expo.out",
          clearProps: "transform,opacity",
        });
      }
      scopeEl.querySelectorAll<HTMLElement>("[data-count]").forEach((el) => {
        countAnim(el, 1.1);
      });
      const pf = scopeEl.querySelectorAll(".pfill");
      if (pf.length) {
        gsap.from(pf, {
          scaleX: 0,
          transformOrigin: "0 50%",
          duration: 1.1,
          stagger: 0.05,
          ease: "expo.out",
          clearProps: "transform",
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

  // Build view GSAP timelines
  const runViewEntrance = useCallback(
    (viewName: AdminRoute, first: boolean) => {
      const v = document.querySelector<HTMLElement>(`.view[data-view="${viewName}"]`);
      if (!v) return;
      if (viewKillRef.current) viewKillRef.current();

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
            headEl.querySelectorAll(".ph-actions > *"),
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
        if (kind === "stat") {
          tl.from(c.querySelectorAll(".tile"), { scale: 0, rotation: -35, duration: 1, ease: "back.out(2)" }, 0.1)
            .from(c.querySelectorAll(".v > *"), { y: 12, opacity: 0, duration: 0.9, stagger: 0.06 }, 0.2)
            .from(c.querySelectorAll(".pill"), { scale: 0.5, opacity: 0, duration: 0.9, ease: "back.out(2.5)" }, 0.5);
        } else if (kind === "growth") {
          animHead(c, tl, 0.05);
          tl.add(() => setGrowthSignal((n) => n + 1), 0.35);
        } else if (kind === "donut") {
          animHead(c, tl, 0.05);
          tl.add(() => setDonutSignal((n) => n + 1), 0.3)
            .from(c.querySelectorAll(".lg-row"), { x: 16, opacity: 0, duration: 0.9, stagger: 0.08 }, 0.4)
            .from(c.querySelectorAll(".cap"), { opacity: 0, y: 8, duration: 0.8 }, 0.8);
        } else if (kind === "promo") {
          tl.from(c.querySelectorAll("[data-s]"), { y: 16, opacity: 0, duration: 1, stagger: 0.08 }, 0.2).from(
            c.querySelectorAll(".lg"),
            { scale: 0.6, opacity: 0, rotation: -12, duration: 1.4, ease: "back.out(1.6)" },
            0.2
          );
        } else {
          animHead(c, tl, 0.05);
          tl.from(c.querySelectorAll("[data-s]"), { y: 16, opacity: 0, duration: 1, stagger: 0.07 }, 0.15)
            .from(c.querySelectorAll(".row-i"), { y: 14, opacity: 0, duration: 0.9, stagger: 0.05 }, 0.2)
            .from(c.querySelectorAll(".pop"), { scale: 0, rotation: -22, duration: 1.1, ease: "back.out(2)", stagger: 0.07 }, 0.22)
            .from(c.querySelectorAll(".pfill"), { scaleX: 0, transformOrigin: "0 50%", duration: 1.4, stagger: 0.05 }, 0.45)
            .from(c.querySelectorAll(".mbars i"), { scaleY: 0, transformOrigin: "50% 100%", duration: 1.2, stagger: 0.07 }, 0.35);
          drawPaths(tl, c.querySelectorAll<SVGGeometryElement>(".gp"), 0.3, 1.2);
        }

        c.querySelectorAll<HTMLElement>("[data-count]").forEach((el, i) => {
          if (el.closest("#donutRing") || el.dataset.stat) return;
          tl.add(countAnim(el, 1.6), 0.35 + i * 0.06);
        });
        c._tl = tl;
        tls.push(tl);
      });

      const playBatch = (batch: Element[], isFirst: boolean) => {
        batch.forEach((node, i) => {
          const c = node as HTMLElement & { _tl?: gsap.core.Timeline; _played?: boolean };
          gsap.delayedCall((isFirst ? 0.35 : 0.08) + i * 0.08, () => {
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
    const w = on ? "78px" : "252px";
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
        stagger: 0.035,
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

  // Navigation
  const go = useCallback(
    (name: AdminRoute) => {
      const targetRoute: AdminRoute = ROUTES[name] ? name : "overview";
      if (targetRoute === curRef.current) {
        closeDrawer();
        return;
      }
      const outEl = document.querySelector<HTMLElement>(`.view[data-view="${curRef.current}"]`);
      if (window.location.hash !== `#/${targetRoute}`) {
        try {
          window.history.pushState(null, "", `#/${targetRoute}`);
        } catch {
          window.location.hash = `#/${targetRoute}`;
        }
      }
      closeDrawer();
      setMenu(null);
      setSearchQuery("");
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
            document.title = `${ROUTES[targetRoute]} · GDG Admin`;
            requestAnimationFrame(() => runViewEntrance(targetRoute, false));
          },
        });
      } else {
        setCur(targetRoute);
        window.scrollTo(0, 0);
        document.title = `${ROUTES[targetRoute]} · GDG Admin`;
        requestAnimationFrame(() => runViewEntrance(targetRoute, false));
      }
    },
    [closeDrawer, runViewEntrance]
  );

  // One-time GSAP chrome boot & global pointer interactions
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
      .from(".nav a", { x: -18, opacity: 0, duration: 0.9, stagger: 0.04 }, 0.35)
      .from(".ind", { scaleY: 0, opacity: 0, duration: 0.8 }, 0.75)
      .from(".side-foot > *", { y: 18, opacity: 0, duration: 1, stagger: 0.08 }, 0.7)
      .from(".menu-btn", { scale: 0, duration: 0.8, ease: "back.out(2.5)" }, 0.2)
      .from(".search", { y: -16, opacity: 0, duration: 1 }, 0.15)
      .from(".actions > *", { y: -16, opacity: 0, duration: 0.9, stagger: 0.07 }, 0.25);

    runViewEntrance(curRef.current, true);
    root.classList.remove("pre");

    if (!reduce) {
      gsap.to("#dpulse", { scale: 2.8, opacity: 0, duration: 2, ease: "power2.out", repeat: -1, repeatDelay: 0.6, delay: 2.5 });
    }

    const onHash = () => go(routeFromHash());
    const onResize = () => syncDrawer();
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      } else if (e.key === "Escape") {
        closeDrawer();
        setMenu(null);
      }
    };
    window.addEventListener("hashchange", onHash);
    window.addEventListener("popstate", onHash);
    window.addEventListener("resize", onResize);
    document.addEventListener("keydown", onKeyDown);

    // Press & magnetic & hover micro-interactions
    const PRESS = ".btn, .ibtn, .select, .tabs button, .sw, .xpbtn, .pg button, .chk, .qa-i";
    const onPointerDown = (e: PointerEvent) => {
      const b = (e.target as HTMLElement | null)?.closest(PRESS);
      if (b) gsap.to(b, { scale: 0.96, duration: 0.18, ease: "power2.out", overwrite: "auto" });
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
      const MAG = ".btn, .ibtn";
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
        (s) => gsap.to(s.querySelectorAll(".tile"), { rotation: 8, scale: 1.1, duration: 0.6, ease: "back.out(2)", overwrite: "auto" }),
        (s) => gsap.to(s.querySelectorAll(".tile"), { rotation: 0, scale: 1, duration: 0.6, overwrite: "auto" })
      );
      hv(
        ".qa-i",
        (r) => {
          gsap.to(r, { x: 4, duration: 0.5, overwrite: "auto" });
          gsap.to(r.querySelectorAll(".tile"), { scale: 1.12, rotation: -6, duration: 0.6, ease: "back.out(2)", overwrite: "auto" });
        },
        (r) => {
          gsap.to(r, { x: 0, duration: 0.6, overwrite: "auto" });
          gsap.to(r.querySelectorAll(".tile"), { scale: 1, rotation: 0, duration: 0.6, overwrite: "auto" });
        }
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
        ".bcard, .certc, .pcard, .album",
        (c) => {
          gsap.to(c, { y: -4, duration: 0.5, overwrite: "auto" });
          gsap.to(c.querySelectorAll(".tile, .paper, .art svg, .cover svg"), {
            scale: 1.07,
            duration: 0.7,
            ease: "power3.out",
            overwrite: "auto",
          });
        },
        (c) => {
          gsap.to(c, { y: 0, duration: 0.6, overwrite: "auto" });
          gsap.to(c.querySelectorAll(".tile, .paper, .art svg, .cover svg"), {
            scale: 1,
            duration: 0.7,
            overwrite: "auto",
          });
        }
      );
      hv(
        ".ev-row",
        (r) => gsap.to(r, { x: 4, duration: 0.5, overwrite: "auto" }),
        (r) => gsap.to(r, { x: 0, duration: 0.6, overwrite: "auto" })
      );
    }

    const fbTimer = setTimeout(() => {
      root.classList.remove("pre");
    }, 4000);

    return () => {
      clearTimeout(fbTimer);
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

  // Menu helper builders
  const openPickMenu = (
    anchor: HTMLElement,
    opts: Array<[string | number, string]>,
    currentVal: string | number,
    onPick: (val: string, label: string) => void,
    alignLeft = false
  ) => {
    if (menu && menu.anchor === anchor) {
      setMenu(null);
      return;
    }
    const r = anchor.getBoundingClientRect();
    setMenu({
      anchor,
      left: alignLeft ? r.left : r.right - 190,
      top: r.bottom + 8,
      origin: alignLeft ? "top left" : "top right",
      content: {
        kind: "list",
        items: opts.map(([val, label]) => ({
          l: label,
          sel: val == currentVal,
          fn: () => onPick(String(val), label),
        })),
      },
    });
  };

  const openActionMenu = (anchor: HTMLElement, items: MenuItemEntry[]) => {
    if (menu && menu.anchor === anchor) {
      setMenu(null);
      return;
    }
    const r = anchor.getBoundingClientRect();
    setMenu({
      anchor,
      left: r.right - 190,
      top: r.bottom + 8,
      origin: "top right",
      content: { kind: "list", items },
    });
  };

  // Theme switch handler with View Transition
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
      const rad = Math.hypot(Math.max(x, window.innerWidth - x), Math.max(y, window.innerHeight - y));
      const vt = docWithVT.startViewTransition(() => apply(nextTheme));
      vt.ready.then(() => {
        root.animate(
          { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${rad}px at ${x}px ${y}px)`] },
          { duration: 750, easing: "cubic-bezier(.65,0,.35,1)", pseudoElement: "::view-transition-new(root)" }
        );
      });
    } else {
      root.classList.add("fade");
      apply(nextTheme);
      setTimeout(() => root.classList.remove("fade"), 450);
    }
  };

  // File picker helper
  const pickFile = (accept: string, multiple: boolean, cb: (files: File[]) => void) => {
    const inp = fileInRef.current;
    if (!inp) return;
    inp.value = "";
    inp.accept = accept;
    inp.multiple = multiple;
    fileCbRef.current = cb;
    inp.click();
  };

  const processFile = (kind: "bulk" | "tpl", files: File[]) => {
    const f = files[0];
    if (!f) return;
    if (kind === "bulk") {
      const done = (n: number) => {
        const added = Array.from({ length: Math.min(n, 3) }, () => ({
          id: uid(),
          t: "Bulk issue · " + f.name.replace(/\.[^.]+$/, ""),
          d: fmtDate(new Date().toISOString().slice(0, 10)),
        }));
        updateState((prev) => ({
          ...prev,
          certs: [...added, ...prev.certs],
        }));
        addAct("cert", "green", `${n} certificates queued from ${f.name}`);
        toast(`${n} participants found in ${f.name}`);
        requestAnimationFrame(() => listAnim(".row-i", document.getElementById("certBody")));
      };
      if (/\.csv$/i.test(f.name)) {
        const rd = new FileReader();
        rd.onload = () => {
          const text = String(rd.result || "");
          done(Math.max(1, text.split(/\r?\n/).filter(Boolean).length - 1));
        };
        rd.readAsText(f);
      } else {
        done(1);
      }
    } else {
      updateState((prev) => ({
        ...prev,
        tpls: [...prev.tpls, { id: uid(), n: f.name, s: "Uploaded just now" }],
      }));
      toast(`Template “${f.name}” uploaded`);
      requestAnimationFrame(() => listAnim(".row-i", document.getElementById("certBody")));
    }
  };

  // Modals
  const openEventForm = (ev?: AdminEvent) => {
    const isNew = !ev;
    setMenu(null);
    setModal({
      title: isNew ? "Create Event" : "Edit Event",
      sub: "Create and manage community events.",
      submit: isNew ? "Create Event" : "Save Changes",
      fields: [
        { id: "t", label: "Event title", req: true, value: ev ? ev.t : "", ph: "e.g. Flutter Forward" },
        { id: "sub", label: "Description", value: ev ? ev.sub : "", ph: "Workshop & Hands-on Session" },
        { id: "type", label: "Type", type: "select", options: EV_TYPES, value: ev ? ev.type : "Workshop", half: true },
        { id: "date", label: "Date", type: "date", req: true, half: true },
        { id: "time", label: "Time", type: "time", value: "16:00", half: true },
      ],
      onSubmit: (v) => {
        const d = fmtDate(v.date);
        const tm = fmtTime(v.time);
        if (isNew) {
          updateState((prev) => ({
            ...prev,
            events: [{ id: uid(), t: v.t, sub: v.sub || v.type, type: v.type, date: d, time: tm, st: "Upcoming" }, ...prev.events],
          }));
          addAct("cal", "ind", `New event created: ${v.t}`);
          toast("Event created");
        } else {
          updateState((prev) => ({
            ...prev,
            events: prev.events.map((item) =>
              item.id === ev.id ? { ...item, t: v.t, sub: v.sub || item.sub, type: v.type, date: d, time: tm } : item
            ),
          }));
          toast("Event updated");
        }
      },
    });
  };

  const openQuickActionModal = (q: "event" | "cert" | "badge" | "ann" | "notif") => {
    if (q === "event") {
      openEventForm();
      return;
    }
    setMenu(null);
    const memberOpts: Array<[string, string]> = state.members.map((m) => [m.id, m.n]);
    if (q === "cert") {
      setModal({
        title: "Issue Certificate",
        sub: "Generate a certificate for a member.",
        submit: "Issue",
        fields: [
          { id: "m", label: "Member", type: "select", options: memberOpts },
          { id: "e", label: "Event", type: "select", options: state.events.map((e) => [e.id, e.t]) },
        ],
        onSubmit: (v) => {
          const m = state.members.find((x) => x.id === v.m);
          const ev = state.events.find((x) => x.id === v.e);
          if (!m || !ev) return;
          updateState((prev) => ({
            ...prev,
            certs: [{ id: uid(), t: ev.t, d: fmtDate(new Date().toISOString().slice(0, 10)) }, ...prev.certs],
          }));
          addAct("cert", "green", `Certificate issued to ${m.n}`);
          toast(`Certificate issued to ${m.n}`);
        },
      });
    } else if (q === "badge") {
      setModal({
        title: "Award Badge",
        sub: "Recognise a member and grant XP.",
        submit: "Award",
        fields: [
          { id: "m", label: "Member", type: "select", options: memberOpts },
          { id: "b", label: "Badge", type: "select", options: state.badges.map((b) => [b.id, `${b.n} (${nf(b.xp)} XP)`]) },
        ],
        onSubmit: (v) => {
          const m = state.members.find((x) => x.id === v.m);
          const b = state.badges.find((x) => x.id === v.b);
          if (!m || !b) return;
          updateState((prev) => ({
            ...prev,
            members: prev.members.map((x) => (x.id === m.id ? { ...x, xp: x.xp + b.xp } : x)),
          }));
          addAct("star", "yellow", `Badge awarded: ${b.n} to ${m.n}`);
          toast(`${b.n} awarded to ${m.n}`);
        },
      });
    } else if (q === "ann") {
      setModal({
        title: "Add Announcement",
        sub: "Shown on the public website.",
        submit: "Post",
        fields: [
          { id: "t", label: "Title", req: true, ph: "e.g. Registrations open for Hackathon 2026" },
          { id: "m", label: "Message", type: "textarea", ph: "Write a short message…" },
        ],
        onSubmit: (v) => {
          updateState((prev) => ({
            ...prev,
            ann: [{ id: uid(), t: v.t, m: v.m, ago: "Just now" }, ...prev.ann],
          }));
          addAct("mega", "red", `Announcement posted: ${v.t}`);
          toast("Announcement posted");
        },
      });
    } else if (q === "notif") {
      setModal({
        title: "Send Notification",
        sub: "Notify your community instantly.",
        submit: "Send",
        fields: [
          {
            id: "a",
            label: "Audience",
            type: "select",
            options: [
              ["All members", "All members"],
              ["Active members", "Active members"],
              ["Admins & moderators", "Admins & moderators"],
            ],
          },
          { id: "m", label: "Message", type: "textarea", req: true, ph: "What do you want to say?" },
        ],
        onSubmit: (v) => {
          addAct("bell", "blue", `Notification sent to ${v.a}`);
          toast(`Notification sent to ${v.a}`);
        },
      });
    }
  };

  const openBadgeModal = (b?: Badge) => {
    const isNew = !b;
    setMenu(null);
    setModal({
      title: isNew ? "Create Badge" : "Edit Badge",
      sub: "Create and manage badges & XP.",
      submit: isNew ? "Create Badge" : "Save",
      fields: [
        { id: "n", label: "Badge name", req: true, value: b ? b.n : "", ph: "e.g. Open Source Hero" },
        { id: "xp", label: "XP reward", type: "number", req: true, value: b ? b.xp : "500", half: true },
        { id: "ic", label: "Icon", type: "select", options: ICONS, value: b ? b.ic : "star", half: true },
      ],
      onSubmit: (v) => {
        const cMap: Record<string, string> = {
          code: "blue",
          star: "yellow",
          users: "green",
          bolt: "red",
          trophy: "purple",
          rocket: "blue",
        };
        const c = cMap[v.ic] || "blue";
        if (isNew) {
          updateState((prev) => ({
            ...prev,
            badges: [...prev.badges, { id: uid(), n: v.n, xp: +v.xp || 0, ic: v.ic, c }],
          }));
          toast("Badge created");
        } else {
          updateState((prev) => ({
            ...prev,
            badges: prev.badges.map((item) =>
              item.id === b.id ? { ...item, n: v.n, xp: +v.xp || 0, ic: v.ic, c } : item
            ),
          }));
          toast("Badge updated");
        }
      },
    });
  };

  const openProductModal = (p?: Product) => {
    const isNew = !p;
    setMenu(null);
    setModal({
      title: isNew ? "Add Product" : p.n,
      sub: isNew ? "Add an item to the rewards store." : "Update the XP price for this item.",
      submit: isNew ? "Add Product" : "Save",
      previewArt: isNew ? undefined : p.art,
      fields: [
        { id: "n", label: "Product name", req: true, value: p ? p.n : "", ph: "e.g. GDG Notebook" },
        { id: "xp", label: "XP cost", type: "number", req: true, value: p ? p.xp : "500" },
      ],
      onSubmit: (v) => {
        if (isNew) {
          updateState((prev) => ({
            ...prev,
            products: [...prev.products, { id: uid(), n: v.n, xp: +v.xp || 0, art: "stickers" }],
          }));
          toast("Product added");
        } else {
          updateState((prev) => ({
            ...prev,
            products: prev.products.map((item) =>
              item.id === p.id ? { ...item, n: v.n, xp: +v.xp || 0 } : item
            ),
          }));
          toast("Product updated");
        }
      },
    });
  };

  const openInviteModal = () => {
    setMenu(null);
    setModal({
      title: "Invite Members",
      sub: "Send an invite to join GDG on Campus NSEC.",
      submit: "Send Invite",
      fields: [
        { id: "n", label: "Full name", req: true, ph: "e.g. Meera Iyer" },
        { id: "e", label: "Email", type: "email", req: true, ph: "name@nsec.ac.in" },
        {
          id: "r",
          label: "Role",
          type: "select",
          options: [
            ["Member", "Member"],
            ["Moderator", "Moderator"],
            ["Admin", "Admin"],
          ],
        },
      ],
      onSubmit: (v) => {
        if (!v.e.includes("@")) {
          toast("Enter a valid email");
          return false;
        }
        updateState((prev) => ({
          ...prev,
          members: [
            {
              id: uid(),
              n: v.n,
              e: v.e,
              r: v.r as Member["r"],
              j: fmtDate(new Date().toISOString().slice(0, 10)),
              s: "Pending",
              xp: 0,
            },
            ...prev.members,
          ],
        }));
        addAct("users", "blue", `New member joined • ${v.n}`);
        toast(`Invite sent to ${v.e}`);
      },
    });
  };

  // Search popover
  const handleSearchChange = (q: string, anchor: HTMLElement | null) => {
    setSearchQuery(q);
    const trimmed = q.trim().toLowerCase();
    if (!trimmed || !anchor) {
      setMenu(null);
      return;
    }
    const items: MenuItemEntry[] = [];
    (Object.keys(ROUTES) as AdminRoute[]).forEach((k) => {
      if (ROUTES[k].toLowerCase().includes(trimmed)) {
        items.push({ l: ROUTES[k], ic: "arrow", fn: () => go(k) });
      }
    });
    state.members.forEach((m) => {
      if ((m.n + m.e).toLowerCase().includes(trimmed)) {
        items.push({
          l: `${m.n} · member`,
          ic: "user",
          fn: () => {
            go("community");
            setMq(m.n);
          },
        });
      }
    });
    state.events.forEach((ev) => {
      if (ev.t.toLowerCase().includes(trimmed)) {
        items.push({ l: `${ev.t} · event`, ic: "cal", fn: () => go("events") });
      }
    });
    const sliced = items.slice(0, 7);
    const r = anchor.getBoundingClientRect();
    setMenu({
      anchor: null,
      left: r.left,
      top: r.bottom + 8,
      origin: "top left",
      width: Math.min(anchor.offsetWidth, 420),
      content: { kind: "list", items: sliced, emptyText: "No results" },
    });
  };

  const handleSearchEnter = () => {
    if (menu && menu.content.kind === "list" && menu.content.items[0]) {
      const first = menu.content.items[0];
      setMenu(null);
      setSearchQuery("");
      first.fn();
    }
  };

  // Row menus
  const openMemberMenu = (anchor: HTMLButtonElement, m: Member) => {
    openActionMenu(anchor, [
      {
        l: m.r === "Admin" ? "Make member" : "Make admin",
        ic: "team",
        fn: () => {
          const nextRole: Member["r"] = m.r === "Admin" ? "Member" : "Admin";
          updateState((prev) => ({
            ...prev,
            members: prev.members.map((x) => (x.id === m.id ? { ...x, r: nextRole } : x)),
          }));
          toast(`${m.n} is now ${nextRole}`);
        },
      },
      {
        l: m.r === "Moderator" ? "Make member" : "Make moderator",
        ic: "user",
        fn: () => {
          const nextRole: Member["r"] = m.r === "Moderator" ? "Member" : "Moderator";
          updateState((prev) => ({
            ...prev,
            members: prev.members.map((x) => (x.id === m.id ? { ...x, r: nextRole } : x)),
          }));
          toast(`${m.n} is now ${nextRole}`);
        },
      },
      {
        l: m.s === "Suspended" ? "Activate" : "Suspend",
        ic: "eye",
        fn: () => {
          const nextStatus: Member["s"] = m.s === "Suspended" ? "Active" : "Suspended";
          updateState((prev) => ({
            ...prev,
            members: prev.members.map((x) => (x.id === m.id ? { ...x, s: nextStatus } : x)),
          }));
          toast(`${m.n} ${nextStatus.toLowerCase()}`);
        },
      },
      {
        l: "Remove",
        ic: "trash",
        danger: true,
        hr: true,
        fn: () => {
          updateState((prev) => ({
            ...prev,
            members: prev.members.filter((x) => x.id !== m.id),
          }));
          toast("Member removed");
        },
      },
    ]);
  };

  const openEventMenu = (anchor: HTMLButtonElement, ev: AdminEvent) => {
    openActionMenu(anchor, [
      { l: "Edit", ic: "edit", fn: () => openEventForm(ev) },
      {
        l: ev.st === "Past" ? "Mark as upcoming" : "Mark as past",
        ic: "cal",
        fn: () => {
          const nextSt: AdminEvent["st"] = ev.st === "Past" ? "Upcoming" : "Past";
          updateState((prev) => ({
            ...prev,
            events: prev.events.map((x) => (x.id === ev.id ? { ...x, st: nextSt } : x)),
          }));
          toast("Event updated");
        },
      },
      {
        l: "Duplicate",
        ic: "copy",
        fn: () => {
          updateState((prev) => ({
            ...prev,
            events: [{ ...ev, id: uid(), t: `${ev.t} (copy)`, st: "Upcoming" }, ...prev.events],
          }));
          toast("Event duplicated");
        },
      },
      {
        l: "Delete",
        ic: "trash",
        danger: true,
        hr: true,
        fn: () => {
          updateState((prev) => ({
            ...prev,
            events: prev.events.filter((x) => x.id !== ev.id),
          }));
          toast("Event deleted");
        },
      },
    ]);
  };

  const pendingRewardsCount = state.reds.filter((r) => r.st === "pending").length;
  const upcomingRegsCount = REGS.filter((r) => r[3] === "Registered").length;

  if (!hydrated || !authReady || signingOut) {
    return (
      <div style={{ minHeight: "100vh", background: "var(--bg)", color: "var(--text)" }}>
        <GdgLoader
          size="lg"
          label={signingOut ? "Signing out..." : "Loading Admin Console..."}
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
      <input
        type="file"
        id="fileIn"
        ref={fileInRef}
        hidden
        onChange={() => {
          const inp = fileInRef.current;
          if (inp?.files && inp.files.length && fileCbRef.current) {
            fileCbRef.current(Array.from(inp.files));
          }
        }}
      />

      <div className="app">
        <Sidebar
          currentRoute={cur}
          compact={state.compact}
          drawerOpen={drawerOpen}
          regBadgeCount={upcomingRegsCount}
          rewardBadgeCount={pendingRewardsCount}
          teamBadgeCount={
            currentUser?.role === "ADMIN"
              ? coreTeamRequests.filter((r) => r.status === "PENDING").length
              : 0
          }
          user={currentUser}
          onNavigate={go}
          onToggleCollapse={() => {
            const next = !state.compact;
            updateState((prev) => ({ ...prev, compact: next }));
            applyCollapsed(next, true);
          }}
          onCloseDrawer={closeDrawer}
          onLogout={handleAdminLogout}
        />

        <main className="main">
          <Topbar
            theme={theme}
            unread={unread}
            searchQuery={searchQuery}
            searchInputRef={searchInputRef}
            onSearchChange={handleSearchChange}
            onSearchEnter={handleSearchEnter}
            onOpenDrawer={openDrawer}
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
                  unread,
                  acts: state.acts,
                  pendingCoreRequests,
                  onApproveCoreRequest: (id) => void handleCoreTeamDecision(id, "approve"),
                  onRejectCoreRequest: (id) => void handleCoreTeamDecision(id, "reject"),
                  onMarkRead: () => {
                    updateState((prev) => ({
                      ...prev,
                      read: true,
                      acts: prev.acts.map((x) => ({ ...x, un: false })),
                    }));
                    toast("All caught up");
                  },
                },
              });
            }}
            onAvatarClick={(anchor) =>
              openActionMenu(anchor, [
                { l: "Settings", ic: "gear", fn: () => go("settings") },
                { l: "View community", ic: "users", fn: () => go("community") },
                { l: "Sign out", ic: "logout", hr: true, danger: true, fn: () => void handleAdminLogout() },
              ])
            }
          />

          <OverviewView
            active={cur === "overview"}
            theme={theme}
            range={state.range}
            overviewStats={overviewStats}
            growthKey={growthKey}
            donKey={donKey}
            events={state.events}
            acts={state.acts}
            growthSignal={growthSignal}
            donutSignal={donutSignal}
            pendingCoreRequests={pendingCoreRequests}
            busyRequestId={busyRequestId}
            onApproveCoreRequest={(id) => void handleCoreTeamDecision(id, "approve")}
            onRejectCoreRequest={(id) => void handleCoreTeamDecision(id, "reject")}
            onRangeMenu={(anchor) =>
              openPickMenu(
                anchor,
                [
                  ["month", "Last 1 Month"],
                  ["year", "Last 1 Year"],
                  ["lifetime", "Lifetime"],
                ],
                state.range,
                (v) => {
                  const nextRange = (v === "year" || v === "lifetime" ? v : "month") as AdminStatsPeriod;
                  updateState((prev) => ({ ...prev, range: nextRange }));
                }
              )
            }
            onExportReport={() => {
              const rangeLabel = RANGES[state.range] || "Last 1 Month";
              const rows: Array<Array<string | number>> = [
                ["GDG on Campus NSEC – Report", rangeLabel],
                [],
                ["Metric", "Value", "Growth %"],
                ["Total Community", overviewStats?.totalCommunity ?? 0, `${overviewStats?.communityGrowthPct ?? 0}%`],
                ["Events Conducted", overviewStats?.eventsConducted ?? 0, `${overviewStats?.eventsGrowthPct ?? 0}%`],
                ["Total Registrations", overviewStats?.totalRegistrations ?? 0, `${overviewStats?.registrationsGrowthPct ?? 0}%`],
                ["Certificates Issued", overviewStats?.certificatesIssued ?? 0, `${overviewStats?.certificatesGrowthPct ?? 0}%`],
                [],
                ["Events"],
                ["Title", "Date", "Time", "Status"],
                ...state.events.map((e) => [e.t, e.date, e.time, e.st]),
              ];
              downloadFile("gdg-report.csv", csvRows(rows));
              toast("Report exported");
            }}
            onGrowthMenu={(anchor) =>
              openPickMenu(
                anchor,
                [
                  ["year", "This Year"],
                  ["last", "Last Year"],
                ],
                growthKey,
                (v) => {
                  setGrowthKey(v as "year" | "last");
                  setGrowthSignal((n) => n + 1);
                }
              )
            }
            onDonutMenu={(anchor) =>
              openPickMenu(
                anchor,
                [
                  ["month", "This Month"],
                  ["last", "Last Month"],
                ],
                donKey,
                (v) => {
                  setDonKey(v as "month" | "last");
                  setDonutSignal((n) => n + 1);
                }
              )
            }
            onQuickAction={openQuickActionModal}
            onNavigate={go}
            onBellClick={(anchor) => {
              const r = anchor.getBoundingClientRect();
              setMenu({
                anchor,
                left: r.right - 340,
                top: r.bottom + 8,
                origin: "top right",
                cls: "panel",
                content: {
                  kind: "panel",
                  unread,
                  acts: state.acts,
                  pendingCoreRequests,
                  onApproveCoreRequest: (id) => void handleCoreTeamDecision(id, "approve"),
                  onRejectCoreRequest: (id) => void handleCoreTeamDecision(id, "reject"),
                  onMarkRead: () => {
                    updateState((prev) => ({
                      ...prev,
                      read: true,
                      acts: prev.acts.map((x) => ({ ...x, un: false })),
                    }));
                    toast("All caught up");
                  },
                },
              });
            }}
          />

          <CommunityView
            active={cur === "community"}
            coreTeamRequests={coreTeamRequests}
            busyRequestId={busyRequestId}
            query={mq}
            domainFilter={mRole}
            sortKey={mSort}
            sortDir={mDir}
            onQueryChange={(q) => {
              setMq(q);
              requestAnimationFrame(() => listAnim(".tr", document.getElementById("mtable")));
            }}
            onDomainMenu={(anchor, domains) =>
              openPickMenu(
                anchor,
                [
                  ["all", "All Domains"],
                  ...domains.map((d): [string, string] => [d, d]),
                ],
                mRole,
                (v) => {
                  setMRole(v);
                  requestAnimationFrame(() => listAnim(".tr", document.getElementById("mtable")));
                },
                true
              )
            }
            onSort={(k) => {
              if (mSort === k) setMDir((d) => (d === 1 ? -1 : 1));
              else {
                setMSort(k);
                setMDir(1);
              }
              requestAnimationFrame(() => listAnim(".tr", document.getElementById("mtable")));
            }}
            onExportMembers={() => {
              const verified = coreTeamRequests.filter((r) => r.status === "APPROVED");
              downloadFile(
                "verified-core-team.csv",
                csvRows([
                  ["Name", "Email", "Domain", "Joined", "Status"],
                  ...verified.map((m) => [
                    m.fullName,
                    m.email,
                    m.domain || "General",
                    new Date(m.createdAt).toLocaleDateString("en-US"),
                    "Verified",
                  ]),
                ])
              );
              toast("Verified Core Team exported");
            }}
            onApproveRequest={(userId) => void handleCoreTeamDecision(userId, "approve")}
            onRejectRequest={(userId) => void handleCoreTeamDecision(userId, "reject")}
            onDeleteMember={(userId) => void handleDeleteCoreTeam(userId)}
          />

          <EventsView
            active={cur === "events"}
            events={state.events}
            evTab={evTab}
            evPage={evPage}
            onTabChange={(t) => {
              setEvTab(t);
              setEvPage(1);
              requestAnimationFrame(() => listAnim(".ev-row", document.getElementById("evlist")));
            }}
            onPageChange={(p) => {
              setEvPage(p);
              requestAnimationFrame(() => listAnim(".ev-row", document.getElementById("evlist")));
            }}
            onNewEvent={() => openEventForm()}
            onEventMenu={openEventMenu}
          />

          <RegistrationsView
            active={cur === "registrations"}
            regTab={regTab}
            onTabChange={(t) => {
              setRegTab(t);
              requestAnimationFrame(() => listAnim(".tr", document.getElementById("regtable")));
            }}
            onExportRegs={() => {
              downloadFile("registrations.csv", csvRows([["Member", "Event", "Registered", "Status"], ...REGS]));
              toast("Registrations exported");
            }}
          />

          <GalleryView
            active={cur === "gallery"}
            events={state.events}
            uploads={galleryUp}
            onUploadPhotos={() =>
              pickFile("image/*", true, (fs) => {
                const items = fs.map((f) => ({ name: f.name, src: URL.createObjectURL(f) }));
                setGalleryUp((prev) => [...items, ...prev]);
                toast(`${fs.length} photo${fs.length > 1 ? "s" : ""} added`);
                requestAnimationFrame(() => listAnim(".album", document.getElementById("galBody")));
              })
            }
          />

          <AchievementsView
            active={cur === "achievements"}
            achTab={achTab}
            badges={state.badges}
            members={state.members}
            onTabChange={(t) => {
              setAchTab(t);
              requestAnimationFrame(() => listAnim(".row-i", document.getElementById("achBody")));
            }}
            onNewBadge={() => openBadgeModal()}
            onEditBadge={(b) => openBadgeModal(b)}
            onAdjustXp={(id, d) => {
              const target = state.members.find((m) => m.id === id);
              if (!target) return;
              const prevXp = target.xp;
              const nextXp = Math.max(0, prevXp + d);
              updateState((prev) => ({
                ...prev,
                members: prev.members.map((m) => (m.id === id ? { ...m, xp: nextXp } : m)),
              }));
              const el = document.getElementById(`xp-${id}`);
              if (el && isAnim()) {
                const o = { v: prevXp };
                gsap.to(o, {
                  v: nextXp,
                  duration: 0.6,
                  ease: "power3.out",
                  onUpdate: () => {
                    el.textContent = `${nf(Math.round(o.v))} XP`;
                  },
                });
              }
            }}
          />

          <CertificatesView
            active={cur === "certificates"}
            certTab={certTab}
            certs={state.certs}
            tpls={state.tpls}
            onTabChange={(t) => {
              setCertTab(t);
              requestAnimationFrame(() => listAnim(".row-i", document.getElementById("certBody")));
            }}
            onBulkGenerate={() => pickFile(".csv,.xlsx,.xls", false, (f) => processFile("bulk", f))}
            onDownloadCert={(c) => {
              certPNG(c.t, c.d);
              toast(`Downloading ${c.t}.png`);
            }}
            onProcessDrop={processFile}
            onPickDrop={(kind) =>
              pickFile(kind === "bulk" ? ".csv,.xlsx,.xls" : "image/*,.pdf", false, (f) => processFile(kind, f))
            }
          />

          <RewardsView
            active={cur === "rewards"}
            storeTab={storeTab}
            products={state.products}
            reds={state.reds}
            onTabChange={(t) => {
              setStoreTab(t);
              requestAnimationFrame(() => listAnim(".row-i", document.getElementById("storeBody")));
            }}
            onAddProduct={() => openProductModal()}
            onEditProduct={(p) => openProductModal(p)}
            onRedemptionAction={(id, decision) => {
              const r = state.reds.find((x) => x.id === id);
              if (!r) return;
              updateState((prev) => ({
                ...prev,
                reds: prev.reds.map((x) => (x.id === id ? { ...x, st: decision } : x)),
              }));
              addAct(
                decision === "approved" ? "gift" : "x",
                decision === "approved" ? "green" : "red",
                `Redemption ${decision}: ${r.item} for ${r.who}`
              );
              toast(`Request ${decision}`);
            }}
          />

          <WebsiteView
            active={cur === "website"}
            site={state.site}
            ann={state.ann}
            onToggleSite={(key) =>
              updateState((prev) => ({
                ...prev,
                site: { ...prev.site, [key]: !prev.site[key] },
              }))
            }
            onAddAnnouncement={() => openQuickActionModal("ann")}
          />

          <SettingsView
            active={cur === "settings"}
            setTab={setTab}
            set={state.set}
            perms={state.perms}
            logoUrl={logoUrl}
            onTabChange={(t) => {
              setSetTab(t);
              requestAnimationFrame(() => listAnim(".row-i", document.getElementById("setBody")));
            }}
            onToggleSetting={(key) =>
              updateState((prev) => ({
                ...prev,
                set: { ...prev.set, [key]: !prev.set[key] },
              }))
            }
            onTogglePerm={(permKey, idx) =>
              updateState((prev) => {
                const row = [...prev.perms[permKey]] as [number, number, number];
                row[idx] = row[idx] ? 0 : 1;
                return {
                  ...prev,
                  perms: { ...prev.perms, [permKey]: row },
                };
              })
            }
            onPickLogo={() =>
              pickFile("image/*", false, (fs) => {
                setLogoUrl(URL.createObjectURL(fs[0]));
                toast("Logo updated");
              })
            }
            onSaveSettings={() => toast("Settings saved")}
            onResetAll={() => {
              const resetState: AdminState = JSON.parse(JSON.stringify(DEF));
              setState(resetState);
              saveState(resetState);
              setGalleryUp([]);
              setLogoUrl(null);
              applyCollapsed(false, true);
              toast("Demo data reset");
            }}
          />
        </main>
      </div>

      <MenuPopover menu={menu} onClose={() => setMenu(null)} />
      <ModalDialog modal={modal} onClose={() => setModal(null)} />
    </>
  );
}

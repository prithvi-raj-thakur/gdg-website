"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import type { AuthUser } from "@/lib/auth";
import { NAV_SECTIONS } from "../data";
import type { AdminRoute } from "../types";
import { Icon } from "./SvgSymbols";

interface SidebarProps {
  currentRoute: AdminRoute;
  compact: boolean;
  drawerOpen: boolean;
  regBadgeCount: number;
  rewardBadgeCount: number;
  teamBadgeCount?: number;
  user?: AuthUser | null;
  onNavigate: (route: AdminRoute) => void;
  onToggleCollapse: () => void;
  onCloseDrawer: () => void;
  onLogout: () => void;
}

export function Sidebar({
  currentRoute,
  compact,
  drawerOpen,
  regBadgeCount,
  rewardBadgeCount,
  teamBadgeCount = 0,
  user,
  onNavigate,
  onToggleCollapse,
  onCloseDrawer,
  onLogout,
}: SidebarProps) {
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const sheenRef = useRef<HTMLElement>(null);
  const firstIndRef = useRef(true);

  const lastLogin = new Date().toLocaleDateString("en-GB", {
    day: "numeric",
    month: "short",
    year: "numeric",
  });

  const placeIndicator = (animate: boolean) => {
    const nav = navRef.current;
    const ind = indRef.current;
    if (!nav || !ind) return;
    const activeLink = nav.querySelector("a.active") as HTMLAnchorElement | null;
    if (!activeLink) return;
    const y = activeLink.offsetTop;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (animate && !reduce) {
      gsap.to(ind, { y, duration: 0.6, ease: "power3.out" });
      if (sheenRef.current) {
        gsap.fromTo(sheenRef.current, { x: 0 }, { x: 420, duration: 1.1, delay: 0.12, ease: "power2.inOut" });
      }
    } else {
      gsap.set(ind, { y });
    }
  };

  useLayoutEffect(() => {
    placeIndicator(!firstIndRef.current);
    firstIndRef.current = false;
  }, [currentRoute]);

  useEffect(() => {
    const t = setTimeout(() => placeIndicator(false), 40);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => placeIndicator(false));
    }
    return () => clearTimeout(t);
  }, [compact, drawerOpen]);

  const badgeMap: Partial<Record<AdminRoute, number>> = {
    community: teamBadgeCount,
    registrations: regBadgeCount,
    rewards: rewardBadgeCount,
  };

  return (
    <aside className="sidebar" id="sidebar" aria-label="Admin navigation">
      <div className="brand">
        <svg width="40" height="24" viewBox="0 0 100 60">
          <path className="gp" d="M30 6L8 30" stroke="#ea4335" />
          <path className="gp" d="M8 30l22 24" stroke="#4285f4" />
          <path className="gp" d="M70 6l22 24" stroke="#34a853" />
          <path className="gp" d="M92 30L70 54" stroke="#fbbc04" />
        </svg>
        <div>
          <div className="t">
            GDG <em>ADMIN</em>
          </div>
          <div className="s">on Campus NSEC</div>
        </div>
        <button
          type="button"
          className="collapse"
          id="collapseBtn"
          aria-label="Collapse sidebar"
          onClick={onToggleCollapse}
        >
          <Icon name="chev-l" />
        </button>
      </div>

      <div className="side-scroll">
        <div className="welcome">
          <h2>
            Welcome Back,
            <br />
            {user?.fullName ? user.fullName.split(/\s+/)[0] : "Admin"}
          </h2>
          <p>
            {user?.role === "CORE_TEAM"
              ? `${user.coreTeamDomain || "Core Team"} · Verified`
              : `Last login: ${lastLogin}`}
          </p>
        </div>
        <nav className="nav" id="nav" ref={navRef}>
          <span className="ind" id="ind" ref={indRef}>
            <i className="sheen" ref={sheenRef} />
          </span>
          {NAV_SECTIONS.map(([sectionLabel, items]) => (
            <React.Fragment key={sectionLabel}>
              <div className="nav-label mono">{sectionLabel}</div>
              {items.map(([route, label, icon]) => {
                const badgeCount = badgeMap[route];
                const isActive = currentRoute === route;
                return (
                  <a
                    key={route}
                    href={`#/${route}`}
                    data-route={route}
                    title={label}
                    className={isActive ? "active" : undefined}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(route);
                      onCloseDrawer();
                    }}
                  >
                    <Icon name={icon} />
                    <span className="lb">{label}</span>
                    {badgeCount ? (
                      <span className="nb" data-nb={route}>
                        {badgeCount}
                      </span>
                    ) : null}
                  </a>
                );
              })}
            </React.Fragment>
          ))}
        </nav>
      </div>

      <div className="side-foot">
        <button type="button" className="logout" data-a="logout" onClick={onLogout}>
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
        <div
          className="me-row"
          data-go="settings"
          onClick={() => {
            onNavigate("settings");
            onCloseDrawer();
          }}
        >
          <span className="av">
            {(user?.fullName || "A").charAt(0).toUpperCase()}
          </span>
          <div>
            <b>{user?.fullName || "Admin"}</b>
            <span>
              {user?.role === "CORE_TEAM"
                ? user.coreTeamDomain || "Core Team"
                : "Super Admin"}
            </span>
          </div>
        </div>
      </div>
    </aside>
  );
}

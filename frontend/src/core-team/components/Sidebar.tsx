"use client";

import React, { useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { NAV_ITEMS } from "../data";
import type { CoreRoute } from "../types";
import { Icon } from "./SvgSymbols";

interface SidebarProps {
  cur: CoreRoute;
  firstName: string;
  fullName: string;
  domainName: string;
  initialChar: string;
  drawerOpen: boolean;
  onNavigate: (route: CoreRoute) => void;
  onToggleCollapse: () => void;
  onLogout: () => void;
}

export function Sidebar({
  cur,
  firstName,
  fullName,
  domainName,
  initialChar,
  drawerOpen,
  onNavigate,
  onToggleCollapse,
  onLogout,
}: SidebarProps) {
  const navRef = useRef<HTMLElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const firstPlaceRef = useRef(true);

  useLayoutEffect(() => {
    const nav = navRef.current;
    const ind = indRef.current;
    if (!nav || !ind) return;
    const a = nav.querySelector<HTMLAnchorElement>(`a[data-route="${cur}"]`);
    if (!a) return;
    const animate =
      !firstPlaceRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    firstPlaceRef.current = false;
    if (animate) {
      gsap.to(ind, { y: a.offsetTop, duration: 0.6, ease: "power3.out" });
    } else {
      gsap.set(ind, { y: a.offsetTop });
    }
  }, [cur]);

  return (
    <aside
      className={`sidebar${drawerOpen ? " open" : ""}`}
      id="sidebar"
      aria-label="Core team navigation"
    >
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
          onClick={onToggleCollapse}
        >
          <Icon name="chev-l" />
        </button>
      </div>

      <div className="welcome">
        <h2>
          Welcome Back,
          <br />
          {firstName}
        </h2>
        <p>{domainName} · Verified</p>
      </div>

      <div className="side-scroll">
        <div className="nav-label mono">Core Workspace</div>
        <nav className="nav" id="nav" ref={navRef}>
          <span className="ind" id="ind" ref={indRef} />
          {NAV_ITEMS[0].items.map(([route, label, icon]) => (
            <a
              key={route}
              href={`#/${route}`}
              data-route={route}
              className={cur === route ? "active" : undefined}
              title={label}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(route);
              }}
            >
              <Icon name={icon} />
              <span className="lb">{label}</span>
            </a>
          ))}
          <div className="nav-label mono" style={{ paddingLeft: 12 }}>
            Account
          </div>
          {NAV_ITEMS[1].items.map(([route, label, icon]) => (
            <a
              key={route}
              href={`#/${route}`}
              data-route={route}
              className={cur === route ? "active" : undefined}
              title={label}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(route);
              }}
            >
              <Icon name={icon} />
              <span className="lb">{label}</span>
            </a>
          ))}
        </nav>
      </div>

      <div className="side-foot">
        <button type="button" className="logout" data-a="logout" onClick={onLogout}>
          <Icon name="logout" />
          <span className="lb">Log out</span>
        </button>
        <div className="me-row" onClick={() => onNavigate("profile")}>
          <span className="av">{initialChar}</span>
          <div>
            <b>{fullName}</b>
            <span>{domainName}</span>
          </div>
        </div>
      </div>
    </aside>
  );
}

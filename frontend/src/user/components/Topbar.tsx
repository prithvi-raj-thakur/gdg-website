"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { AuthUser } from "@/lib/auth";
import { ProfileMenuDropdown } from "@/components/ProfileMenuDropdown";
import { ROUTES } from "../data";
import type { UserRoute } from "../types";
import { Icon } from "./SvgSymbols";
import { UserAvatar } from "./UserAvatar";

interface TopbarProps {
  currentRoute: UserRoute;
  theme: "light" | "dark";
  notifEnabled: boolean;
  user?: AuthUser | null;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenDrawer: () => void;
  onThemeChange: (nextTheme: "light" | "dark", btn: HTMLButtonElement) => void;
  onBellClick: (btn: HTMLButtonElement) => void;
  onNavigateProfile: () => void;
  onEditProfile: () => void;
  onLogout: () => void;
}

export function Topbar({
  currentRoute,
  theme,
  notifEnabled,
  user,
  searchInputRef,
  onOpenDrawer,
  onThemeChange,
  onBellClick,
  onNavigateProfile,
  onEditProfile,
  onLogout,
}: TopbarProps) {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lightBtnRef = useRef<HTMLButtonElement>(null);
  const searchBoxRef = useRef<HTMLLabelElement>(null);
  const meBtnRef = useRef<HTMLButtonElement>(null);
  const firstThumbRef = useRef(true);
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useLayoutEffect(() => {
    const thumb = thumbRef.current;
    const btn = lightBtnRef.current;
    if (!thumb || !btn) return;
    const w = parseFloat(getComputedStyle(btn).width) || 34;
    const x = theme === "dark" ? w : 0;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!firstThumbRef.current && !reduce) {
      gsap.to(thumb, { x, duration: 0.5, ease: "power3.out" });
    } else {
      gsap.set(thumb, { x });
    }
    firstThumbRef.current = false;
  }, [theme]);

  useEffect(() => {
    const isMob = () => window.matchMedia("(max-width: 860px)").matches;
    const inp = searchInputRef.current;
    const box = searchBoxRef.current;
    if (!inp || !box) return;
    const onFocus = () => {
      if (!isMob()) gsap.to(box, { maxWidth: 540, duration: 0.7, ease: "power3.out" });
    };
    const onBlur = () => {
      gsap.to(box, { maxWidth: 460, duration: 0.7, ease: "power3.out" });
    };
    inp.addEventListener("focus", onFocus);
    inp.addEventListener("blur", onBlur);
    return () => {
      inp.removeEventListener("focus", onFocus);
      inp.removeEventListener("blur", onBlur);
    };
  }, [searchInputRef]);

  return (
    <header className="topbar">
      <button
        type="button"
        className="ibtn menu-btn"
        id="menuBtn"
        aria-label="Open menu"
        onClick={onOpenDrawer}
      >
        <Icon name="menu" />
      </button>
      <label className="search" ref={searchBoxRef}>
        <Icon name="search" />
        <input ref={searchInputRef} id="search" type="text" placeholder={ROUTES[currentRoute]} />
        <span className="kbd">⌘ K</span>
      </label>
      <div className="actions">
        <div className="tswitch" id="tswitch" role="group" aria-label="Theme">
          <span className="thumb" id="thumb" ref={thumbRef} />
          <button
            ref={lightBtnRef}
            type="button"
            data-t="light"
            aria-label="Light theme"
            aria-pressed={theme === "light"}
            onClick={(e) => onThemeChange("light", e.currentTarget)}
          >
            <Icon name="sun" />
          </button>
          <button
            type="button"
            data-t="dark"
            aria-label="Dark theme"
            aria-pressed={theme === "dark"}
            onClick={(e) => onThemeChange("dark", e.currentTarget)}
          >
            <Icon name="moon" />
          </button>
        </div>
        <button
          type="button"
          className="ibtn"
          id="bell"
          aria-label="Notifications"
          onClick={(e) => onBellClick(e.currentTarget)}
        >
          <Icon name="bell" />
          <span className="dpulse" id="dpulse" style={{ display: notifEnabled ? "" : "none" }} />
          <span className="dot" id="bdot" style={{ display: notifEnabled ? "" : "none" }} />
        </button>
        <div className="lg-me-wrap">
          <button
            ref={meBtnRef}
            type="button"
            className="me"
            aria-label="Account"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => {
              if (menuOpen) {
                setMenuOpen(false);
              } else {
                setMenuMounted(true);
                setMenuOpen(true);
              }
            }}
          >
            <UserAvatar name={user?.fullName} avatarUrl={user?.avatarUrl} className="md" />
            <Icon name="down" />
          </button>

          <ProfileMenuDropdown
            open={menuOpen}
            mounted={menuMounted}
            displayName={user?.fullName || "Participant"}
            subtitle={user?.email || "Student Member"}
            avatar={<UserAvatar name={user?.fullName} avatarUrl={user?.avatarUrl} className="md" />}
            anchorRef={meBtnRef}
            onRequestClose={() => setMenuOpen(false)}
            onFinishClose={() => setMenuMounted(false)}
            onViewProfile={onNavigateProfile}
            onEditProfile={onEditProfile}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  );
}

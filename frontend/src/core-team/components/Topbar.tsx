"use client";

import React, { useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import { ProfileMenuDropdown } from "@/components/ProfileMenuDropdown";
import type { CoreRoute } from "../types";
import { Icon } from "./SvgSymbols";

interface TopbarProps {
  theme: "light" | "dark";
  initialChar: string;
  fullName?: string;
  email?: string;
  searchQuery: string;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSearchChange: (val: string) => void;
  onSearchEnter: () => void;
  onOpenDrawer: () => void;
  onThemeChange: (theme: "light" | "dark", btn: HTMLButtonElement) => void;
  onBellClick: () => void;
  onNavigate: (route: CoreRoute) => void;
  onLogout: () => void;
}

export function Topbar({
  theme,
  initialChar,
  fullName,
  email,
  searchQuery,
  searchInputRef,
  onSearchChange,
  onSearchEnter,
  onOpenDrawer,
  onThemeChange,
  onBellClick,
  onNavigate,
  onLogout,
}: TopbarProps) {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lightBtnRef = useRef<HTMLButtonElement>(null);
  const meBtnRef = useRef<HTMLButtonElement>(null);
  const firstPlaceRef = useRef(true);
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);

  useLayoutEffect(() => {
    const thumb = thumbRef.current;
    const btn = lightBtnRef.current;
    if (!thumb || !btn) return;
    const x = theme === "dark" ? btn.offsetWidth || 34 : 0;
    const animate =
      !firstPlaceRef.current &&
      !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    firstPlaceRef.current = false;
    if (animate) {
      gsap.to(thumb, { x, duration: 0.5, ease: "power3.out" });
    } else {
      gsap.set(thumb, { x });
    }
  }, [theme]);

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

      <label className="search">
        <Icon name="search" />
        <input
          id="search"
          ref={searchInputRef}
          type="text"
          placeholder="Search anything… (Ctrl + K)"
          autoComplete="off"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              onSearchEnter();
            }
          }}
        />
        <span className="kbd">Ctrl K</span>
      </label>

      <div className="actions">
        <div className="tswitch" id="tswitch" role="group" aria-label="Theme">
          <span className="thumb" id="thumb" ref={thumbRef} />
          <button
            type="button"
            ref={lightBtnRef}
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
          data-a="bell"
          aria-label="Notifications"
          onClick={onBellClick}
        >
          <Icon name="bell" />
          <span className="dot" />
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
            <span className="av md">{initialChar}</span>
            <Icon name="down" />
          </button>

          <ProfileMenuDropdown
            open={menuOpen}
            mounted={menuMounted}
            displayName={fullName || "Core Team Lead"}
            subtitle={email || "Core Team"}
            avatar={<span className="av md">{initialChar}</span>}
            anchorRef={meBtnRef}
            onRequestClose={() => setMenuOpen(false)}
            onFinishClose={() => setMenuMounted(false)}
            onViewProfile={() => onNavigate("profile")}
            onEditProfile={() => onNavigate("profile")}
            onLogout={onLogout}
          />
        </div>
      </div>
    </header>
  );
}

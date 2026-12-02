"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";
import { Icon } from "./SvgSymbols";

interface TopbarProps {
  theme: "light" | "dark";
  unread: boolean;
  searchQuery: string;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onSearchChange: (q: string, anchor: HTMLElement | null) => void;
  onSearchEnter: () => void;
  onOpenDrawer: () => void;
  onThemeChange: (nextTheme: "light" | "dark", btn: HTMLButtonElement) => void;
  onBellClick: (anchor: HTMLButtonElement) => void;
  onAvatarClick: (anchor: HTMLButtonElement) => void;
}

export function Topbar({
  theme,
  unread,
  searchQuery,
  searchInputRef,
  onSearchChange,
  onSearchEnter,
  onOpenDrawer,
  onThemeChange,
  onBellClick,
  onAvatarClick,
}: TopbarProps) {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lightBtnRef = useRef<HTMLButtonElement>(null);
  const searchBoxRef = useRef<HTMLLabelElement>(null);
  const firstThumbRef = useRef(true);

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
      if (!isMob()) gsap.to(box, { maxWidth: 560, duration: 0.7, ease: "power3.out" });
    };
    const onBlur = () => {
      gsap.to(box, { maxWidth: 480, duration: 0.7, ease: "power3.out" });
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
        <input
          ref={searchInputRef}
          id="search"
          type="text"
          placeholder="Search anything… (Ctrl + K)"
          autoComplete="off"
          value={searchQuery}
          onChange={(e) => onSearchChange(e.target.value, searchBoxRef.current)}
          onKeyDown={(e) => {
            if (e.key === "Enter") onSearchEnter();
          }}
        />
        <span className="kbd">Ctrl K</span>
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
          data-a="bell"
          aria-label="Notifications"
          onClick={(e) => onBellClick(e.currentTarget)}
        >
          <Icon name="bell" />
          <span className="dpulse" id="dpulse" style={{ display: unread ? "" : "none" }} />
          <span className="dot" id="bdot" style={{ display: unread ? "" : "none" }} />
        </button>
        <button
          type="button"
          className="me"
          data-a="avatar"
          aria-label="Account"
          onClick={(e) => onAvatarClick(e.currentTarget)}
        >
          <span className="av md">A</span>
          <Icon name="down" />
        </button>
      </div>
    </header>
  );
}

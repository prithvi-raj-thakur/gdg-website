"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { AuthUser, UserNotificationItem } from "@/lib/auth";
import { ProfileMenuDropdown } from "@/components/ProfileMenuDropdown";
import { ROUTES } from "../data";
import type { UserRoute } from "../types";
import { Icon } from "./SvgSymbols";
import { UserAvatar } from "./UserAvatar";

interface TopbarProps {
  currentRoute: UserRoute;
  theme: "light" | "dark";
  notifEnabled: boolean;
  notifications?: UserNotificationItem[];
  unreadCount?: number;
  user?: AuthUser | null;
  searchInputRef: React.RefObject<HTMLInputElement | null>;
  onOpenDrawer: () => void;
  onThemeChange: (nextTheme: "light" | "dark", btn: HTMLButtonElement) => void;
  onBellClick: (btn: HTMLButtonElement) => void;
  onNotificationClick?: (notif: UserNotificationItem) => void;
  onMarkAllRead?: () => void;
  onNavigateProfile: () => void;
  onEditProfile: () => void;
  onLogout: () => void;
}

export function Topbar({
  currentRoute,
  theme,
  notifEnabled,
  notifications = [],
  unreadCount = 0,
  user,
  searchInputRef,
  onOpenDrawer,
  onThemeChange,
  onBellClick,
  onNotificationClick,
  onMarkAllRead,
  onNavigateProfile,
  onEditProfile,
  onLogout,
}: TopbarProps) {
  const thumbRef = useRef<HTMLSpanElement>(null);
  const lightBtnRef = useRef<HTMLButtonElement>(null);
  const searchBoxRef = useRef<HTMLLabelElement>(null);
  const meBtnRef = useRef<HTMLButtonElement>(null);
  const bellWrapRef = useRef<HTMLDivElement>(null);
  const firstThumbRef = useRef(true);
  const [menuMounted, setMenuMounted] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifOpen, setNotifOpen] = useState(false);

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

  useEffect(() => {
    if (!notifOpen) return;
    const onDocClick = (e: MouseEvent) => {
      if (bellWrapRef.current && !bellWrapRef.current.contains(e.target as Node)) {
        setNotifOpen(false);
      }
    };
    document.addEventListener("mousedown", onDocClick);
    return () => document.removeEventListener("mousedown", onDocClick);
  }, [notifOpen]);

  const hasUnread = unreadCount > 0 || notifEnabled;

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
        <div ref={bellWrapRef} style={{ position: "relative" }}>
          <button
            type="button"
            className="ibtn"
            id="bell"
            aria-label="Notifications"
            aria-expanded={notifOpen}
            onClick={(e) => {
              onBellClick(e.currentTarget);
              setNotifOpen((prev) => !prev);
            }}
          >
            <Icon name="bell" />
            <span className="dpulse" id="dpulse" style={{ display: hasUnread ? "" : "none" }} />
            <span className="dot" id="bdot" style={{ display: hasUnread ? "" : "none" }} />
          </button>

          {notifOpen && (
            <div
              role="dialog"
              aria-label="Notifications"
              style={{
                position: "absolute",
                top: "calc(100% + 10px)",
                right: 0,
                width: 340,
                maxWidth: "calc(100vw - 24px)",
                background: "var(--surface)",
                border: "1px solid var(--line-2)",
                borderRadius: 16,
                padding: 14,
                boxShadow: "0 18px 44px rgba(0,0,0,0.42)",
                zIndex: 1100,
              }}
            >
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  justifyContent: "space-between",
                  gap: 8,
                  paddingBottom: 10,
                  borderBottom: "1px solid var(--line)",
                  marginBottom: 10,
                }}
              >
                <strong style={{ fontSize: 13.5 }}>
                  Announcements {unreadCount > 0 ? `(${unreadCount})` : ""}
                </strong>
                {unreadCount > 0 && onMarkAllRead && (
                  <button
                    type="button"
                    className="btn ghost sm"
                    style={{ fontSize: 11.5, padding: "4px 8px" }}
                    onClick={() => onMarkAllRead()}
                  >
                    Mark all read
                  </button>
                )}
              </div>

              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  gap: 8,
                  maxHeight: 300,
                  overflowY: "auto",
                }}
              >
                {notifications.length ? (
                  notifications.map((n) => (
                    <button
                      key={n.id}
                      type="button"
                      onClick={() => {
                        setNotifOpen(false);
                        onNotificationClick?.(n);
                      }}
                      style={{
                        textAlign: "left",
                        padding: "10px 12px",
                        borderRadius: 12,
                        border: n.read
                          ? "1px solid var(--line)"
                          : "1px solid var(--accent-line)",
                        background: n.read
                          ? "var(--surface-2)"
                          : "rgba(66,133,244,0.1)",
                        color: "var(--text)",
                        cursor: "pointer",
                      }}
                    >
                      <div
                        style={{
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "space-between",
                          gap: 6,
                          marginBottom: 4,
                        }}
                      >
                        <strong style={{ fontSize: 12.5 }}>{n.title}</strong>
                        {!n.read && (
                          <span
                            style={{
                              width: 7,
                              height: 7,
                              borderRadius: "50%",
                              background: "#60a5fa",
                              flexShrink: 0,
                            }}
                          />
                        )}
                      </div>
                      <div
                        style={{
                          fontSize: 12,
                          lineHeight: 1.45,
                          color: "var(--text-2)",
                        }}
                      >
                        {n.message}
                      </div>
                      <div
                        style={{
                          fontSize: 11,
                          color: "var(--muted)",
                          marginTop: 5,
                        }}
                      >
                        {new Date(n.createdAt).toLocaleString("en-IN", {
                          day: "2-digit",
                          month: "short",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </div>
                    </button>
                  ))
                ) : (
                  <div
                    style={{
                      padding: "20px 8px",
                      textAlign: "center",
                      fontSize: 12.5,
                      color: "var(--muted)",
                    }}
                  >
                    No personal announcements yet.
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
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

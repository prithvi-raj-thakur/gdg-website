"use client";

import React, { useEffect, useLayoutEffect, useRef, type ReactNode } from "react";
import gsap from "gsap";
import { LogOut, UserPen } from "lucide-react";
import "./ProfileMenuDropdown.css";

interface ProfileMenuDropdownProps {
  open: boolean;
  mounted: boolean;
  displayName: string;
  subtitle: string;
  avatar: ReactNode;
  editLabel?: string;
  anchorRef: React.RefObject<HTMLElement | null>;
  onFinishClose: () => void;
  onRequestClose: () => void;
  onEditProfile: () => void;
  onViewProfile?: () => void;
  onLogout: () => void;
}

export function ProfileMenuDropdown({
  open,
  mounted,
  displayName,
  subtitle,
  avatar,
  editLabel = "Edit Profile",
  anchorRef,
  onFinishClose,
  onRequestClose,
  onEditProfile,
  onViewProfile,
  onLogout,
}: ProfileMenuDropdownProps) {
  const panelRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const pendingActionRef = useRef<(() => void) | null>(null);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!mounted || !panel) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    gsap.killTweensOf(panel);
    const items = panel.querySelectorAll(".lg-drop-stagger");
    gsap.killTweensOf(items);

    if (open) {
      if (reduce) {
        gsap.set(panel, { opacity: 1, y: 0, scale: 1, filter: "none" });
        gsap.set(items, { opacity: 1, y: 0 });
        return;
      }

      gsap.fromTo(
        panel,
        { opacity: 0, y: -12, scale: 0.92, filter: "blur(10px)" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.42,
          ease: "expo.out",
          transformOrigin: "top right",
          clearProps: "filter",
        }
      );

      if (items.length > 0) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 8 },
          {
            opacity: 1,
            y: 0,
            duration: 0.34,
            stagger: 0.045,
            delay: 0.05,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      }
    } else {
      const complete = () => {
        const cb = pendingActionRef.current;
        pendingActionRef.current = null;
        onFinishClose();
        cb?.();
      };

      if (reduce) {
        complete();
        return;
      }

      gsap.to(panel, {
        opacity: 0,
        y: -8,
        scale: 0.94,
        filter: "blur(6px)",
        duration: 0.2,
        ease: "power2.in",
        transformOrigin: "top right",
        onComplete: complete,
      });
    }
  }, [open, mounted, onFinishClose]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || anchorRef.current?.contains(target)) {
        return;
      }
      onRequestClose();
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onRequestClose();
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, anchorRef, onRequestClose]);

  if (!mounted) return null;

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const panel = panelRef.current;
    const sheen = sheenRef.current;
    if (!panel || !sheen) return;
    const rect = panel.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    sheen.style.background = `radial-gradient(180px circle at ${x}px ${y}px, rgba(126, 164, 255, 0.18), transparent 72%)`;
  };

  const handlePointerLeave = () => {
    if (sheenRef.current) {
      sheenRef.current.style.background = "transparent";
    }
  };

  const runAfterClose = (fn: () => void) => {
    pendingActionRef.current = fn;
    onRequestClose();
  };

  return (
    <div
      ref={panelRef}
      className="lg-profile-menu"
      role="menu"
      aria-label="Account actions"
      onPointerMove={handlePointerMove}
      onPointerLeave={handlePointerLeave}
    >
      <div ref={sheenRef} className="lg-glass-sheen" aria-hidden="true" />
      <div className="lg-glass-rim" aria-hidden="true" />

      <button
        type="button"
        className="lg-menu-head lg-drop-stagger"
        onClick={() => runAfterClose(() => (onViewProfile ?? onEditProfile)())}
      >
        <div className="lg-menu-av">{avatar}</div>
        <div className="lg-menu-id">
          <b>{displayName}</b>
          <span>{subtitle}</span>
        </div>
      </button>

      <div className="lg-menu-sep lg-drop-stagger" role="separator" />

      <div className="lg-menu-actions">
        <button
          type="button"
          role="menuitem"
          className="lg-menu-btn lg-drop-stagger"
          onClick={() => runAfterClose(onEditProfile)}
        >
          <span className="lg-menu-ic">
            <UserPen size={15} strokeWidth={1.9} />
          </span>
          <span>{editLabel}</span>
        </button>

        <button
          type="button"
          role="menuitem"
          className="lg-menu-btn danger lg-drop-stagger"
          onClick={() => runAfterClose(onLogout)}
        >
          <span className="lg-menu-ic">
            <LogOut size={15} strokeWidth={1.9} />
          </span>
          <span>Log out</span>
        </button>
      </div>
    </div>
  );
}

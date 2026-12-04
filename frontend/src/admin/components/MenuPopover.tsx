"use client";

import React, { useEffect, useLayoutEffect, useRef, useState } from "react";
import gsap from "gsap";
import type { MenuState } from "../types";
import { Icon } from "./SvgSymbols";

interface MenuPopoverProps {
  menu: MenuState | null;
  onClose: () => void;
}

export function MenuPopover({ menu, onClose }: MenuPopoverProps) {
  const elRef = useRef<HTMLDivElement>(null);
  const [shownMenu, setShownMenu] = useState<MenuState | null>(null);
  const visible = Boolean(menu && shownMenu === menu);

  useLayoutEffect(() => {
    if (!menu) return;
    const el = elRef.current;
    if (!el) return;

    // Clamp to viewport bounds cleanly once measured
    if (menu.anchor) {
      const r = menu.anchor.getBoundingClientRect();
      const mw = el.offsetWidth;
      const mh = el.offsetHeight;
      let left = menu.origin.includes("left") ? r.left : r.right - mw;
      left = Math.max(8, Math.min(left, window.innerWidth - mw - 8));
      let top = r.bottom + 8;
      if (top + mh > window.innerHeight - 8) {
        top = Math.max(8, r.top - mh - 8);
      }
      el.style.left = `${left}px`;
      el.style.top = `${top}px`;
    }

    const raf = requestAnimationFrame(() => setShownMenu(menu));
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      gsap.fromTo(
        el,
        { opacity: 0, y: -10, scale: 0.94, filter: "blur(8px)" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.36,
          ease: "expo.out",
          transformOrigin: menu.origin,
          clearProps: "filter,transform",
        }
      );
      const items = el.querySelectorAll(".mi, .pi");
      if (items.length) {
        gsap.from(items, {
          y: -6,
          opacity: 0,
          duration: 0.45,
          stagger: 0.03,
          ease: "expo.out",
          delay: 0.03,
          clearProps: "transform,opacity",
        });
      }
    }
    return () => cancelAnimationFrame(raf);
  }, [menu]);

  useEffect(() => {
    if (!menu) return;
    const onDocClick = (e: MouseEvent) => {
      const target = e.target as HTMLElement | null;
      if (!target) return;
      if (elRef.current?.contains(target)) return;
      if (target.closest("[data-a]") || target.closest("#search")) return;
      onClose();
    };
    const onResize = () => onClose();
    document.addEventListener("click", onDocClick);
    window.addEventListener("resize", onResize);
    return () => {
      document.removeEventListener("click", onDocClick);
      window.removeEventListener("resize", onResize);
    };
  }, [menu, onClose]);

  if (!menu) return null;

  return (
    <div
      ref={elRef}
      className={`menu${menu.cls ? ` ${menu.cls}` : ""}${visible ? " in" : ""}`}
      style={{
        left: menu.left,
        top: menu.top,
        transformOrigin: menu.origin,
        width: menu.width ? `${menu.width}px` : undefined,
      }}
    >
      {menu.content.kind === "panel" ? (
        <>
          <div className="ph">
            <b>Notifications</b>
            {menu.content.unread && (
              <button
                type="button"
                data-a="markRead"
                onClick={() => {
                  if (menu.content.kind === "panel") {
                    menu.content.onMarkRead();
                  }
                  onClose();
                }}
              >
                Mark all as read
              </button>
            )}
          </div>
          {menu.content.pendingCoreRequests &&
            menu.content.pendingCoreRequests.length > 0 && (
              <div style={{ display: "grid", gap: 8, marginBottom: 10 }}>
                {menu.content.pendingCoreRequests.map((req) => (
                  <div
                    key={req.id}
                    className="pi un"
                    style={{
                      display: "grid",
                      gap: 8,
                      padding: "10px 12px",
                      borderRadius: 12,
                      background: "var(--accent-soft)",
                      border: "1px solid var(--accent-line)",
                    }}
                  >
                    <div style={{ fontSize: 12.5, lineHeight: 1.35 }}>
                      <b>{req.fullName}</b> applied for Core Team (
                      {req.domain || "General"})
                      <div style={{ fontSize: 11, color: "var(--muted)" }}>
                        {req.email}
                      </div>
                    </div>
                    <div style={{ display: "flex", gap: 6 }}>
                      <button
                        type="button"
                        className="btn sm ok"
                        onClick={() => {
                          const cb =
                            menu.content.kind === "panel"
                              ? menu.content.onApproveCoreRequest
                              : undefined;
                          onClose();
                          cb?.(req.id);
                        }}
                      >
                        Accept
                      </button>
                      <button
                        type="button"
                        className="btn sm bad"
                        onClick={() => {
                          const cb =
                            menu.content.kind === "panel"
                              ? menu.content.onRejectCoreRequest
                              : undefined;
                          onClose();
                          cb?.(req.id);
                        }}
                      >
                        Reject
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          {menu.content.acts.slice(0, 5).map((x) => (
            <div key={x.id} className={`pi${x.un && menu.content.kind === "panel" && menu.content.unread ? " un" : ""}`}>
              <span className={`tile t-${x.c}`}>
                <Icon name={x.ic} />
              </span>
              <div style={{ minWidth: 0 }}>
                {x.t}
                <span>{x.ago}</span>
              </div>
            </div>
          ))}
        </>
      ) : menu.content.items.length ? (
        menu.content.items.map((o, idx) => (
          <React.Fragment key={idx}>
            {o.hr && <hr />}
            <button
              type="button"
              className={`mi${o.sel ? " sel" : ""}${o.danger ? " danger" : ""}`}
              onClick={() => {
                onClose();
                o.fn();
              }}
            >
              {o.ic && <Icon name={o.ic} />}
              {o.l}
              {o.sel && <Icon name="check" className="chk-ic" />}
            </button>
          </React.Fragment>
        ))
      ) : (
        <div className="empty" style={{ padding: "14px" }}>
          {menu.content.emptyText || "No results"}
        </div>
      )}
    </div>
  );
}

"use client";

import React, { useState, useEffect } from "react";

export interface NavItem {
  label: string;
  href: string;
  sec?: string;
}

interface PillNavProps {
  items: NavItem[];
  activeItem?: string;
  className?: string;
  onItemClick?: (item: NavItem) => void;
}

export default function PillNav({
  items,
  activeItem,
  className = "",
  onItemClick,
}: PillNavProps) {
  const [hoveredIdx, setHoveredIdx] = useState<number | null>(null);
  const [selectedIdx, setSelectedIdx] = useState<number>(0);

  // Sync active index with scroll spy from gdg.js via MutationObserver on .on class
  useEffect(() => {
    const container = document.getElementById("links");
    if (!container) return;

    const updateActiveFromDOM = () => {
      const children = Array.from(container.querySelectorAll(".pill-nav-link"));
      const onIndex = children.findIndex((el) => el.classList.contains("on"));
      if (onIndex !== -1 && onIndex !== selectedIdx) {
        setSelectedIdx(onIndex);
      }
    };

    const observer = new MutationObserver((mutations) => {
      for (const m of mutations) {
        if (m.type === "attributes" && m.attributeName === "class") {
          updateActiveFromDOM();
          break;
        }
      }
    });

    observer.observe(container, {
      attributes: true,
      subtree: true,
      attributeFilter: ["class"],
    });

    updateActiveFromDOM();
    return () => observer.disconnect();
  }, [selectedIdx]);

  return (
    <>
      <style>{`
        .pill-nav-container {
          position: relative;
          display: inline-flex;
          align-items: center;
          gap: 2px !important;
          padding: 5px 6px;
          border-radius: 9999px;
          background: rgba(255, 255, 255, 0.72);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(255, 255, 255, 0.55);
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.08), inset 0 1px 1px rgba(255, 255, 255, 0.85);
          transition: background 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                      border-color 0.35s cubic-bezier(0.16, 1, 0.3, 1),
                      box-shadow 0.35s cubic-bezier(0.16, 1, 0.3, 1);
        }
        body.dark-nav .pill-nav-container,
        body.menu-open .pill-nav-container {
          background: rgba(255, 255, 255, 0.08);
          backdrop-filter: blur(24px);
          -webkit-backdrop-filter: blur(24px);
          border: 1px solid rgba(255, 255, 255, 0.16);
          box-shadow: 0 8px 32px 0 rgba(0, 0, 0, 0.28), inset 0 1px 1px rgba(255, 255, 255, 0.2);
        }
        .pill-nav-link {
          position: relative;
          padding: 7px 16px;
          font-size: 13.5px;
          font-weight: 500;
          font-family: -apple-system, BlinkMacSystemFont, "SF Pro Display", "Segoe UI", Roboto, sans-serif;
          color: #5f6368;
          text-decoration: none;
          border-radius: 9999px;
          transition: color 0.2s ease;
          cursor: pointer;
          white-space: nowrap;
          z-index: 2;
          display: inline-flex;
          align-items: center;
          justify-content: center;
        }
        .pill-nav-link:hover,
        .pill-nav-link.active,
        .pill-nav-link.on {
          color: #202124 !important;
        }
        body.dark-nav .pill-nav-link,
        body.menu-open .pill-nav-link {
          color: rgba(255, 255, 255, 0.72) !important;
        }
        body.dark-nav .pill-nav-link:hover,
        body.dark-nav .pill-nav-link.active,
        body.dark-nav .pill-nav-link.on,
        body.menu-open .pill-nav-link:hover,
        body.menu-open .pill-nav-link.active,
        body.menu-open .pill-nav-link.on {
          color: #ffffff !important;
        }
        .pill-bg-indicator {
          position: absolute;
          inset: 0;
          border-radius: 9999px;
          backdrop-filter: blur(12px);
          -webkit-backdrop-filter: blur(12px);
          z-index: -1;
          transition: all 0.25s cubic-bezier(0.16, 1, 0.3, 1);
        }
        .pill-bg-indicator.active {
          background: #ffffff;
          border: 1px solid rgba(0, 0, 0, 0.08);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.08), inset 0 1px 1px rgba(255, 255, 255, 1);
        }
        body.dark-nav .pill-bg-indicator.active,
        body.menu-open .pill-bg-indicator.active {
          background: rgba(255, 255, 255, 0.18);
          border: 1px solid rgba(255, 255, 255, 0.22);
          box-shadow: 0 2px 10px rgba(0, 0, 0, 0.18), inset 0 1px 1px rgba(255, 255, 255, 0.25);
        }
        .pill-bg-indicator.hovered {
          background: rgba(0, 0, 0, 0.05);
          border: 1px solid rgba(0, 0, 0, 0.04);
          box-shadow: none;
        }
        body.dark-nav .pill-bg-indicator.hovered,
        body.menu-open .pill-bg-indicator.hovered {
          background: rgba(255, 255, 255, 0.10);
          border: 1px solid rgba(255, 255, 255, 0.12);
          box-shadow: none;
        }
      `}</style>
      <nav
        id="links"
        className={`links pill-nav-container ${className}`}
        aria-label="Primary Navigation"
        suppressHydrationWarning
      >
        {items.map((item, index) => {
          const isActive = activeItem ? activeItem === item.label : selectedIdx === index;
          const isHovered = hoveredIdx === index;

          return (
            <a
              key={item.label}
              href={item.href}
              data-sec={item.sec || (item.href.startsWith("#") ? item.href.slice(1) : undefined)}
              className={`pill-nav-link ${isActive ? "active on" : ""}`}
              suppressHydrationWarning
              onClick={(e) => {
                if (item.href.startsWith("#")) {
                  e.preventDefault();
                  setSelectedIdx(index);
                  onItemClick?.(item);
                  const targetId = item.href.slice(1);
                  const el = targetId === "top" ? document.body : document.getElementById(targetId);
                  el?.scrollIntoView({ behavior: "smooth" });
                }
              }}
              onMouseEnter={() => setHoveredIdx(index)}
              onMouseLeave={() => setHoveredIdx(null)}
            >
              {/* Background pill for hover/active */}
              {(isActive || isHovered) && (
                <span
                  className={`pill-bg-indicator ${isActive ? "active" : "hovered"}`}
                  aria-hidden="true"
                  suppressHydrationWarning
                />
              )}
              {item.label}
            </a>
          );
        })}
      </nav>
    </>
  );
}

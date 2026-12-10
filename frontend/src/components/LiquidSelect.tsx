"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Check, ChevronDown } from "lucide-react";
import "./ProfileMenuDropdown.css";

export interface LiquidSelectOption {
  value: string;
  label: string;
}

interface LiquidSelectProps {
  id?: string;
  value: string;
  options: LiquidSelectOption[];
  placeholder?: string;
  onChange: (value: string) => void;
  light?: boolean;
  className?: string;
  triggerStyle?: React.CSSProperties;
}

export function LiquidSelect({
  id,
  value,
  options,
  placeholder = "Select...",
  onChange,
  light = false,
  className = "",
  triggerStyle,
}: LiquidSelectProps) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const selectedOption = options.find((opt) => opt.value === value);

  const positionPanel = useCallback(() => {
    const trigger = triggerRef.current;
    const panel = panelRef.current;
    if (!trigger || !panel) return;
    const rect = trigger.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(Math.max(rect.width, 160), vw - 24);
    const left = Math.min(Math.max(12, rect.left), vw - width - 12);

    const spaceBelow = vh - rect.bottom - 12;
    const spaceAbove = rect.top - 12;
    const placeAbove = spaceBelow < 200 && spaceAbove > spaceBelow;

    panel.style.width = `${width}px`;
    panel.style.left = `${left}px`;
    if (placeAbove) {
      panel.style.top = "auto";
      panel.style.bottom = `${vh - rect.top + 6}px`;
      panel.style.transformOrigin = "bottom center";
    } else {
      panel.style.bottom = "auto";
      panel.style.top = `${rect.bottom + 6}px`;
      panel.style.transformOrigin = "top center";
    }
  }, []);

  useLayoutEffect(() => {
    const panel = panelRef.current;
    if (!mounted || !panel) return;
    positionPanel();

    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    gsap.killTweensOf(panel);
    const items = panel.querySelectorAll(".lg-select-opt");
    gsap.killTweensOf(items);

    if (open) {
      if (reduce) {
        gsap.set(panel, { opacity: 1, y: 0, scale: 1, filter: "none" });
        gsap.set(items, { opacity: 1, y: 0 });
        return;
      }
      gsap.fromTo(
        panel,
        { opacity: 0, y: -8, scale: 0.94, filter: "blur(8px)" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.34,
          ease: "expo.out",
          clearProps: "filter",
        }
      );
      if (items.length) {
        gsap.fromTo(
          items,
          { opacity: 0, y: 6 },
          {
            opacity: 1,
            y: 0,
            duration: 0.26,
            stagger: 0.025,
            ease: "power3.out",
            clearProps: "transform,opacity",
          }
        );
      }
    } else {
      if (reduce) {
        const raf = requestAnimationFrame(() => setMounted(false));
        return () => cancelAnimationFrame(raf);
      }
      gsap.to(panel, {
        opacity: 0,
        y: -6,
        scale: 0.95,
        filter: "blur(6px)",
        duration: 0.16,
        ease: "power2.in",
        onComplete: () => setMounted(false),
      });
    }
  }, [open, mounted, positionPanel]);

  useEffect(() => {
    if (!open) return;
    const onResize = () => positionPanel();
    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (panelRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    window.addEventListener("resize", onResize);
    window.addEventListener("scroll", onResize, true);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      window.removeEventListener("resize", onResize);
      window.removeEventListener("scroll", onResize, true);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open, positionPanel]);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`lg-select-trigger ${className}`.trim()}
        style={triggerStyle}
        aria-haspopup="listbox"
        aria-expanded={open}
        onClick={() => {
          if (open) {
            setOpen(false);
          } else {
            setMounted(true);
            setOpen(true);
          }
        }}
      >
        <span className={`lg-select-val${selectedOption ? "" : " placeholder"}`}>
          {selectedOption ? selectedOption.label : placeholder}
        </span>
        <ChevronDown size={15} className="lg-select-chev" aria-hidden="true" />
      </button>

      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={panelRef}
            className={`lg-glass-popover lg-select-portal${light ? " lg-light" : ""}`}
            role="listbox"
            style={{ zIndex: 99999 }}
          >
            <div className="lg-glass-rim" aria-hidden="true" />
            <div className="lg-select-list">
              {options.map((opt) => {
                const isActive = opt.value === value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    role="option"
                    aria-selected={isActive}
                    className={`lg-select-opt${isActive ? " active" : ""}`}
                    onClick={() => {
                      onChange(opt.value);
                      setOpen(false);
                    }}
                  >
                    <span>{opt.label}</span>
                    {isActive && <Check size={14} strokeWidth={2.4} aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </div>,
          document.body
        )}
    </>
  );
}

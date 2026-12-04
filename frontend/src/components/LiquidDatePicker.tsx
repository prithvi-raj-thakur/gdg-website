"use client";

import React, { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Calendar, ChevronLeft, ChevronRight } from "lucide-react";
import "./ProfileMenuDropdown.css";

interface LiquidDatePickerProps {
  id?: string;
  value: string; // YYYY-MM-DD
  min?: string; // YYYY-MM-DD
  onChange: (isoDate: string) => void;
  placeholder?: string;
  light?: boolean;
  className?: string;
  triggerStyle?: React.CSSProperties;
}

const WEEKDAYS = ["S", "M", "T", "W", "T", "F", "S"];
const MONTHS = [
  "January",
  "February",
  "March",
  "April",
  "May",
  "June",
  "July",
  "August",
  "September",
  "October",
  "November",
  "December",
];

function parseIso(iso: string): Date | null {
  if (!iso || !/^\d{4}-\d{2}-\d{2}$/.test(iso)) return null;
  const [y, m, d] = iso.split("-").map(Number);
  const dt = new Date(y, m - 1, d);
  return Number.isNaN(dt.getTime()) ? null : dt;
}

function toIso(dt: Date): string {
  const y = dt.getFullYear();
  const m = String(dt.getMonth() + 1).padStart(2, "0");
  const d = String(dt.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

function formatDisplay(iso: string): string {
  const dt = parseIso(iso);
  if (!dt) return "";
  return dt.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

export function LiquidDatePicker({
  id,
  value,
  min,
  onChange,
  placeholder = "Select date",
  light = false,
  className = "",
  triggerStyle,
}: LiquidDatePickerProps) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 288,
  });

  const initialDate = parseIso(value) ?? new Date();
  const [viewYear, setViewYear] = useState(initialDate.getFullYear());
  const [viewMonth, setViewMonth] = useState(initialDate.getMonth());

  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);

  const todayIso = useMemo(() => toIso(new Date()), []);

  const updatePosition = useCallback(() => {
    const trig = triggerRef.current;
    if (!trig) return;
    const rect = trig.getBoundingClientRect();
    const width = Math.max(284, Math.min(312, rect.width + 40));
    const left = Math.min(window.innerWidth - width - 12, Math.max(12, rect.left));
    const estHeight = 310;
    const spaceBelow = window.innerHeight - rect.bottom - 12;
    const top =
      spaceBelow >= estHeight || spaceBelow >= rect.top
        ? rect.bottom + 8
        : Math.max(12, rect.top - estHeight - 8);
    setPos({ top, left, width });
  }, []);

  useLayoutEffect(() => {
    const portal = portalRef.current;
    if (!mounted || !portal) return;

    const reduce =
      typeof window !== "undefined" &&
      window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    gsap.killTweensOf(portal);

    if (open) {
      if (reduce) {
        gsap.set(portal, { opacity: 1, y: 0, scale: 1, filter: "none" });
        return;
      }
      gsap.fromTo(
        portal,
        { opacity: 0, y: -10, scale: 0.94, filter: "blur(10px)" },
        {
          opacity: 1,
          y: 0,
          scale: 1,
          filter: "blur(0px)",
          duration: 0.36,
          ease: "expo.out",
          transformOrigin: "top left",
          clearProps: "filter",
        }
      );
    } else {
      if (reduce) {
        const raf = requestAnimationFrame(() => setMounted(false));
        return () => cancelAnimationFrame(raf);
      }
      gsap.to(portal, {
        opacity: 0,
        y: -6,
        scale: 0.95,
        filter: "blur(6px)",
        duration: 0.18,
        ease: "power2.in",
        onComplete: () => setMounted(false),
      });
    }
  }, [open, mounted]);

  useEffect(() => {
    if (!open) return;

    const onPointerDown = (e: PointerEvent) => {
      const target = e.target as Node | null;
      if (!target) return;
      if (portalRef.current?.contains(target) || triggerRef.current?.contains(target)) {
        return;
      }
      setOpen(false);
    };

    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };

    const onReposition = () => updatePosition();

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    window.addEventListener("resize", onReposition);
    window.addEventListener("scroll", onReposition, true);
    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
      window.removeEventListener("resize", onReposition);
      window.removeEventListener("scroll", onReposition, true);
    };
  }, [open, updatePosition]);

  const cells = useMemo(() => {
    const firstOfMonth = new Date(viewYear, viewMonth, 1);
    const startOffset = firstOfMonth.getDay();
    const startDate = new Date(viewYear, viewMonth, 1 - startOffset);
    const list: Array<{ iso: string; day: number; inMonth: boolean; disabled: boolean }> = [];
    for (let i = 0; i < 42; i++) {
      const dt = new Date(startDate.getFullYear(), startDate.getMonth(), startDate.getDate() + i);
      const iso = toIso(dt);
      const inMonth = dt.getMonth() === viewMonth;
      const disabled = Boolean(min && iso < min);
      list.push({ iso, day: dt.getDate(), inMonth, disabled });
    }
    return list;
  }, [viewYear, viewMonth, min]);

  const stepMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const handleToggle = () => {
    if (open) {
      setOpen(false);
    } else {
      const base = parseIso(value) ?? new Date();
      setViewYear(base.getFullYear());
      setViewMonth(base.getMonth());
      updatePosition();
      setMounted(true);
      setOpen(true);
    }
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const portal = portalRef.current;
    const sheen = sheenRef.current;
    if (!portal || !sheen) return;
    const rect = portal.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;
    sheen.style.background = `radial-gradient(170px circle at ${x}px ${y}px, rgba(126, 164, 255, 0.16), transparent 72%)`;
  };

  const handlePointerLeave = () => {
    if (sheenRef.current) sheenRef.current.style.background = "transparent";
  };

  const displayText = formatDisplay(value);

  return (
    <>
      <button
        ref={triggerRef}
        id={id}
        type="button"
        className={`lg-select-trigger ${className}`.trim()}
        style={triggerStyle}
        aria-haspopup="dialog"
        aria-expanded={open}
        onClick={handleToggle}
      >
        <span className={`lg-select-val${displayText ? "" : " placeholder"}`}>
          {displayText || placeholder}
        </span>
        <Calendar size={15} className="lg-select-chev" />
      </button>

      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={portalRef}
            role="dialog"
            aria-label="Choose date"
            className={`lg-glass-popover lg-picker-portal${light ? " lg-light" : ""}`}
            style={{
              top: `${pos.top}px`,
              left: `${pos.left}px`,
              width: `${pos.width}px`,
            }}
            onPointerMove={handlePointerMove}
            onPointerLeave={handlePointerLeave}
          >
            <div ref={sheenRef} className="lg-glass-sheen" aria-hidden="true" />
            <div className="lg-glass-rim" aria-hidden="true" />

            <div className="lg-cal-head">
              <span className="lg-cal-title">
                {MONTHS[viewMonth]} {viewYear}
              </span>
              <div className="lg-cal-nav">
                <button
                  type="button"
                  aria-label="Previous month"
                  onClick={() => stepMonth(-1)}
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  aria-label="Next month"
                  onClick={() => stepMonth(1)}
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <div className="lg-cal-weekdays">
              {WEEKDAYS.map((wd, idx) => (
                <span key={`${wd}-${idx}`}>{wd}</span>
              ))}
            </div>

            <div className="lg-cal-grid">
              {cells.map((cell) => {
                const isSelected = cell.iso === value;
                const isToday = cell.iso === todayIso;
                return (
                  <button
                    key={cell.iso}
                    type="button"
                    disabled={cell.disabled}
                    className={`lg-cal-day${cell.inMonth ? "" : " muted"}${
                      isToday ? " today" : ""
                    }${isSelected ? " selected" : ""}`}
                    onClick={() => {
                      onChange(cell.iso);
                      setOpen(false);
                    }}
                  >
                    {cell.day}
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

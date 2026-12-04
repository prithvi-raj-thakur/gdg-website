"use client";

import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import gsap from "gsap";
import { Clock } from "lucide-react";
import "./ProfileMenuDropdown.css";

interface LiquidTimePickerProps {
  id?: string;
  value: string; // HH:mm (24h)
  onChange: (hhmm: string) => void;
  placeholder?: string;
  light?: boolean;
  className?: string;
  triggerStyle?: React.CSSProperties;
}

function parseTime(hhmm: string): { h24: number; min: number } {
  const m = /^(\d{1,2}):(\d{2})$/.exec((hhmm || "").trim());
  if (!m) return { h24: 15, min: 0 };
  const h24 = Math.min(23, Math.max(0, Number(m[1])));
  const min = Math.min(59, Math.max(0, Number(m[2])));
  return { h24, min };
}

function to24h(h12: number, min: number, isPm: boolean): string {
  let h24 = h12 % 12;
  if (isPm) h24 += 12;
  return `${String(h24).padStart(2, "0")}:${String(min).padStart(2, "0")}`;
}

function format12h(hhmm: string): string {
  if (!hhmm || !/^\d{1,2}:\d{2}$/.test(hhmm)) return "";
  const { h24, min } = parseTime(hhmm);
  const ampm = h24 >= 12 ? "PM" : "AM";
  const h12 = h24 % 12 || 12;
  return `${String(h12).padStart(2, "0")}:${String(min).padStart(2, "0")} ${ampm}`;
}

const HOUR_TICKS = [12, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11];
const MINUTE_TICKS = [0, 5, 10, 15, 20, 25, 30, 35, 40, 45, 50, 55];

export function LiquidTimePicker({
  id,
  value,
  onChange,
  placeholder = "Select time",
  light = false,
  className = "",
  triggerStyle,
}: LiquidTimePickerProps) {
  const [mounted, setMounted] = useState(false);
  const [open, setOpen] = useState(false);
  const [mode, setMode] = useState<"hours" | "minutes">("hours");
  const [pos, setPos] = useState<{ top: number; left: number; width: number }>({
    top: 0,
    left: 0,
    width: 268,
  });

  const triggerRef = useRef<HTMLButtonElement>(null);
  const portalRef = useRef<HTMLDivElement>(null);
  const sheenRef = useRef<HTMLDivElement>(null);
  const faceRef = useRef<HTMLDivElement>(null);
  const draggingRef = useRef(false);

  const { h24, min } = parseTime(value);
  const isPm = h24 >= 12;
  const h12 = h24 % 12 || 12;

  const updatePosition = useCallback(() => {
    const trig = triggerRef.current;
    if (!trig) return;
    const rect = trig.getBoundingClientRect();
    const width = 268;
    const left = Math.min(window.innerWidth - width - 12, Math.max(12, rect.left));
    const estHeight = 296;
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

  const handleToggle = () => {
    if (open) {
      setOpen(false);
    } else {
      setMode("hours");
      updatePosition();
      setMounted(true);
      setOpen(true);
    }
  };

  const applyClockPointer = (clientX: number, clientY: number, commit: boolean) => {
    const face = faceRef.current;
    if (!face) return;
    const rect = face.getBoundingClientRect();
    const cx = rect.left + rect.width / 2;
    const cy = rect.top + rect.height / 2;
    let deg = (Math.atan2(clientY - cy, clientX - cx) * 180) / Math.PI + 90;
    if (deg < 0) deg += 360;

    if (mode === "hours") {
      const step = Math.round(deg / 30) % 12;
      const pickedHour = step === 0 ? 12 : step;
      onChange(to24h(pickedHour, min, isPm));
      if (commit) setMode("minutes");
    } else {
      const pickedMin = Math.round(deg / 6) % 60;
      onChange(to24h(h12, pickedMin, isPm));
      if (commit) setOpen(false);
    }
  };

  const handAngle = mode === "hours" ? (h12 % 12) * 30 : min * 6;
  const radius = 82;
  const center = 106;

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

  const displayText = format12h(value);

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
        <Clock size={15} className="lg-select-chev" />
      </button>

      {mounted &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            ref={portalRef}
            role="dialog"
            aria-label="Choose time"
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

            <div className="lg-clock-head">
              <div className="lg-clock-readout">
                <button
                  type="button"
                  className={mode === "hours" ? "on" : ""}
                  onClick={() => setMode("hours")}
                >
                  {String(h12).padStart(2, "0")}
                </button>
                <span>:</span>
                <button
                  type="button"
                  className={mode === "minutes" ? "on" : ""}
                  onClick={() => setMode("minutes")}
                >
                  {String(min).padStart(2, "0")}
                </button>
              </div>

              <div className="lg-clock-ampm" role="group" aria-label="AM or PM">
                <button
                  type="button"
                  className={!isPm ? "on" : ""}
                  onClick={() => onChange(to24h(h12, min, false))}
                >
                  AM
                </button>
                <button
                  type="button"
                  className={isPm ? "on" : ""}
                  onClick={() => onChange(to24h(h12, min, true))}
                >
                  PM
                </button>
              </div>
            </div>

            <div
              ref={faceRef}
              className="lg-clock-face"
              onPointerDown={(e) => {
                draggingRef.current = true;
                e.currentTarget.setPointerCapture(e.pointerId);
                applyClockPointer(e.clientX, e.clientY, false);
              }}
              onPointerMove={(e) => {
                if (!draggingRef.current) return;
                applyClockPointer(e.clientX, e.clientY, false);
              }}
              onPointerUp={(e) => {
                if (!draggingRef.current) return;
                draggingRef.current = false;
                applyClockPointer(e.clientX, e.clientY, true);
              }}
              onPointerCancel={() => {
                draggingRef.current = false;
              }}
            >
              <span className="lg-clock-center" />
              <span
                className="lg-clock-hand"
                style={{ transform: `rotate(${handAngle}deg)` }}
              />

              {(mode === "hours" ? HOUR_TICKS : MINUTE_TICKS).map((val, idx) => {
                const rad = ((idx * 30 - 90) * Math.PI) / 180;
                const x = center + Math.cos(rad) * radius;
                const y = center + Math.sin(rad) * radius;
                const isOn =
                  mode === "hours" ? val === h12 : Math.round(min / 5) * 5 === val || (val === 0 && min === 0);
                return (
                  <button
                    key={`${mode}-${val}`}
                    type="button"
                    className={`lg-clock-num${isOn ? " on" : ""}`}
                    style={{ left: `${x}px`, top: `${y}px` }}
                    onPointerDown={(e) => e.stopPropagation()}
                    onClick={() => {
                      if (mode === "hours") {
                        onChange(to24h(val, min, isPm));
                        setMode("minutes");
                      } else {
                        onChange(to24h(h12, val, isPm));
                        setOpen(false);
                      }
                    }}
                  >
                    {mode === "hours" ? val : String(val).padStart(2, "0")}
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

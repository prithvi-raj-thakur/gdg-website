"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";

export interface TabOption {
  value: string;
  label: string;
}

interface SlidingTabsProps {
  name: string;
  className?: string;
  tabs: TabOption[];
  active: string;
  onChange: (value: string, btn: HTMLButtonElement) => void;
}

export function SlidingTabs({ name, className = "", tabs, active, onChange }: SlidingTabsProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const mountedRef = useRef(false);

  const place = (animate: boolean) => {
    const wrap = wrapRef.current;
    const ind = indRef.current;
    if (!wrap || !ind) return;
    const btn = (wrap.querySelector("button.on") || wrap.querySelector("button")) as HTMLButtonElement | null;
    if (!btn) return;
    if (!btn.offsetWidth) {
      wrap.classList.remove("ready");
      return;
    }
    wrap.classList.add("ready");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (animate && !reduce) {
      gsap.to(ind, { x: btn.offsetLeft, width: btn.offsetWidth, duration: 0.55, ease: "power3.out" });
    } else {
      gsap.set(ind, { x: btn.offsetLeft, width: btn.offsetWidth });
    }
  };

  useLayoutEffect(() => {
    place(mountedRef.current);
    mountedRef.current = true;
  }, [active, tabs]);

  useEffect(() => {
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    if (document.fonts && document.fonts.ready) {
      document.fonts.ready.then(() => place(false));
    }
    const raf = requestAnimationFrame(() => place(false));
    return () => {
      window.removeEventListener("resize", onResize);
      cancelAnimationFrame(raf);
    };
  }, []);

  return (
    <div ref={wrapRef} className={`tabs ${className}`.trim()} data-tabs={name}>
      <span ref={indRef} className="tind" />
      {tabs.map((t) => (
        <button
          key={t.value}
          type="button"
          className={active === t.value ? "on" : undefined}
          data-v={t.value}
          onClick={(e) => {
            if (active !== t.value) onChange(t.value, e.currentTarget);
          }}
        >
          {t.label}
        </button>
      ))}
    </div>
  );
}

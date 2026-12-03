"use client";

import React, { useEffect, useLayoutEffect, useRef } from "react";
import gsap from "gsap";

export interface TabOption {
  value: string;
  label: string;
}

interface SlidingTabsProps {
  id?: string;
  tabs: TabOption[];
  active: string;
  onChange: (value: string) => void;
}

export function SlidingTabs({ id, tabs, active, onChange }: SlidingTabsProps) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const indRef = useRef<HTMLSpanElement>(null);
  const firstRef = useRef(true);

  const place = (animate: boolean) => {
    const wrap = wrapRef.current;
    const ind = indRef.current;
    if (!wrap || !ind) return;
    const btn = wrap.querySelector<HTMLButtonElement>(`button.on`);
    if (!btn || !btn.offsetWidth) {
      wrap.classList.remove("ready");
      return;
    }
    wrap.classList.add("ready");
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (animate && !reduce) {
      gsap.to(ind, {
        x: btn.offsetLeft,
        width: btn.offsetWidth,
        duration: 0.55,
        ease: "power3.out",
      });
    } else {
      gsap.set(ind, { x: btn.offsetLeft, width: btn.offsetWidth });
    }
  };

  useLayoutEffect(() => {
    place(!firstRef.current);
    firstRef.current = false;
  }, [active]);

  useEffect(() => {
    const onResize = () => place(false);
    window.addEventListener("resize", onResize);
    document.fonts?.ready?.then(() => place(false));
    return () => window.removeEventListener("resize", onResize);
  }, []);

  return (
    <div className="tabs" id={id} ref={wrapRef}>
      <span className="tind" ref={indRef} />
      {tabs.map((tab) => (
        <button
          key={tab.value}
          type="button"
          className={active === tab.value ? "on" : undefined}
          data-v={tab.value}
          onClick={() => {
            if (tab.value !== active) onChange(tab.value);
          }}
        >
          {tab.label}
        </button>
      ))}
    </div>
  );
}

"use client";

import React, { useEffect, useRef } from "react";
import gsap from "gsap";
import type { ToastItem } from "../types";
import { Icon } from "./SvgSymbols";

function UserSingleToast({ item }: { item: ToastItem }) {
  const elRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = elRef.current;
    if (!el) return;
    const reduce = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!reduce) {
      gsap.from(el, { y: 24, opacity: 0, scale: 0.96, duration: 0.7, ease: "expo.out" });
      gsap.to(el, { opacity: 0, y: 10, duration: 0.5, delay: 2.8, ease: "power2.in" });
    }
  }, []);

  return (
    <div ref={elRef} className="toast">
      <Icon name="check" />
      <span>{item.msg}</span>
    </div>
  );
}

export function ToastContainer({ toasts }: { toasts: ToastItem[] }) {
  return (
    <div className="toasts" id="toasts" aria-live="polite">
      {toasts.map((t) => (
        <UserSingleToast key={t.id} item={t} />
      ))}
    </div>
  );
}
